import { error } from '@sveltejs/kit';
import { loadArtistRoom } from '$lib/server/artist-room';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => {
	const author = url.searchParams.get('author')?.trim() || 'Michelangelo';
	const artistId = url.searchParams.get('artist')?.trim();

	try {
		return await loadArtistRoom(author, artistId);
	} catch (cause) {
		console.error(cause);
		error(502, `Could not load room data for ${author}`);
	}
};
