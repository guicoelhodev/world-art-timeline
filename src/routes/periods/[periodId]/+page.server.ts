import { error } from '@sveltejs/kit';
import { PUBLIC_PAGE_CACHE_CONTROL } from '$lib/server/cache-headers';
import { loadTimelinePeriod } from '$lib/server/timeline';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params, setHeaders }) => {
	const period = await loadTimelinePeriod(params.periodId, fetch);

	if (!period) error(404, 'Art period not found');

	setHeaders({ 'cache-control': PUBLIC_PAGE_CACHE_CONTROL });

	return { period };
};
