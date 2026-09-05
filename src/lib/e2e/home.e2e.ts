import { expect, test } from '@playwright/test';

test('lists curated periods and navigates to a selected period', async ({ page }) => {
	await page.goto('/');

	const periods = page.getByRole('link', { name: /^Explore / });
	await expect(periods).toHaveCount(5);

	await periods.first().click();
	await expect(page).toHaveURL(/\/periods\/medieval$/);
});
