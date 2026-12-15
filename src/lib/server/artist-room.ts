import type {
	Artist,
	ArtistRoom,
	Artwork,
	ImageMetadata,
	SupportedLanguage
} from '$lib/types/domain';
import generatedArtistRooms from '../data/generated/artist-rooms.json' with { type: 'json' };
import {
	artistRoomOverrides,
	type ArtistRoomOverride
} from '../data/seed/artist-room-overrides.ts';
import {
	EXCLUDED_NON_ARTWORK_TYPE_IDS,
	FALLBACK_VISUAL_TYPE_IDS,
	canonicalFileName,
	deduplicateArtworksByImage,
	isEligibleArtworkCandidate,
	normalizeImageOverride,
	resolveImageSourceOrder,
	scoreArtworkCandidate,
	selectBestArtworkImage,
	type ArtworkCandidateInput
} from './artwork-selection.ts';

const DEFAULT_LANGUAGE: SupportedLanguage = 'en';
const USER_AGENT = 'art-timeline-3d/0.0.1 (https://localhost)';
const ARTWORK_LIMIT = 20;
const ARTWORK_QUERY_LIMIT = 50;
const ARTWORK_CANDIDATE_LIMIT = 160;
const ROOM_CACHE_TTL_MS = 1000 * 60 * 15;
const REQUEST_TIMEOUT_MS = 12000;
const REQUEST_ATTEMPTS = 2;
const SPARQL_TIMEOUT_MS = 15000;
const SPARQL_ATTEMPTS = 2;
const ACTION_API_TITLE_LIMIT = 25;
const DETAIL_QUERY_BATCH_SIZE = 25;
const TYPE_QUERY_BATCH_SIZE = 40;

const roomCache = new Map<string, { expiresAt: number; room: ArtistRoom }>();

type ArtistRoomCatalog = Record<string, ArtistRoom>;

const artistRoomCatalog = generatedArtistRooms as unknown as ArtistRoomCatalog;
const artistRoomBySlug = new Map<string, ArtistRoom>(
	Object.values(artistRoomCatalog).map((room) => [slugify(room.artist.name.en ?? ''), room])
);

type EntitySearchResponse = {
	search?: Array<{ id: string; label?: string }>;
};

type EntityDataResponse = {
	entities?: Record<
		string,
		{
			labels?: Record<string, { value: string }>;
			descriptions?: Record<string, { value: string }>;
			sitelinks?: Record<string, { title: string; url?: string }>;
			claims?: Record<
				string,
				Array<{ mainsnak?: { datavalue?: { value?: string | { time?: string } } } }>
			>;
		}
	>;
};

type SparqlBinding = {
	work: { value: string };
	workLabel?: { value: string };
	workDescription?: { value: string };
	inception?: { value: string };
	images?: { value: string };
	article?: { value: string };
	sitelinks?: { value: string };
	movementLabel?: { value: string };
	materialLabel?: { value: string };
	typeLabels?: { value: string };
	genreLabel?: { value: string };
	locationLabel?: { value: string };
};

type SparqlResponse = {
	results?: { bindings?: SparqlBinding[] };
};

type ArtworkCandidateBinding = {
	work: { value: string };
	images?: { value: string };
	typeIds?: { value: string };
	sitelinks?: { value: string };
	article?: { value: string };
};

type ArtworkCandidateResponse = {
	results?: { bindings?: ArtworkCandidateBinding[] };
};

type ArtworkTypeResponse = {
	results?: { bindings?: Array<{ type: { value: string } }> };
};

type MediaWikiImageInfoResponse = {
	query?: {
		pages?: Array<{
			title?: string;
			imageinfo?: Array<{
				url?: string;
				thumburl?: string;
				width?: number;
				height?: number;
				mime?: string;
				descriptionurl?: string;
				extmetadata?: Record<string, { value?: string }>;
			}>;
		}>;
	};
};

type WikipediaPageImagesResponse = {
	query?: {
		normalized?: Array<{ from: string; to: string }>;
		redirects?: Array<{ from: string; to: string }>;
		pages?: Array<{ title?: string; pageimage?: string }>;
	};
};

type WikipediaExtractResponse = {
	query?: {
		normalized?: Array<{ from: string; to: string }>;
		redirects?: Array<{ from: string; to: string }>;
		pages?: Array<{ title?: string; extract?: string }>;
	};
};

type RequestOptions = {
	headers?: Record<string, string>;
	timeoutMs?: number;
	attempts?: number;
};

