import { error } from '@sveltejs/kit';
import { timelineSeed } from '$lib/data/timeline-seed';
import { loadArtistRoom } from '$lib/server/artist-room';
import { PUBLIC_PAGE_CACHE_CONTROL } from '$lib/server/cache-headers';

import type { PageServerLoad } from './$types';

const periodIdByArtistId = new Map<string, string>();
const periodIdByAuthorName = new Map<string, string>();

for (const period of timelineSeed) {
	for (const movement of period.movements) {
		for (const artist of movement.artists) {
			if (artist.wikidataId) periodIdByArtistId.set(artist.wikidataId, period.id);
			periodIdByAuthorName.set(artist.name.toLowerCase(), period.id);
			if (artist.wikipediaTitle) {
				periodIdByAuthorName.set(artist.wikipediaTitle.toLowerCase(), period.id);
			}
		}
	}
}

export const load: PageServerLoad = async ({ url, setHeaders }) => {
	const author = url.searchParams.get('author')?.trim() || 'Michelangelo';
	const artistId = url.searchParams.get('artist')?.trim();
	const periodId =
		(artistId ? periodIdByArtistId.get(artistId) : undefined) ??
		periodIdByAuthorName.get(author.toLowerCase());

	try {
		const room = await loadArtistRoom(author, artistId);
		setHeaders({ 'cache-control': PUBLIC_PAGE_CACHE_CONTROL });

		return {
			...room,
			periodId
		};
	} catch (cause) {
		console.error(cause);
		error(502, `Could not load room data for ${author}`);
	}
};
