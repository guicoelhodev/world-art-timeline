import { timelineSeed } from '$lib/data/timeline-seed';
import { PUBLIC_PAGE_CACHE_CONTROL } from '$lib/server/cache-headers';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ setHeaders }) => {
	setHeaders({ 'cache-control': PUBLIC_PAGE_CACHE_CONTROL });

	return {
		periods: timelineSeed.map(({ id, name, startYear, endYear }) => ({
			id,
			name,
			startYear,
			endYear
		}))
	};
};