export async function loadArtistRoom(author: string, artistId?: string): Promise<ArtistRoom> {
	const language = DEFAULT_LANGUAGE;
	const requestedArtistId = artistId ? validateWikidataId(artistId) : undefined;
	const generatedRoom = requestedArtistId
		? artistRoomCatalog[requestedArtistId]
		: artistRoomBySlug.get(slugify(author));

	if (generatedRoom) {
		return generatedRoom;
	}

	const wikidataId = requestedArtistId ?? (await resolveArtistId(author, language));

	const cached = roomCache.get(wikidataId);

	if (cached && cached.expiresAt > Date.now()) {
		return cached.room;
	}

	const room = await refreshArtistRoom(author, wikidataId);

	roomCache.set(wikidataId, {
		expiresAt: Date.now() + ROOM_CACHE_TTL_MS,
		room
	});

	return room;
}

export async function refreshArtistRoom(author: string, artistId?: string): Promise<ArtistRoom> {
	const language = DEFAULT_LANGUAGE;
	const wikidataId = artistId
		? validateWikidataId(artistId)
		: await resolveArtistId(author, language);
	const [artist, artworks] = await Promise.all([
		fetchArtist(wikidataId, language),
		fetchArtworks(wikidataId, language)
	]);

	return { artist, artworks, language };
}

async function resolveArtistId(author: string, language: SupportedLanguage): Promise<string> {
	const params = new URLSearchParams({
		action: 'wbsearchentities',
		search: author,
		language,
		uselang: language,
		type: 'item',
		limit: '5',
		format: 'json',
		formatversion: '2',
		origin: '*'
	});
	const data = await fetchJson<EntitySearchResponse>(
		`https://www.wikidata.org/w/api.php?${params}`
	);
	const match = data.search?.find((item) => item.label?.toLowerCase() === author.toLowerCase());
	const resolved = match ?? data.search?.[0];

	if (!resolved) {
		throw new Error(`Artist not found: ${author}`);
	}

	return resolved.id;
}

async function fetchArtist(wikidataId: string, language: SupportedLanguage): Promise<Artist> {
	const entity = await fetchEntity(wikidataId);
	const sitelinks = entity.sitelinks ?? {};
	const imageFile = claimString(entity.claims, 'P18');
	const sourceUrl = sitelinks.enwiki?.url ?? wikiUrl('en', sitelinks.enwiki?.title);
	const [image, extracts] = await Promise.all([
		imageFile ? optionalRequest(() => fetchCommonsImage(imageFile, language)) : undefined,
		sourceUrl ? fetchWikipediaExtracts([sourceUrl]) : new Map<string, string>()
	]);
	const artistName = label(entity, 'en') ?? wikidataId;

	return {
		id: wikidataId,
		slug: slugify(artistName),
		name: {
			en: artistName
		},
		description: {
			en: description(entity, 'en') ?? ''
		},
		extract: sourceUrl ? extracts.get(sourceUrl) : undefined,
		sourceUrl: {
			en: sourceUrl
		},
		wikidataUrl: `https://www.wikidata.org/wiki/${wikidataId}`,
		image
	};
}

