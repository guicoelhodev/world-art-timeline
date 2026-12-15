import type { Artwork, ImageMetadata } from '$lib/types/domain';
import type {
	ArtistRoomOverride,
	ArtworkImageOverride,
	ImageSource
} from '../data/seed/artist-room-overrides.ts';

export type ArtworkCandidateInput = {
	id: string;
	imageFiles: string[];
	typeIds: string[];
	sitelinks: number;
	enwikiArticleUrl?: string;
};

export const WIKIDATA_TYPES = {
	visualArtwork: 'Q4502142',
	workOfArt: 'Q838948',
	painting: 'Q3305213',
	fresco: 'Q22669139',
	frescoCycle: 'Q25631150',
	drawing: 'Q93184',
	watercolorPainting: 'Q18761202',
	oilPainting: 'Q56676227',
	temperaPainting: 'Q175166',
	pastel: 'Q189085',
	print: 'Q11060274',
	engraving: 'Q139107',
	etching: 'Q186986',
	woodcut: 'Q173242',
	lithograph: 'Q15123870',
	altarpiece: 'Q15711026',
	triptych: 'Q79218',
	polyptych: 'Q1278452',
	diptych: 'Q475476',
	mosaic: 'Q133067',
	collage: 'Q170593',
	gouache: 'Q204330',
	miniature: 'Q8362',
	paintingSeries: 'Q15709879',
	groupOfPaintings: 'Q19753800',
	tapestry: 'Q184296',
	portrait: 'Q134307',
	sculpture: 'Q860861',
	statue: 'Q179700',
	relief: 'Q245117',
	bust: 'Q241045',
	installationArtwork: 'Q20437094',
	publicArt: 'Q557141',
	mural: 'Q219423',
	building: 'Q41176',
	chapel: 'Q108325',
	churchBuilding: 'Q16970',
	architecturalStructure: 'Q811979',
	palace: 'Q16560',
	room: 'Q180516',
	museum: 'Q33506',
	academicDiscipline: 'Q11862829',
	branchOfPhilosophy: 'Q22811234',
	artMovement: 'Q968159',
	artPeriod: 'Q12812139',
	exhibition: 'Q464980',
	streetFurniture: 'Q13397636',
	sundial: 'Q80793',
	furniture: 'Q14745',
	sofa: 'Q131514',
	book: 'Q571',
	film: 'Q11424'
} as const;

export const PREFERRED_2D_TYPE_IDS = new Set<string>([
	WIKIDATA_TYPES.painting,
	WIKIDATA_TYPES.fresco,
	WIKIDATA_TYPES.frescoCycle,
	WIKIDATA_TYPES.drawing,
	WIKIDATA_TYPES.watercolorPainting,
	WIKIDATA_TYPES.oilPainting,
	WIKIDATA_TYPES.temperaPainting,
	WIKIDATA_TYPES.pastel,
	WIKIDATA_TYPES.print,
	WIKIDATA_TYPES.engraving,
	WIKIDATA_TYPES.etching,
	WIKIDATA_TYPES.woodcut,
	WIKIDATA_TYPES.lithograph,
	WIKIDATA_TYPES.altarpiece,
	WIKIDATA_TYPES.triptych,
	WIKIDATA_TYPES.polyptych,
	WIKIDATA_TYPES.diptych,
	WIKIDATA_TYPES.mosaic,
	WIKIDATA_TYPES.collage,
	WIKIDATA_TYPES.gouache,
	WIKIDATA_TYPES.miniature,
	WIKIDATA_TYPES.paintingSeries,
	WIKIDATA_TYPES.groupOfPaintings,
	WIKIDATA_TYPES.tapestry,
	WIKIDATA_TYPES.portrait
]);

export const SCULPTURE_TYPE_IDS = new Set<string>([
	WIKIDATA_TYPES.sculpture,
	WIKIDATA_TYPES.statue,
	WIKIDATA_TYPES.relief,
	WIKIDATA_TYPES.bust,
	WIKIDATA_TYPES.installationArtwork,
	WIKIDATA_TYPES.publicArt
]);

