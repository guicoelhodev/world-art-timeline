import { error } from '@sveltejs/kit';
import { loadTimelinePeriod } from '$lib/server/timeline';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params }) => {
	const period = await loadTimelinePeriod(params.periodId, fetch);

	if (!period) error(404, 'Art period not found');

	return { period };
};