async function fetchArtworks(wikidataId: string, language: SupportedLanguage): Promise<Artwork[]> {
	const override = artistRoomOverrides[wikidataId];
	const candidates = await fetchArtworkCandidates(wikidataId, override);
	const visualTypeIds = await fetchVisualArtworkTypeIds(
		uniqueBy(
			candidates.flatMap((candidate) => candidate.typeIds),
			(typeId) => typeId
		)
	);
	const eligibleCandidates = candidates
		.filter((candidate) => isEligibleArtworkCandidate(candidate, visualTypeIds, override))
		.sort((left, right) => {
			const scoreDiff =
				scoreArtworkCandidate(right, override) - scoreArtworkCandidate(left, override);
			if (scoreDiff !== 0) return scoreDiff;
			if (right.sitelinks !== left.sitelinks) return right.sitelinks - left.sitelinks;
			return left.id.localeCompare(right.id);
		})
		.slice(0, ARTWORK_QUERY_LIMIT);

	const bindings = await fetchArtworkDetails(eligibleCandidates);
	const bindingsById = new Map(
		bindings.map((binding) => [entityId(binding.work.value), binding] as const)
	);
	const artworkData = eligibleCandidates.map((candidate) => {
		const binding: SparqlBinding = bindingsById.get(candidate.id) ?? {
			work: { value: `http://www.wikidata.org/entity/${candidate.id}` },
			images: { value: candidate.imageFiles.join('\u001F') },
			article: candidate.enwikiArticleUrl ? { value: candidate.enwikiArticleUrl } : undefined
		};
		const id = entityId(binding.work.value);
		const imageFiles = uniqueBy(
			[
				...candidate.imageFiles,
				...(binding.images?.value ?? '').split('\u001F').map(fileNameFromCommonsUrl)
			].filter((fileName): fileName is string => Boolean(fileName)),
			(fileName) => canonicalFileName(fileName)
		);
		const enwikiArticleUrl = binding.article?.value ?? candidate.enwikiArticleUrl;
		const title = binding.workLabel?.value ?? id;
		const descriptionText = binding.workDescription?.value ?? '';
		const sourceUrl = enwikiArticleUrl ?? `https://www.wikidata.org/wiki/${id}`;
		const year = yearFromWikidataDate(binding.inception?.value);
		const movement = binding.movementLabel?.value;
		const material = binding.materialLabel?.value;
		const artworkTypes = (binding.typeLabels?.value ?? '')
			.split(' | ')
			.map((value) => value.trim())
			.filter(Boolean);
		const genre = binding.genreLabel?.value;
		const locationVal = binding.locationLabel?.value;

		return {
			id,
			imageFiles,
			enwikiArticleUrl,
			title,
			descriptionText,
			sourceUrl,
			year,
			movement,
			material,
			artworkTypes,
			genre,
			location: locationVal
		};
	});

	const sourceOrder = resolveImageSourceOrder(override);
	const preferEnwiki = sourceOrder[0] === 'enwiki';
	const commonsOverrideFiles = artworkData.flatMap(({ id }) => {
		const imageOverride = normalizeImageOverride(override?.imageFiles?.[id]);
		return imageOverride?.source === 'commons' ? [imageOverride.file] : [];
	});
	const enwikiOverrideFiles = artworkData.flatMap(({ id }) => {
		const imageOverride = normalizeImageOverride(override?.imageFiles?.[id]);
		return imageOverride?.source === 'enwiki' ? [imageOverride.file] : [];
	});
	const enwikiArticleUrlsForImages = artworkData
		.filter(({ imageFiles, enwikiArticleUrl }) =>
			Boolean(enwikiArticleUrl && (preferEnwiki || imageFiles.length === 0))
		)
		.map(({ enwikiArticleUrl }) => enwikiArticleUrl as string);

	const [commonsImages, enwikiPageImages, wikiExtracts] = await Promise.all([
		fetchCommonsImages(
			[...artworkData.flatMap(({ imageFiles }) => imageFiles), ...commonsOverrideFiles],
			language
		),
		enwikiArticleUrlsForImages.length
			? fetchEnwikiPageImages(enwikiArticleUrlsForImages)
			: new Map<string, string>(),
		fetchWikipediaExtracts(artworkData.map(({ sourceUrl }) => sourceUrl))
	]);

	const enwikiFilesToResolve = [...enwikiPageImages.values(), ...enwikiOverrideFiles];
	const enwikiImages = enwikiFilesToResolve.length
		? await fetchEnwikiImages(enwikiFilesToResolve, language)
		: new Map<string, ImageMetadata>();

	const artworks: Artwork[] = artworkData.map((data) => {
		const enwikiFile = data.enwikiArticleUrl
			? enwikiPageImages.get(data.enwikiArticleUrl)
			: undefined;
		const image = selectBestArtworkImage({
			artworkId: data.id,
			commonsFiles: data.imageFiles,
			enwikiFile,
			commonsImages,
			enwikiImages,
			override
		});

		return {
			id: data.id,
			artistId: wikidataId,
			title: {
				en: data.title
			},
			year: data.year,
			description: {
				en: data.descriptionText
			},
			extract: wikiExtracts.get(data.sourceUrl),
			movement: data.movement ? { en: data.movement } : undefined,
			medium: data.material ? { en: data.material } : undefined,
			artworkType: data.artworkTypes.length ? { en: data.artworkTypes.join(', ') } : undefined,
			genre: data.genre ? { en: data.genre } : undefined,
			location: data.location ? { en: data.location } : undefined,
			image,
			sourceUrl: {
				[language]: data.sourceUrl
			},
			wikidataUrl: `https://www.wikidata.org/wiki/${data.id}`,
			license: image?.license,
			credit: image?.credit,
			dimensions: {
				width: image?.width,
				height: image?.height
			}
		} satisfies Artwork;
	});

	const excludedArtworkIds = new Set(override?.excludeArtworkIds);
	const validArtworks = artworks.filter(
		(artwork) => artwork.image && !excludedArtworkIds.has(artwork.id)
	);
	const artworksById = new Map(validArtworks.map((artwork) => [artwork.id, artwork]));
	const prioritizedArtworks = (override?.artworkIds ?? [])
		.map((artworkId) => artworksById.get(artworkId))
		.filter((artwork): artwork is Artwork => Boolean(artwork));
	const rankedArtworks = validArtworks.filter(
		(artwork) => !override?.artworkIds?.includes(artwork.id)
	);

	return deduplicateArtworksByImage(
		uniqueBy([...prioritizedArtworks, ...rankedArtworks], (artwork) => artwork.id)
	).slice(0, ARTWORK_LIMIT);
}