export const MURAL_TYPE_IDS = new Set<string>([WIKIDATA_TYPES.mural]);

export const FALLBACK_VISUAL_TYPE_IDS = new Set<string>([
	WIKIDATA_TYPES.visualArtwork,
	WIKIDATA_TYPES.workOfArt,
	...PREFERRED_2D_TYPE_IDS,
	...SCULPTURE_TYPE_IDS,
	...MURAL_TYPE_IDS
]);

export const EXCLUDED_NON_ARTWORK_TYPE_IDS = new Set<string>([
	WIKIDATA_TYPES.building,
	WIKIDATA_TYPES.chapel,
	WIKIDATA_TYPES.churchBuilding,
	WIKIDATA_TYPES.architecturalStructure,
	WIKIDATA_TYPES.palace,
	WIKIDATA_TYPES.room,
	WIKIDATA_TYPES.museum,
	WIKIDATA_TYPES.academicDiscipline,
	WIKIDATA_TYPES.branchOfPhilosophy,
	WIKIDATA_TYPES.artMovement,
	WIKIDATA_TYPES.artPeriod,
	WIKIDATA_TYPES.exhibition,
	WIKIDATA_TYPES.streetFurniture,
	WIKIDATA_TYPES.sundial,
	WIKIDATA_TYPES.furniture,
	WIKIDATA_TYPES.sofa,
	WIKIDATA_TYPES.book,
	WIKIDATA_TYPES.film
]);

const DEFAULT_IMAGE_SOURCE_ORDER: ImageSource[] = ['commons', 'enwiki'];

const MUSEUM_SCAN_PATTERN =
	/google[\s_-]art|google[\s_-]cultural|c2rmf|wga|met[\s_-]|national[\s_-]gallery|museum|prado|louvre|uffizi|rijksmuseum|belvedere|tate|moma|gac\b/i;

const SNAPSHOT_OR_COPY_PATTERN =
	/panoramio|pikiwiki|qrpedia|entrada[\s_-]a|exposici|estacion[\s_-]de|plaza[\s_-]de|terminal[\s_-]|fassade|fachada|outside[\s_-]\d|lagunillas|mural[\s_-]del|interior[\s_-]palau|square[\s_-]de|rue[\s_-]/i;

export function canonicalFileName(fileName: string) {
	return fileName
		.replace(/^File:/i, '')
		.replaceAll('_', ' ')
		.trim();
}

export function normalizeImageOverride(
	override: ArtworkImageOverride | undefined
): { source: ImageSource; file: string } | undefined {
	if (!override) return undefined;
	if (typeof override === 'string') {
		return { source: 'commons', file: override };
	}
	return override;
}

export function resolveImageSourceOrder(override?: ArtistRoomOverride): ImageSource[] {
	return override?.imageSourceOrder?.length
		? override.imageSourceOrder
		: DEFAULT_IMAGE_SOURCE_ORDER;
}

export function isEligibleArtworkCandidate(
	candidate: ArtworkCandidateInput,
	visualTypeIds: Set<string> | undefined,
	override?: ArtistRoomOverride
): boolean {
	if (override?.excludeArtworkIds?.includes(candidate.id)) {
		return false;
	}

	if (override?.artworkIds?.includes(candidate.id)) {
		return true;
	}

	if (candidate.typeIds.some((typeId) => EXCLUDED_NON_ARTWORK_TYPE_IDS.has(typeId))) {
		return false;
	}

	if (
		override?.excludeTypeIds?.length &&
		candidate.typeIds.some((typeId) => override.excludeTypeIds?.includes(typeId))
	) {
		return false;
	}

	const allowedVisualTypes = visualTypeIds ?? FALLBACK_VISUAL_TYPE_IDS;
	return candidate.typeIds.some((typeId) => allowedVisualTypes.has(typeId));
}

