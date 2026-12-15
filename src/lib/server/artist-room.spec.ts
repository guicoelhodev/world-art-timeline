import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadArtistRoom, refreshArtistRoom } from './artist-room';

describe('loadArtistRoom', () => {
	it('returns a generated room by curated Wikidata ID', async () => {
		const room = await loadArtistRoom('Cimabue', 'Q15790');

		expect(room.artist.id).toBe('Q15790');
		expect(room.artist.name.en).toBe('Cimabue');
		expect(room.artworks.length).toBeGreaterThan(0);
	});

	it('resolves a generated room by slugified author name without Wikidata ID', async () => {
		const room = await loadArtistRoom('  cimabue  ');

		expect(room.artist.id).toBe('Q15790');
		expect(room.language).toBe('en');
	});

	it('rejects malformed Wikidata IDs', async () => {
		await expect(loadArtistRoom('Cimabue', 'invalid-id')).rejects.toThrow(
			'Invalid Wikidata artist ID'
		);
	});
});

describe('refreshArtistRoom', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('falls back to mul artist labels and resolves English Wikipedia images when Commons P18 is missing', async () => {
		vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
			const url = String(input);

			if (url.includes('Special:EntityData/Q999999.json')) {
				return Response.json({
					entities: {
						Q999999: {
							labels: { mul: { value: 'Modernist Artist' } },
							descriptions: { en: { value: '20th-century painter' } },
							sitelinks: {
								enwiki: {
									title: 'Modernist Artist',
									url: 'https://en.wikipedia.org/wiki/Modernist_Artist'
								}
							}
						}
					}
				});
			}

			if (url.includes('query.wikidata.org/sparql')) {
				const query = new URL(url).searchParams.get('query') ?? '';

				if (
					query.includes('?work wdt:P18 ?imageValue;') &&
					query.includes('ORDER BY DESC(?sitelinks)')
				) {
					return Response.json({ results: { bindings: [] } });
				}

				if (
					query.includes('schema:isPartOf <https://en.wikipedia.org/>') &&
					query.includes('ORDER BY DESC(?sitelinks)')
				) {
					return Response.json({
						results: {
							bindings: [
								{
									work: { value: 'http://www.wikidata.org/entity/Q12345' },
									typeIds: { value: 'http://www.wikidata.org/entity/Q3305213' },
									sitelinks: { value: '42' },
									article: { value: 'https://en.wikipedia.org/wiki/Iconic_Modern_Painting' }
								}
							]
						}
					});
				}

				if (query.includes('wdt:P279* wd:Q4502142')) {
					return Response.json({
						results: {
							bindings: [{ type: { value: 'http://www.wikidata.org/entity/Q3305213' } }]
						}
					});
				}

				return Response.json({
					results: {
						bindings: [
							{
								work: { value: 'http://www.wikidata.org/entity/Q12345' },
								workLabel: { value: 'Iconic Modern Painting' },
								workDescription: { value: '1931 painting' },
								inception: { value: '+1931-01-01T00:00:00Z' },
								article: { value: 'https://en.wikipedia.org/wiki/Iconic_Modern_Painting' },
								typeLabels: { value: 'painting' },
								movementLabel: { value: 'Surrealism' }
							}
						]
					}
				});
			}

			if (url.includes('en.wikipedia.org/w/api.php')) {
				const params = new URL(url).searchParams;
				const prop = params.get('prop');

				if (prop === 'pageimages') {
					return Response.json({
						query: {
							pages: [
								{
									title: 'Iconic Modern Painting',
									pageimage: 'Iconic_Modern_Painting.jpg'
								}
							]
						}
					});
				}

				if (prop === 'imageinfo') {
					return Response.json({
						query: {
							pages: [
								{
									title: 'File:Iconic Modern Painting.jpg',
									imageinfo: [
										{
											url: 'https://upload.wikimedia.org/wikipedia/en/a/ab/Iconic_Modern_Painting.jpg',
											thumburl:
												'https://upload.wikimedia.org/wikipedia/en/a/ab/Iconic_Modern_Painting.jpg',
											width: 400,
											height: 300,
											mime: 'image/jpeg',
											descriptionurl:
												'https://en.wikipedia.org/wiki/File:Iconic_Modern_Painting.jpg',
											extmetadata: {
												LicenseShortName: { value: 'Fair use' },
												NonFree: { value: 'true' }
											}
										}
									]
								}
							]
						}
					});
				}

				if (prop === 'extracts') {
					return Response.json({
						query: {
							pages: [
								{
									title: 'Iconic Modern Painting',
									extract: 'A landmark modernist painting.'
								}
							]
						}
					});
				}
			}

			return Response.json({ query: { pages: [] } });
		});

		const room = await refreshArtistRoom('Modernist Artist', 'Q999999');

		expect(room.artist.name.en).toBe('Modernist Artist');
		expect(room.artist.slug).toBe('modernist-artist');
		expect(room.artworks).toHaveLength(1);
		expect(room.artworks[0]?.title.en).toBe('Iconic Modern Painting');
		expect(room.artworks[0]?.artworkType?.en).toBe('painting');
		expect(room.artworks[0]?.movement?.en).toBe('Surrealism');
		expect(room.artworks[0]?.image?.url).toContain('upload.wikimedia.org/wikipedia/en/');
		expect(room.artworks[0]?.license).toBe('Fair use');
		expect(room.artworks[0]?.credit).toBe('via English Wikipedia');
	});
});