async function fetchArtworkCandidates(
	wikidataId: string,
	override?: ArtistRoomOverride
): Promise<ArtworkCandidateInput[]> {
	const fixedArtworkIds = override?.artworkIds ?? [];
	const [commonsResult, fixedResult] = await Promise.allSettled([
		queryCommonsArtworkCandidates(wikidataId),
		fixedArtworkIds.length
			? queryFixedArtworkCandidates(wikidataId, fixedArtworkIds)
			: Promise.resolve([])
	]);
	const commonsCandidates = commonsResult.status === 'fulfilled' ? commonsResult.value : [];
	const fixedCandidates = fixedResult.status === 'fulfilled' ? fixedResult.value : [];

	const shouldQueryEnwiki =
		Boolean(override?.includeEnwikiWithoutCommons) || commonsCandidates.length < ARTWORK_LIMIT;
	const enwikiResult = shouldQueryEnwiki
		? await Promise.allSettled([queryEnwikiArtworkCandidates(wikidataId)]).then((items) => items[0])
		: undefined;
	const enwikiCandidates = enwikiResult?.status === 'fulfilled' ? enwikiResult.value : [];

	if (
		!commonsCandidates.length &&
		!fixedCandidates.length &&
		!enwikiCandidates.length &&
		commonsResult.status === 'rejected'
	) {
		throw commonsResult.reason;
	}

	return mergeCandidates([...fixedCandidates, ...enwikiCandidates, ...commonsCandidates]);
}

function mergeCandidates(candidates: ArtworkCandidateInput[]): ArtworkCandidateInput[] {
	const merged = new Map<string, ArtworkCandidateInput>();

	for (const candidate of candidates) {
		const existing = merged.get(candidate.id);
		if (!existing) {
			merged.set(candidate.id, {
				...candidate,
				imageFiles: [...candidate.imageFiles],
				typeIds: [...candidate.typeIds]
			});
			continue;
		}

		existing.imageFiles = uniqueBy(
			[...existing.imageFiles, ...candidate.imageFiles],
			canonicalFileName
		);
		existing.typeIds = uniqueBy([...existing.typeIds, ...candidate.typeIds], (typeId) => typeId);
		existing.sitelinks = Math.max(existing.sitelinks, candidate.sitelinks);
		existing.enwikiArticleUrl ??= candidate.enwikiArticleUrl;
	}

	return [...merged.values()];
}

async function queryCommonsArtworkCandidates(wikidataId: string): Promise<ArtworkCandidateInput[]> {
	const query = `
SELECT ?work
  (GROUP_CONCAT(DISTINCT STR(?imageValue); separator="\u001F") AS ?images)
  (GROUP_CONCAT(DISTINCT STR(?typeValue); separator="\u001F") AS ?typeIds)
  (MAX(?sitelinkValue) AS ?sitelinks)
  (SAMPLE(?articleValue) AS ?article)
WHERE {
  ?work wdt:P170 wd:${wikidataId}.
  hint:Prior hint:runFirst true.
  ?work wdt:P18 ?imageValue;
    wdt:P31 ?typeValue.
  OPTIONAL { ?work wikibase:sitelinks ?sitelinkValue. }
  OPTIONAL {
    ?articleValue schema:about ?work;
      schema:isPartOf <https://en.wikipedia.org/>.
  }
}
GROUP BY ?work
ORDER BY DESC(?sitelinks) STR(?work)
LIMIT ${ARTWORK_CANDIDATE_LIMIT}`;
	const data = await fetchSparql<ArtworkCandidateResponse>(query);
	return mapCandidateBindings(data.results?.bindings ?? []);
}

async function queryEnwikiArtworkCandidates(wikidataId: string): Promise<ArtworkCandidateInput[]> {
	const query = `
SELECT ?work
  (GROUP_CONCAT(DISTINCT STR(?imageValue); separator="\u001F") AS ?images)
  (GROUP_CONCAT(DISTINCT STR(?typeValue); separator="\u001F") AS ?typeIds)
  (MAX(?sitelinkValue) AS ?sitelinks)
  (SAMPLE(?articleValue) AS ?article)
WHERE {
  ?work wdt:P170 wd:${wikidataId}.
  hint:Prior hint:runFirst true.
  ?work wdt:P31 ?typeValue.
  ?articleValue schema:about ?work;
    schema:isPartOf <https://en.wikipedia.org/>.
  OPTIONAL { ?work wdt:P18 ?imageValue. }
  OPTIONAL { ?work wikibase:sitelinks ?sitelinkValue. }
}
GROUP BY ?work
ORDER BY DESC(?sitelinks) STR(?work)
LIMIT ${ARTWORK_CANDIDATE_LIMIT}`;
	const data = await fetchSparql<ArtworkCandidateResponse>(query);
	return mapCandidateBindings(data.results?.bindings ?? []);
}

