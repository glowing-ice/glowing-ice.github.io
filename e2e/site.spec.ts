import { expect, test } from '@playwright/test';
import { open } from './app';

const PAGES = [
	{ path: '/', heading: 'Glowing Ice', title: /Chosen by Rules$/ },
	{ path: '/guide', heading: 'Guide', title: /Guide: Set Up Page Transitions in SvelteKit$/ },
	{ path: '/rules', heading: 'Rules', title: /Rules, by Example$/ },
	{ path: '/scope', heading: 'Scope', title: /Nested Layouts, One Animation$/ },
	{ path: '/scroll', heading: 'Scroll', title: /Pages That Keep Their Place$/ },
	{ path: '/demo', heading: 'Five forms of sea ice', title: /Five Forms of Sea Ice$/ },
	{ path: '/demo/pancake', heading: 'Pancake', title: /Sea Ice, Form by Form$/ }
];

for (const { path, heading, title } of PAGES) {
	test(`${path} opens, and starts without an error`, async ({ page }) => {
		const errors: string[] = [];
		page.on('pageerror', (error) => errors.push(error.message));
		page.on('console', (message) => {
			if (message.type() === 'error') errors.push(message.text());
		});
		await open(page, path);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
		await expect(page).toHaveTitle(title);
		expect(errors).toEqual([]);
	});
}

test('an address with no page keeps the bar, and leads back to the guide', async ({ page }) => {
	await open(page, '/no-such-page');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('No page here');
	await expect(page).toHaveTitle('Glowing Ice — Page Not Found');
	await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
	await page.getByRole('link', { name: 'Open the guide' }).click();
	await expect(page).toHaveURL('/guide');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Guide');
	await expect(page).toHaveTitle(/Guide: /);
});
