import { describe, expect, it } from 'vitest';
import { loadArtistRoom } from './artist-room';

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