async function queryFixedArtworkCandidates(
	wikidataId: string,
	workIds: string[]
): Promise<ArtworkCandidateInput[]> {
	const query = `
SELECT ?work
  (GROUP_CONCAT(DISTINCT STR(?imageValue); separator="\u001F") AS ?images)
  (GROUP_CONCAT(DISTINCT STR(?typeValue); separator="\u001F") AS ?typeIds)
  (MAX(?sitelinkValue) AS ?sitelinks)
  (SAMPLE(?articleValue) AS ?article)
WHERE {
  VALUES ?work { ${workIds.map((id) => `wd:${validateWikidataId(id)}`).join(' ')} }
  ?work wdt:P170 wd:${wikidataId}.
  OPTIONAL { ?work wdt:P18 ?imageValue. }
  OPTIONAL { ?work wdt:P31 ?typeValue. }
  OPTIONAL { ?work wikibase:sitelinks ?sitelinkValue. }
  OPTIONAL {
    ?articleValue schema:about ?work;
      schema:isPartOf <https://en.wikipedia.org/>.
  }
}
GROUP BY ?work`;
	const data = await fetchSparql<ArtworkCandidateResponse>(query);
	const byId = new Map(
		mapCandidateBindings(data.results?.bindings ?? []).map((candidate) => [candidate.id, candidate])
	);
	return workIds.flatMap((id) => {
		const candidate = byId.get(id);
		return candidate ? [candidate] : [];
	});
}

function mapCandidateBindings(bindings: ArtworkCandidateBinding[]): ArtworkCandidateInput[] {
	return bindings.map((binding) => ({
		id: entityId(binding.work.value),
		imageFiles: (binding.images?.value ?? '')
			.split('\u001F')
			.map(fileNameFromCommonsUrl)
			.filter((fileName): fileName is string => Boolean(fileName)),
		typeIds: (binding.typeIds?.value ?? '')
			.split('\u001F')
			.map(entityId)
			.filter((typeId) => /^Q\d+$/.test(typeId)),
		sitelinks: Number(binding.sitelinks?.value ?? 0) || 0,
		enwikiArticleUrl: binding.article?.value
	}));
}

async function fetchVisualArtworkTypeIds(typeIds: string[]): Promise<Set<string> | undefined> {
	const visualTypeIds = new Set<string>(FALLBACK_VISUAL_TYPE_IDS);
	const unknownTypeIds = typeIds.filter(
		(typeId) => !FALLBACK_VISUAL_TYPE_IDS.has(typeId) && !EXCLUDED_NON_ARTWORK_TYPE_IDS.has(typeId)
	);
	if (!unknownTypeIds.length) return visualTypeIds;

	try {
		for (const batch of chunk(unknownTypeIds, TYPE_QUERY_BATCH_SIZE)) {
			const query = `
SELECT DISTINCT ?type WHERE {
  VALUES ?type { ${batch.map((typeId) => `wd:${validateWikidataId(typeId)}`).join(' ')} }
  ?type wdt:P279* wd:Q4502142.
}`;
			const data = await fetchSparql<ArtworkTypeResponse>(query, 8000);
			for (const binding of data.results?.bindings ?? []) {
				visualTypeIds.add(entityId(binding.type.value));
			}
		}

		return visualTypeIds;
	} catch {
		return visualTypeIds;
	}
}

