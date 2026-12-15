import { describe, expect, it } from 'vitest';
import type { Artwork, ImageMetadata } from '$lib/types/domain';
import {
	WIKIDATA_TYPES,
	deduplicateArtworksByImage,
	isEligibleArtworkCandidate,
	scoreArtworkCandidate,
	scoreImageCandidate,
	selectBestArtworkImage,
	type ArtworkCandidateInput
} from './artwork-selection';

function makeCandidate(overrides: Partial<ArtworkCandidateInput> = {}): ArtworkCandidateInput {
	return {
		id: 'Q100',
		imageFiles: ['Example_Painting.jpg'],
		typeIds: [WIKIDATA_TYPES.painting],
		sitelinks: 20,
		...overrides
	};
}

function makeImage(overrides: Partial<ImageMetadata> = {}): ImageMetadata {
	return {
		url: 'https://upload.wikimedia.org/wikipedia/commons/a/a1/Example.jpg',
		thumbnailUrl:
			'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/Example.jpg/960px-Example.jpg',
		width: 1600,
		height: 1200,
		mime: 'image/jpeg',
		license: 'Public domain',
		sourceUrl: 'https://commons.wikimedia.org/wiki/File:Example.jpg',
		...overrides
	};
}

describe('isEligibleArtworkCandidate', () => {
	it('accepts paintings and rejects non-artwork buildings or disciplines even when visualTypeIds is undefined', () => {
		const painting = makeCandidate({ id: 'Q1', typeIds: [WIKIDATA_TYPES.painting] });
		const chapel = makeCandidate({
			id: 'Q2',
			typeIds: [WIKIDATA_TYPES.chapel, WIKIDATA_TYPES.visualArtwork]
		});
		const discipline = makeCandidate({ id: 'Q3', typeIds: [WIKIDATA_TYPES.academicDiscipline] });

		expect(isEligibleArtworkCandidate(painting, undefined)).toBe(true);
		expect(isEligibleArtworkCandidate(chapel, undefined)).toBe(false);
		expect(isEligibleArtworkCandidate(discipline, undefined)).toBe(false);
	});

	it('respects artist excludeArtworkIds, excludeTypeIds, and forced artworkIds', () => {
		const sculpture = makeCandidate({ id: 'Q10', typeIds: [WIKIDATA_TYPES.sculpture] });
		const excludedWork = makeCandidate({ id: 'Q11', typeIds: [WIKIDATA_TYPES.painting] });
		const forcedWork = makeCandidate({ id: 'Q12', typeIds: [] });

		const override = {
			excludeTypeIds: [WIKIDATA_TYPES.sculpture],
			excludeArtworkIds: ['Q11'],
			artworkIds: ['Q12']
		};

		expect(
			isEligibleArtworkCandidate(sculpture, new Set([WIKIDATA_TYPES.sculpture]), override)
		).toBe(false);
		expect(
			isEligibleArtworkCandidate(excludedWork, new Set([WIKIDATA_TYPES.painting]), override)
		).toBe(false);
		expect(
			isEligibleArtworkCandidate(forcedWork, new Set([WIKIDATA_TYPES.painting]), override)
		).toBe(true);
	});
});

describe('scoreArtworkCandidate', () => {
	it('ranks fixed artworkIds ahead of other candidates in declared order', () => {
		const first = makeCandidate({ id: 'Q1', sitelinks: 1 });
		const second = makeCandidate({ id: 'Q2', sitelinks: 2 });
		const popular = makeCandidate({ id: 'Q3', sitelinks: 150 });
		const override = { artworkIds: ['Q1', 'Q2'] };

		expect(scoreArtworkCandidate(first, override)).toBeGreaterThan(
			scoreArtworkCandidate(second, override)
		);
		expect(scoreArtworkCandidate(second, override)).toBeGreaterThan(
			scoreArtworkCandidate(popular, override)
		);
	});

	it('prefers paintings over sculptures by default and boosts preferredTypeIds when configured', () => {
		const painting = makeCandidate({ id: 'Q1', typeIds: [WIKIDATA_TYPES.painting], sitelinks: 10 });
		const sculpture = makeCandidate({
			id: 'Q2',
			typeIds: [WIKIDATA_TYPES.sculpture],
			sitelinks: 10
		});

		expect(scoreArtworkCandidate(painting)).toBeGreaterThan(scoreArtworkCandidate(sculpture));
		expect(
			scoreArtworkCandidate(sculpture, { preferredTypeIds: [WIKIDATA_TYPES.sculpture] })
		).toBeGreaterThan(
			scoreArtworkCandidate(painting, { preferredTypeIds: [WIKIDATA_TYPES.sculpture] })
		);
	});

	it('penalizes snapshot-only Commons files when there is no Wikipedia article', () => {
		const clean = makeCandidate({
			id: 'Q1',
			imageFiles: ['Artist_-_Painting_-_Google_Art_Project.jpg'],
			sitelinks: 5
		});
		const snapshot = makeCandidate({
			id: 'Q2',
			imageFiles: ['Plaza_de_Dali_street.jpg'],
			sitelinks: 5
		});

		expect(scoreArtworkCandidate(clean)).toBeGreaterThan(scoreArtworkCandidate(snapshot));
	});
});

