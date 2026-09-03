import { timelineSeed } from '$lib/data/timeline-seed';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	return {
		periods: timelineSeed.map(({ id, name, startYear, endYear }) => ({
			id,
			name,
			startYear,
			endYear
		}))
	};
};