async function fetchArtworkDetails(candidates: ArtworkCandidateInput[]): Promise<SparqlBinding[]> {
	if (!candidates.length) return [];

	const bindings: SparqlBinding[] = [];
	let lastError: unknown;

	for (const batch of chunk(candidates, DETAIL_QUERY_BATCH_SIZE)) {
		const query = `
SELECT ?work ?workLabel ?workDescription
  (MIN(?inceptionValue) AS ?inception)
  (GROUP_CONCAT(DISTINCT STR(?imageValue); separator="\u001F") AS ?images)
  (SAMPLE(?articleValue) AS ?article)
  (SAMPLE(?movementName) AS ?movementLabel)
  (SAMPLE(?materialName) AS ?materialLabel)
  (GROUP_CONCAT(DISTINCT ?typeName; separator=" | ") AS ?typeLabels)
  (SAMPLE(?genreName) AS ?genreLabel)
  (SAMPLE(?locationName) AS ?locationLabel)
WHERE {
  VALUES ?work { ${batch.map((candidate) => `wd:${candidate.id}`).join(' ')} }
  OPTIONAL { ?work wdt:P18 ?imageValue. }
  OPTIONAL {
    ?work wdt:P31 ?type.
    ?type rdfs:label ?typeName.
    FILTER(LANG(?typeName) = "en")
  }
  OPTIONAL { ?work wdt:P571 ?inceptionValue. }
  OPTIONAL {
    ?articleValue schema:about ?work;
      schema:isPartOf <https://en.wikipedia.org/>.
  }
  OPTIONAL {
    ?work wdt:P135 ?movement.
    ?movement rdfs:label ?movementName.
    FILTER(LANG(?movementName) = "en")
  }
  OPTIONAL {
    ?work wdt:P186 ?material.
    ?material rdfs:label ?materialName.
    FILTER(LANG(?materialName) = "en")
  }
  OPTIONAL {
    ?work wdt:P136 ?genre.
    ?genre rdfs:label ?genreName.
    FILTER(LANG(?genreName) = "en")
  }
  OPTIONAL {
    ?work wdt:P276 ?location.
    ?location rdfs:label ?locationName.
    FILTER(LANG(?locationName) = "en")
  }
  SERVICE wikibase:label {
    bd:serviceParam wikibase:language "en,mul".
  }
}
GROUP BY ?work ?workLabel ?workDescription`;

		try {
			const data = await fetchSparql<SparqlResponse>(query);
			bindings.push(...(data.results?.bindings ?? []));
		} catch (cause) {
			lastError = cause;
		}
	}

	if (!bindings.length && lastError) {
		throw lastError;
	}

	return bindings;
}

async function fetchSparql<T>(query: string, timeoutMs = SPARQL_TIMEOUT_MS): Promise<T> {
	const params = new URLSearchParams({ query, format: 'json' });
	return fetchJson<T>(`https://query.wikidata.org/sparql?${params}`, {
		headers: { accept: 'application/sparql-results+json' },
		timeoutMs,
		attempts: SPARQL_ATTEMPTS
	});
}

async function fetchEnwikiPageImages(articleUrls: string[]) {
	const pageImages = new Map<string, string>();
	const articles = articleUrls.flatMap((articleUrl) => {
		const parsed = parseWikipediaArticleUrl(articleUrl);
		return parsed && parsed.host === 'en.wikipedia.org'
			? [{ url: articleUrl, title: parsed.title }]
			: [];
	});

	for (const batch of chunk(
		uniqueBy(articles, (article) => article.title),
		ACTION_API_TITLE_LIMIT
	)) {
		const params = new URLSearchParams({
			action: 'query',
			format: 'json',
			formatversion: '2',
			prop: 'pageimages',
			piprop: 'name',
			pilicense: 'any',
			redirects: '1',
			converttitles: '1',
			titles: batch.map(({ title }) => title).join('|'),
			origin: '*'
		});
		let data: WikipediaPageImagesResponse;
		try {
			data = await fetchJson<WikipediaPageImagesResponse>(
				`https://en.wikipedia.org/w/api.php?${params}`
			);
		} catch {
			continue;
		}
		const titles = new Map<string, string>();
		for (const item of [...(data.query?.normalized ?? []), ...(data.query?.redirects ?? [])]) {
			titles.set(item.from, item.to);
		}
		const pages = new Map(
			(data.query?.pages ?? []).flatMap((page) =>
				page.title && page.pageimage ? [[page.title, page.pageimage] as const] : []
			)
		);
		for (const article of batch) {
			const resolvedTitle = resolveTitle(article.title, titles);
			const fileName = pages.get(resolvedTitle);
			if (fileName) pageImages.set(article.url, fileName);
		}
	}

	return pageImages;
}

