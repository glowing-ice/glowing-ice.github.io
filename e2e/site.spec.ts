import { expect, test } from '@playwright/test';

test('an address with no page keeps the bar, and leads back to the guide', async ({ page }) => {
	await page.goto('/no-such-page');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('No page here');
	await expect(page).toHaveTitle('Glowing Ice — Page Not Found');
	await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
	await page.getByRole('link', { name: 'Open the guide' }).click();
	await expect(page).toHaveURL('/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Glowing Ice');
	await expect(page).toHaveTitle(/Chosen by Rules/);
});