export function scoreArtworkCandidate(
	candidate: ArtworkCandidateInput,
	override?: ArtistRoomOverride
): number {
	const fixedIndex = override?.artworkIds?.indexOf(candidate.id) ?? -1;
	if (fixedIndex !== -1) {
		return 100_000 - fixedIndex * 10;
	}

	let score = candidate.sitelinks * 10;
	const hasPreferredOverrideType =
		override?.preferredTypeIds?.some((typeId) => candidate.typeIds.includes(typeId)) ?? false;
	const has2dType = candidate.typeIds.some((typeId) => PREFERRED_2D_TYPE_IDS.has(typeId));
	const hasSculptureType = candidate.typeIds.some((typeId) => SCULPTURE_TYPE_IDS.has(typeId));
	const hasMuralType = candidate.typeIds.some((typeId) => MURAL_TYPE_IDS.has(typeId));

	if (hasPreferredOverrideType) {
		score += 80;
	} else if (has2dType) {
		score += 45;
	} else if (hasSculptureType || hasMuralType) {
		score -= 20;
	}

	if (candidate.enwikiArticleUrl) {
		score += 15;
	}

	if (
		candidate.imageFiles.length > 0 &&
		candidate.imageFiles.every((fileName) => SNAPSHOT_OR_COPY_PATTERN.test(fileName)) &&
		!candidate.enwikiArticleUrl
	) {
		score -= 60;
	}

	return score;
}

export function scoreImageCandidate(fileName: string, image: ImageMetadata): number {
	let score = 0;

	if (image.license && /^(public domain|cc0|pd)/i.test(image.license)) {
		score += 30;
	} else if (image.license && /fair use/i.test(image.license)) {
		score += 5;
	}

	if (MUSEUM_SCAN_PATTERN.test(fileName)) {
		score += 20;
	}

	if (SNAPSHOT_OR_COPY_PATTERN.test(fileName)) {
		score -= 45;
	}

	const width = image.width ?? 0;
	const height = image.height ?? 0;
	if (width >= 800 || height >= 800) {
		score += 15;
	} else if (width >= 350 || height >= 350) {
		score += 8;
	} else if (width > 0 && width < 200 && height < 200) {
		score -= 25;
	}

	if (image.mime && !/^image\/(jpeg|png|webp|gif)$/i.test(image.mime)) {
		score -= 40;
	}

	return score;
}

export function selectBestArtworkImage(params: {
	artworkId: string;
	commonsFiles: string[];
	enwikiFile?: string;
	commonsImages: Map<string, ImageMetadata>;
	enwikiImages: Map<string, ImageMetadata>;
	override?: ArtistRoomOverride;
}): ImageMetadata | undefined {
	const { artworkId, commonsFiles, enwikiFile, commonsImages, enwikiImages, override } = params;

	const explicitOverride = normalizeImageOverride(override?.imageFiles?.[artworkId]);
	if (explicitOverride) {
		const targetMap = explicitOverride.source === 'enwiki' ? enwikiImages : commonsImages;
		const matched = targetMap.get(canonicalFileName(explicitOverride.file));
		if (matched) return matched;
	}

	const resolveCommons = () => {
		const resolved = commonsFiles
			.map((fileName) => {
				const image = commonsImages.get(canonicalFileName(fileName));
				return image ? { fileName, image, score: scoreImageCandidate(fileName, image) } : undefined;
			})
			.filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
			.sort((left, right) => right.score - left.score);

		return resolved[0]?.image;
	};

	const resolveEnwiki = () => {
		if (!enwikiFile) return undefined;
		return enwikiImages.get(canonicalFileName(enwikiFile));
	};

	for (const source of resolveImageSourceOrder(override)) {
		const image = source === 'enwiki' ? resolveEnwiki() : resolveCommons();
		if (image) return image;
	}

	return undefined;
}

export function deduplicateArtworksByImage(artworks: Artwork[]): Artwork[] {
	const seenImageKeys = new Set<string>();
	const result: Artwork[] = [];

	for (const artwork of artworks) {
		const imageKey = artwork.image?.sourceUrl ?? artwork.image?.url;
		if (!imageKey) continue;
		const normalizedKey = imageKey.split('?')[0].toLowerCase();
		if (seenImageKeys.has(normalizedKey)) continue;
		seenImageKeys.add(normalizedKey);
		result.push(artwork);
	}

	return result;
}