async function fetchWikipediaExtracts(articleUrls: string[]) {
	const extracts = new Map<string, string>();
	const articlesByHost = new Map<string, Array<{ url: string; title: string }>>();

	for (const articleUrl of articleUrls) {
		const parsed = parseWikipediaArticleUrl(articleUrl);
		if (!parsed) continue;
		const articles = articlesByHost.get(parsed.host) ?? [];
		articles.push({ url: articleUrl, title: parsed.title });
		articlesByHost.set(parsed.host, articles);
	}

	for (const [host, articles] of articlesByHost) {
		for (const batch of chunk(
			uniqueBy(articles, (article) => article.title),
			ACTION_API_TITLE_LIMIT
		)) {
			const params = new URLSearchParams({
				action: 'query',
				format: 'json',
				formatversion: '2',
				prop: 'extracts',
				exintro: '1',
				explaintext: '1',
				redirects: '1',
				converttitles: '1',
				titles: batch.map(({ title }) => title).join('|'),
				origin: '*'
			});
			let data: WikipediaExtractResponse;
			try {
				data = await fetchJson<WikipediaExtractResponse>(`https://${host}/w/api.php?${params}`);
			} catch {
				continue;
			}
			const titles = new Map<string, string>();
			for (const item of [...(data.query?.normalized ?? []), ...(data.query?.redirects ?? [])]) {
				titles.set(item.from, item.to);
			}
			const pages = new Map(
				(data.query?.pages ?? []).flatMap((page) =>
					page.title && page.extract ? [[page.title, cleanExtract(page.extract)] as const] : []
				)
			);
			for (const article of batch) {
				const resolvedTitle = resolveTitle(article.title, titles);
				const extract = pages.get(resolvedTitle);
				if (extract) extracts.set(article.url, extract);
			}
		}
	}

	return extracts;
}

function parseWikipediaArticleUrl(articleUrl: string) {
	try {
		const url = new URL(articleUrl);
		if (!url.hostname.endsWith('.wikipedia.org')) return undefined;
		const title = url.pathname.split('/wiki/').at(-1);
		if (!title) return undefined;
		return {
			host: url.host,
			title: decodeURIComponent(title).replaceAll('_', ' ')
		};
	} catch {
		return undefined;
	}
}

function cleanExtract(text: string) {
	return text
		.replaceAll(/\n{3,}/g, '\n\n')
		.replaceAll(/\(listen\)/gi, '')
		.replaceAll(/\[\d+\]/g, '')
		.trim();
}

async function fetchEntity(wikidataId: string) {
	const data = await fetchJson<EntityDataResponse>(
		`https://www.wikidata.org/wiki/Special:EntityData/${wikidataId}.json`
	);
	const entity = data.entities?.[wikidataId];

	if (!entity) {
		throw new Error(`Wikidata entity not found: ${wikidataId}`);
	}

	return entity;
}

async function fetchCommonsImage(
	fileName: string,
	language: SupportedLanguage
): Promise<ImageMetadata | undefined> {
	return fetchCommonsImages([fileName], language).then((images) =>
		images.get(canonicalFileName(fileName))
	);
}

async function fetchCommonsImages(fileNames: string[], language: SupportedLanguage) {
	return fetchMediaWikiImages('commons.wikimedia.org', fileNames, language);
}

async function fetchEnwikiImages(fileNames: string[], language: SupportedLanguage) {
	return fetchMediaWikiImages('en.wikipedia.org', fileNames, language, 'via English Wikipedia');
}

async function fetchMediaWikiImages(
	host: 'commons.wikimedia.org' | 'en.wikipedia.org',
	fileNames: string[],
	language: SupportedLanguage,
	fallbackCredit?: string
) {
	const images = new Map<string, ImageMetadata>();
	const files = uniqueBy(fileNames.map(canonicalFileName).filter(Boolean), (fileName) => fileName);

	for (const batch of chunk(files, ACTION_API_TITLE_LIMIT)) {
		const normalizedFiles = batch.map((fileName) =>
			fileName.startsWith('File:') ? fileName : `File:${fileName}`
		);
		const params = new URLSearchParams({
			action: 'query',
			format: 'json',
			formatversion: '2',
			prop: 'imageinfo',
			titles: normalizedFiles.join('|'),
			iiprop: 'url|size|mime|extmetadata',
			iiurlwidth: '960',
			iiextmetadatalanguage: language,
			iiextmetadatafilter: 'LicenseShortName|LicenseUrl|Credit|Artist|NonFree',
			origin: '*'
		});
		let data: MediaWikiImageInfoResponse;
		try {
			data = await fetchJson<MediaWikiImageInfoResponse>(`https://${host}/w/api.php?${params}`);
		} catch {
			continue;
		}
		for (const page of data.query?.pages ?? []) {
			const info = page.imageinfo?.[0];
			if (!page.title || !info?.url) continue;
			const fileName = canonicalFileName(page.title);
			const isNonFree = info.extmetadata?.NonFree?.value === 'true';
			const license =
				cleanMetadata(info.extmetadata?.LicenseShortName?.value) ??
				(isNonFree ? 'Fair use (Wikipedia)' : undefined);
			images.set(fileName, {
				url: info.url,
				thumbnailUrl: info.thumburl ?? info.url,
				width: info.width,
				height: info.height,
				mime: info.mime,
				license,
				licenseUrl: cleanMetadata(info.extmetadata?.LicenseUrl?.value),
				credit:
					cleanMetadata(info.extmetadata?.Credit?.value ?? info.extmetadata?.Artist?.value) ??
					fallbackCredit,
				sourceUrl: info.descriptionurl ?? mediaWikiFileUrl(host, page.title)
			});
		}
	}

	return images;
}

