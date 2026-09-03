import { error } from '@sveltejs/kit';
import { timelineSeed } from '$lib/data/timeline-seed';
import { loadArtistRoom } from '$lib/server/artist-room';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const author = url.searchParams.get('author')?.trim() || 'Michelangelo';
	const artistId = url.searchParams.get('artist')?.trim();
	const normalizedAuthor = author.toLowerCase();
	const periodId = timelineSeed.find((period) =>
		period.movements.some((movement) =>
			movement.artists.some(
				(artist) =>
					(artistId && artist.wikidataId === artistId) ||
					artist.name.toLowerCase() === normalizedAuthor ||
					artist.wikipediaTitle?.toLowerCase() === normalizedAuthor
			)
		)
	)?.id;

	try {
		return {
			...(await loadArtistRoom(author, artistId)),
			periodId
		};
	} catch (cause) {
		console.error(cause);
		error(502, `Could not load room data for ${author}`);
	}
};
