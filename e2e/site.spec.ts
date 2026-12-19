import { expect, test } from '@playwright/test';
import { open } from './app';

const PAGES = [
	{ path: '/', heading: 'Glowing Ice', title: /Chosen by Rules$/ },
	{ path: '/guide', heading: 'Guide', title: /Guide: Set Up Page Transitions in SvelteKit$/ },
	{ path: '/rules', heading: 'Rules', title: /Rules, by Example$/ },
	{ path: '/scope', heading: 'Scope', title: /Nested Layouts, One Animation$/ },
	{ path: '/scroll', heading: 'Scroll', title: /Pages That Keep Their Place$/ },
	{ path: '/transitions', heading: 'Transitions', title: /Exact Values You Can Combine$/ },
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

test('the bar fits a small phone, with all that is in it', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 568 });
	await open(page, '/guide');
	const past = await page.locator('.ice-bar :is(a, button)').evaluateAll((all) =>
		all
			.filter((el) => el.checkVisibility())
			.filter((el) => {
				const { left, right } = el.getBoundingClientRect();
				return left < 0 || right > innerWidth || el.scrollWidth > el.clientWidth;
			})
			.map((el) => el.textContent?.trim() || el.getAttribute('aria-label'))
	);
	expect(past).toEqual([]);
});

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

test('the docs are in Markdown too, and llms.txt leads to each', async ({ page, request }) => {
	const index = await (await request.get('/llms.txt')).text();

	for (const name of ['guide', 'rules', 'scope', 'scroll', 'transitions']) {
		await page.goto(`/${name}`);
		const href = await page.locator('link[type="text/markdown"]').getAttribute('href');
		const response = await request.get(new URL(href ?? '', page.url()).href);
		expect(response.ok(), `${name}.md`).toBe(true);
		const markdown = await response.text();

		// Every section and every sample of the page is in it, but for those of a live figure.
		const headings = await page.locator('article h2').allTextContents();
		for (const heading of headings) expect(markdown).toContain(`## ${heading.trim()}`);
		const samples = await page.locator('article pre.gi-code:not([data-live] *)').allTextContents();
		expect(samples.length).toBeGreaterThan(0);
		// In a list, a sample is set in.
		const flat = (text: string) => text.replace(/^\s+/gm, '');
		for (const sample of samples) expect(flat(markdown)).toContain(flat(sample));

		for (const [, file] of markdown.matchAll(/\]\((\w+\.md)/g)) {
			expect((await request.get(`/${file}`)).ok(), `${file}, from ${name}.md`).toBe(true);
		}
		expect(index).toContain(`(https://glowing-ice.github.io/${name}.md)`);
	}

	await page.goto('/demo');
	await expect(page.locator('link[type="text/markdown"]')).toHaveCount(0);
});