async function fetchJson<T>(url: string, options: RequestOptions = {}): Promise<T> {
	let lastError: unknown;
	const attempts = options.attempts ?? REQUEST_ATTEMPTS;

	for (let attempt = 1; attempt <= attempts; attempt += 1) {
		let response: Response;

		try {
			response = await fetch(url, {
				headers: {
					'user-agent': USER_AGENT,
					...options.headers
				},
				signal: AbortSignal.timeout(options.timeoutMs ?? REQUEST_TIMEOUT_MS)
			});
		} catch (cause) {
			lastError = cause;
			if (attempt === attempts) break;
			await delay(retryDelay(undefined, attempt));
			continue;
		}

		if (response.ok) return response.json() as Promise<T>;

		const requestError = new Error(`Request failed ${response.status}: ${url}`);
		if (!shouldRetry(response.status) || attempt === attempts) throw requestError;
		lastError = requestError;
		await delay(retryDelay(response, attempt));
	}

	throw lastError;
}

async function optionalRequest<T>(request: () => Promise<T>): Promise<T | undefined> {
	try {
		return await request();
	} catch {
		return undefined;
	}
}

function shouldRetry(status: number) {
	return status === 429 || status >= 500;
}

function retryDelay(response: Response | undefined, attempt: number) {
	const retryAfter = response?.headers.get('retry-after');
	if (retryAfter) {
		const seconds = Number(retryAfter);
		if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
		const date = Date.parse(retryAfter);
		if (Number.isFinite(date)) return Math.max(0, date - Date.now());
	}

	return Math.min(400 * 2 ** (attempt - 1), 2500);
}

function delay(milliseconds: number) {
	return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function resolveTitle(title: string, replacements: Map<string, string>) {
	let resolved = title;
	const seen = new Set<string>();
	while (replacements.has(resolved) && !seen.has(resolved)) {
		seen.add(resolved);
		resolved = replacements.get(resolved) ?? resolved;
	}
	return resolved;
}

function chunk<T>(items: T[], size: number) {
	return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
		items.slice(index * size, (index + 1) * size)
	);
}

function uniqueBy<T>(items: T[], key: (item: T) => string) {
	const seen = new Set<string>();
	return items.filter((item) => {
		const value = key(item);
		if (seen.has(value)) return false;
		seen.add(value);
		return true;
	});
}

function entityId(value: string) {
	return value.split('/').at(-1) ?? value;
}

function label(entity: Awaited<ReturnType<typeof fetchEntity>>, language: SupportedLanguage) {
	return entity.labels?.[language]?.value ?? entity.labels?.mul?.value;
}

function description(entity: Awaited<ReturnType<typeof fetchEntity>>, language: SupportedLanguage) {
	return entity.descriptions?.[language]?.value ?? entity.descriptions?.mul?.value;
}

function claimString(entity: Awaited<ReturnType<typeof fetchEntity>>['claims'], property: string) {
	const value = entity?.[property]?.[0]?.mainsnak?.datavalue?.value;
	return typeof value === 'string' ? value : undefined;
}

function wikiUrl(language: SupportedLanguage, title?: string) {
	return title
		? `https://${language}.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_'))}`
		: undefined;
}

function mediaWikiFileUrl(host: 'commons.wikimedia.org' | 'en.wikipedia.org', fileName: string) {
	return `https://${host}/wiki/${encodeURIComponent(fileName.replaceAll(' ', '_'))}`;
}

function fileNameFromCommonsUrl(value: string) {
	const fileName = value.split('/').at(-1);
	return fileName ? decodeURIComponent(fileName) : undefined;
}

function cleanMetadata(value?: string) {
	return (
		value
			?.replaceAll(/<[^>]*>/g, '')
			.replaceAll(/\s+/g, ' ')
			.trim() || undefined
	);
}

function yearFromWikidataDate(value?: string) {
	if (!value) return undefined;
	const match = value.match(/[+-]?(\d{1,4})/);
	return match ? Number(match[0]) : undefined;
}

function slugify(value: string) {
	return value
		.toLowerCase()
		.normalize('NFD')
		.replaceAll(/[\u0300-\u036f]/g, '')
		.replaceAll(/[^a-z0-9]+/g, '-')
		.replaceAll(/(^-|-$)/g, '');
}

function validateWikidataId(value: string) {
	if (!/^Q\d+$/.test(value)) {
		throw new Error(`Invalid Wikidata artist ID: ${value}`);
	}

	return value;
}
