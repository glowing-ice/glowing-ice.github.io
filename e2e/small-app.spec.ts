import { expect, test, type Page } from '@playwright/test';
import { open } from './app';

// Navigations the site has none of, on a small app (`small-app`): shallow ones, which change the address
// and leave the page, and pages that SvelteKit renders as soon as their link is hovered.

const OUTER = 'main > .glowing-ice > .glowing-ice-page > .glowing-ice-stage';

/** What the app has noted since it was last asked: the pages it made, and the rules that played. */
const noted = (page: Page) =>
	page.evaluate(() => (window as unknown as { log: string[] }).log.splice(0));

/** The same, but the rules alone, once the page called `name` stands there by itself. */
async function played(page: Page, name: string) {
	await expect(page.locator('h1')).toHaveText([name]);
	return (await noted(page)).filter((note) => /^(plays|leaves)/.test(note));
}

const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true });

/** Puts the address of another page over the one on show, which stays. */
async function cover(page: Page, name: string) {
	await page.getByRole('button', { name: `${name} over this page`, exact: true }).click();
	await expect(page).toHaveURL(name);
}

async function readDownTo(page: Page, y: number) {
	await page.locator(OUTER).evaluate((stage, y) => (stage.scrollTop = y), y);
}

const place = (page: Page) => page.locator(OUTER).evaluate((stage) => stage.scrollTop);

for (const [build, port] of [
	['as SvelteKit is', 4181],
	['with forkPreloads', 4182]
] as const) {
	test.describe(build, () => {
		test.use({ baseURL: `http://localhost:${port}` });

		test('a shallow navigation plays nothing, and leaves the page where it was read', async ({
			page
		}) => {
			await open(page, '/n/one');
			await readDownTo(page, 700);
			await noted(page);

			await cover(page, '/n/two');
			expect(await played(page, '/n/one')).toEqual([]);
			expect(await place(page)).toBe(700);

			await page.goBack();
			await expect(page).toHaveURL('/n/one');
			expect(await played(page, '/n/one')).toEqual([]);
			expect(await place(page)).toBe(700);
		});

		test('back to a page under a shallow address plays its rule, and finds its place', async ({
			page
		}) => {
			await open(page, '/a');
			await readDownTo(page, 700);
			await cover(page, '/b');
			await link(page, '/').click();
			await played(page, '/');

			await page.goBack();
			await expect(page).toHaveURL('/b');
			expect(await played(page, '/a')).toEqual(['leaves for /a', 'plays /a']);
			expect(await place(page)).toBe(700);

			await page.goForward();
			expect(await played(page, '/')).toEqual(['leaves for /', 'plays /']);
		});

		test('so does one whose shallow address is the page being left', async ({ page }) => {
			await open(page, '/a');
			await cover(page, '/b');
			await link(page, '/').click();
			await played(page, '/');
			await link(page, '/b').click();
			await played(page, '/b');

			await page.evaluate(() => history.go(-2));
			expect(await played(page, '/a')).toEqual(['leaves for /a', 'plays /a']);
		});

		test('the instance around that page plays it, whatever the shallow address', async ({
			page
		}) => {
			await open(page, '/n/one');
			await readDownTo(page, 700);
			await cover(page, '/a');
			await link(page, '/n/two').click();
			await played(page, '/n/two');

			await page.goBack();
			await expect(page).toHaveURL('/a');
			expect(await played(page, '/n/one')).toEqual([
				'leaves for /n/one, nested',
				'plays /n/one, nested'
			]);
			expect(await place(page)).toBe(700);

			// The other way round: the address is nested, and the page isn't.
			await link(page, '/a').click();
			await cover(page, '/n/two');
			await link(page, '/n/one').click();
			await played(page, '/n/one');
			await page.goBack();
			await expect(page).toHaveURL('/n/two');
			expect(await played(page, '/a')).toEqual(['leaves for /a', 'plays /a']);
		});
	});
}

test.describe('a link hovered first, with forkPreloads', () => {
	test.use({ baseURL: 'http://localhost:4182' });

	/** Hovers a link, until SvelteKit has rendered its page, out of sight. No rule is asked about it. */
	async function hover(page: Page, name: string) {
		await noted(page);
		await link(page, name).hover();
		await expect.poll(() => noted(page)).toEqual([`renders ${name}`]);
	}

	test('plays its rule', async ({ page }) => {
		await open(page, '/');
		await hover(page, '/a');
		await expect(page.locator('h1')).toHaveText(['/']);
		await link(page, '/a').click();
		expect(await played(page, '/a')).toEqual(['leaves for /a', 'plays /a']);

		await hover(page, '/b');
		await link(page, '/b').click();
		expect(await played(page, '/b')).toEqual(['leaves for /b', 'plays /b']);
	});

	test('plays it by the nested instance alone', async ({ page }) => {
		await open(page, '/n/one');
		await readDownTo(page, 700);
		await hover(page, '/n/two');
		expect(await place(page)).toBe(700);
		await link(page, '/n/two').click();
		expect(await played(page, '/n/two')).toEqual([
			'leaves for /n/two, nested',
			'plays /n/two, nested'
		]);
		expect(await place(page)).toBe(0);

		await hover(page, '/n/one');
		await link(page, '/n/one').click();
		expect(await played(page, '/n/one')).toEqual([
			'leaves for /n/one, nested',
			'plays /n/one, nested'
		]);
	});

	test('changes nothing for a link that is followed instead', async ({ page }) => {
		await open(page, '/');
		await hover(page, '/a');
		await link(page, '/b').click();
		expect(await played(page, '/b')).toEqual(['leaves for /b', 'plays /b']);

		await hover(page, '/n/one');
		await link(page, '/a').click();
		expect(await played(page, '/a')).toEqual(['leaves for /a', 'plays /a']);
	});
});