describe('scoreImageCandidate and selectBestArtworkImage', () => {
	it('prefers public-domain museum scans over tourist snapshots', () => {
		const scan = makeImage({
			width: 2400,
			height: 1800,
			license: 'Public domain'
		});
		const snapshot = makeImage({
			width: 1200,
			height: 900,
			license: 'CC BY-SA 4.0'
		});

		expect(scoreImageCandidate('Painting_-_Google_Art_Project.jpg', scan)).toBeGreaterThan(
			scoreImageCandidate('Plaza_de_Dali_exposicio.jpg', snapshot)
		);
	});

	it('selects images according to imageSourceOrder and falls back cleanly', () => {
		const commonsImg = makeImage({
			sourceUrl: 'https://commons.wikimedia.org/wiki/File:Street_Mural.jpg'
		});
		const enwikiImg = makeImage({
			license: 'Fair use',
			sourceUrl: 'https://en.wikipedia.org/wiki/File:PicassoGuernica.jpg'
		});
		const commonsImages = new Map([['Street Mural.jpg', commonsImg]]);
		const enwikiImages = new Map([['PicassoGuernica.jpg', enwikiImg]]);

		expect(
			selectBestArtworkImage({
				artworkId: 'Q175036',
				commonsFiles: ['Street_Mural.jpg'],
				enwikiFile: 'PicassoGuernica.jpg',
				commonsImages,
				enwikiImages
			})
		).toBe(commonsImg);

		expect(
			selectBestArtworkImage({
				artworkId: 'Q175036',
				commonsFiles: ['Street_Mural.jpg'],
				enwikiFile: 'PicassoGuernica.jpg',
				commonsImages,
				enwikiImages,
				override: { imageSourceOrder: ['enwiki', 'commons'] }
			})
		).toBe(enwikiImg);

		expect(
			selectBestArtworkImage({
				artworkId: 'Q175036',
				commonsFiles: ['Street_Mural.jpg'],
				enwikiFile: undefined,
				commonsImages,
				enwikiImages,
				override: { imageSourceOrder: ['enwiki', 'commons'] }
			})
		).toBe(commonsImg);
	});

	it('honors explicit enwiki and commons imageFiles overrides', () => {
		const enwikiOverrideImg = makeImage({
			sourceUrl: 'https://en.wikipedia.org/wiki/File:Override.jpg'
		});
		const commonsImg = makeImage({
			sourceUrl: 'https://commons.wikimedia.org/wiki/File:Default.jpg'
		});

		const selected = selectBestArtworkImage({
			artworkId: 'Q99',
			commonsFiles: ['Default.jpg'],
			enwikiFile: undefined,
			commonsImages: new Map([['Default.jpg', commonsImg]]),
			enwikiImages: new Map([['Override.jpg', enwikiOverrideImg]]),
			override: {
				imageFiles: {
					Q99: { source: 'enwiki', file: 'Override.jpg' }
				}
			}
		});

		expect(selected).toBe(enwikiOverrideImg);
	});
});

describe('deduplicateArtworksByImage', () => {
	it('removes subsequent artworks sharing the same image sourceUrl', () => {
		const sharedImage = makeImage({
			sourceUrl: 'https://commons.wikimedia.org/wiki/File:Shared.jpg'
		});
		const otherImage = makeImage({
			sourceUrl: 'https://commons.wikimedia.org/wiki/File:Other.jpg'
		});
		const makeArtwork = (id: string, image: ImageMetadata): Artwork => ({
			id,
			artistId: 'Q1',
			title: { en: id },
			description: { en: '' },
			sourceUrl: { en: `https://www.wikidata.org/wiki/${id}` },
			wikidataUrl: `https://www.wikidata.org/wiki/${id}`,
			image
		});

		const result = deduplicateArtworksByImage([
			makeArtwork('Q1', sharedImage),
			makeArtwork('Q2', { ...sharedImage, sourceUrl: `${sharedImage.sourceUrl}?v=2` }),
			makeArtwork('Q3', otherImage)
		]);

		expect(result.map((artwork) => artwork.id)).toEqual(['Q1', 'Q3']);
	});
});
