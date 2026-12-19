import { expect, test, type Page } from '@playwright/test';
import { alone, DOCS, open, SITE } from './app';

/*
 * What the site tells GoatCounter. Nothing here reaches it: a stand-in for its script notes what
 * would be counted.
 */

const PUBLIC = 'https://glowing-ice.github.io';

/** Does what GoatCounter's script does: counts the page it loads on, and offers `count`. */
const STAND_IN = `
	window.visits = [];
	window.goatcounter.count = ({ referrer = document.referrer } = {}) => {
		const { pathname } = new URL(document.querySelector('link[rel="canonical"]').href);
		const path = window.goatcounter.path(pathname);
		window.visits.push({ path, title: document.title, referrer });
	};
	window.goatcounter.count();
`;

const visits = (page: Page) =>
	page.evaluate(
		() =>
			(window as unknown as { visits: { path: string; title: string; referrer: string }[] }).visits
	);

test('each page counts once on the public site, and a heading does not', async ({
	page,
	baseURL
}) => {
	// The site as built here, at its public address.
	await page.route(`${PUBLIC}/**`, async (route) => {
		const { pathname } = new URL(route.request().url());
		await route.fulfill({ response: await page.request.get(baseURL + pathname) });
	});
	await page.route('https://gc.zgo.at/**', (route) =>
		route.fulfill({ contentType: 'text/javascript', body: STAND_IN })
	);

	await page.goto(`${PUBLIC}/guide`, { waitUntil: 'networkidle', referer: 'https://example.com/' });
	await alone(page, DOCS);
	await page.locator('a[href$="#left-early"]').first().click();
	await expect(page).toHaveURL(/#left-early$/);
	await page.locator('a.ice-section', { hasText: 'Rules' }).click();
	await expect(page).toHaveURL(/\/rules$/);
	await alone(page, DOCS);
	await page.goBack();
	await expect(page).toHaveURL(/\/guide#left-early$/);
	await alone(page, DOCS);

	const counted = await visits(page);
	const host = new URL(PUBLIC).host;
	expect(counted.map(({ path }) => path)).toEqual([
		`${host}/guide`,
		`${host}/rules`,
		`${host}/guide`
	]);
	expect(counted.map(({ referrer }) => referrer)).toEqual(['https://example.com/', '', '']);
	expect(new Set(counted.map(({ title }) => title)).size).toBe(2);
});

test('a preview does not ask for the counter', async ({ page }) => {
	const asked: string[] = [];
	page.on('request', (request) => asked.push(new URL(request.url()).hostname));
	await open(page, '/');
	await alone(page, SITE);
	expect([...new Set(asked)]).toEqual(['localhost']);
});
