import { test, expect, type Page } from '@playwright/test';
import { DEMO, DOCS, letDocsScroll, open, reload, slowly } from './app';

/*
 * Glowing Ice and the browser's own back and forward animation. A swipe back on a phone or a
 * trackpad is animated by the browser, which then says so on the popstate event
 * (hasUAVisualTransition). Playwright can't swipe, so the swipe test marks the popstate the
 * same way, from a listener that runs before the page's own.
 */

const GUIDE = '/guide';
const RULES = '/rules';
const FIELD = '/demo';

/** Opens the Rules page from the Guide, then goes back; reports the docs' stages on arrival. */
async function backToGuide(page: Page) {
	await open(page, GUIDE);
	await page.click('a.ice-section:text("Rules")');
	await expect(page).toHaveURL(RULES);
	// Let the thaw finish, so only the Rules page stands on the docs' stage.
	await expect(page.locator('.ice-stage .glowing-ice-stage')).toHaveCount(1);
	await slowly(page);
	await page.goBack();
	// Polled every frame from the moment the Guide is back on the stage.
	const arrival = await page.waitForFunction(() => {
		if (![...document.querySelectorAll('h1')].some((h1) => h1.textContent === 'Guide')) return null;
		const stages = [...document.querySelectorAll('.ice-stage .glowing-ice-stage')];
		const moving = stages.filter((stage) => stage.getAnimations().length > 0);
		return { stages: stages.length, moving: moving.length };
	});
	return arrival.jsonValue();
}

test.describe('Glowing Ice, back and forward', () => {
	test('a plain back plays its rule: both pages pass on the stage', async ({ page }) => {
		const arrival = await backToGuide(page);
		expect(arrival.stages).toBe(2);
		expect(arrival.moving).toBeGreaterThan(0);
	});

	test('a swipe back the browser animated is not animated again', async ({ page }) => {
		await page.addInitScript(() => {
			addEventListener(
				'popstate',
				(event) => Object.defineProperty(event, 'hasUAVisualTransition', { value: true }),
				{ capture: true }
			);
		});
		const arrival = await backToGuide(page);
		expect(arrival.stages).toBe(1);
		expect(arrival.moving).toBe(0);
	});
});

/*
 * Where back and forward bring a scrolling stage to: each page where it was left, kept by
 * history entry. Links are clicked in the page, as a reader would: Playwright's own click
 * scrolls a link into view first, which would move the stage being measured.
 */

/** Waits for one page alone on a stage, standing still, once the page marked leaving has gone. */
async function settled(page: Page, stage: string) {
	await page.waitForFunction(
		(stage) => {
			const leaving = (window as unknown as { leaving?: Element }).leaving;
			const stages = document.querySelectorAll(stage);
			return !leaving?.isConnected && stages.length === 1 && stages[0].getAnimations().length === 0;
		},
		stage,
		{ polling: 100 }
	);
}

/** Marks the page on a stage now, so `settled` waits for it to leave. */
async function leaving(page: Page, stage: string) {
	await page.evaluate((stage) => {
		(window as unknown as { leaving?: Element | null }).leaving = document.querySelector(stage);
	}, stage);
}

const topOf = (page: Page, stage: string) =>
	page.evaluate((stage) => Math.round(document.querySelector(stage)!.scrollTop), stage);

async function scrollStage(page: Page, stage: string, y: number) {
	await page.evaluate(([stage, y]) => (document.querySelector(stage)!.scrollTop = y), [
		stage,
		y
	] as const);
}

/** Follows a link on the page, found by its text, as a click in the page would. */
async function follow(page: Page, stage: string, selector: string, text: string) {
	await leaving(page, stage);
	await page.evaluate(
		([selector, text]) =>
			[...document.querySelectorAll<HTMLAnchorElement>(selector)]
				.find((a) => a.textContent?.trim().includes(text))!
				.click(),
		[selector, text] as const
	);
	await settled(page, stage);
}

async function back(page: Page, stage: string) {
	await leaving(page, stage);
	await page.evaluate(() => history.back());
	await settled(page, stage);
}

/** Moves across a #hash on one page, and waits until the browser has, and has drawn it. */
async function acrossHash(page: Page, move: () => void) {
	await page.evaluate(() => {
		(window as unknown as { crossed: Promise<void> }).crossed = new Promise((resolve) =>
			addEventListener(
				'hashchange',
				() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
				{ once: true }
			)
		);
	});
	await page.evaluate(move);
	await page.evaluate(() => (window as unknown as { crossed: Promise<void> }).crossed);
}

/**
 * The places every browser keeps: with the Navigation API, and with SvelteKit's snapshot. What
 * the snapshot can't do until SvelteKit has a change is expected to fail, so the test says when
 * it has.
 * @param snapshot Whether the places are kept by the snapshot.
 */
function keepsPlaces(snapshot = false) {
	test('two visits to one page keep their own places', async ({ page }) => {
		await open(page, GUIDE);
		await settled(page, DOCS);
		await scrollStage(page, DOCS, 1500);
		await follow(page, DOCS, 'a.ice-section', 'Rules');
		await follow(page, DOCS, 'a.ice-section', 'Guide');
		await scrollStage(page, DOCS, 200);
		await follow(page, DOCS, 'a.ice-section', 'Rules');

		await back(page, DOCS);
		expect(await topOf(page, DOCS)).toBe(200);
		await back(page, DOCS);
		await back(page, DOCS);
		expect(await topOf(page, DOCS)).toBe(1500);
	});

	test('a reload keeps the place to come back to', async ({ page }) => {
		await open(page, GUIDE);
		await settled(page, DOCS);
		await scrollStage(page, DOCS, 1500);
		await follow(page, DOCS, 'a.ice-section', 'Rules');
		await reload(page);
		await settled(page, DOCS);
		await back(page, DOCS);
		expect(await topOf(page, DOCS)).toBe(1500);
	});

	test('a nested layout on a stage further out: to the top, and back to its place', async ({
		page
	}) => {
		await open(page, '/demo/nilas');
		await letDocsScroll(page);
		await scrollStage(page, DOCS, 600);
		await follow(page, DEMO, 'a[rel=next]', '');
		expect(await topOf(page, DOCS)).toBe(0);
		await scrollStage(page, DOCS, 100);
		await back(page, DEMO);
		await expect.poll(() => topOf(page, DOCS)).toBe(600);

		// Unless the link says not to, as SvelteKit has it for the document.
		await page.evaluate(() =>
			document.querySelector('a[rel=next]')!.setAttribute('data-sveltekit-reset', 'false')
		);
		await follow(page, DEMO, 'a[rel=next]', '');
		expect(await topOf(page, DOCS)).toBe(600);
	});

	test('back into the field: the field is in place when it comes on the stage', async ({
		page
	}) => {
		test.fail(snapshot, 'needs sveltejs/kit#18068');
		await open(page, FIELD);
		await settled(page, DEMO);
		await page.evaluate(() =>
			document.querySelector('[data-gi-grow-tile="pancake"]')!.scrollIntoView({ block: 'center' })
		);
		const left = await topOf(page, DEMO);
		expect(left).toBeGreaterThan(0);
		await follow(page, DEMO, 'a.tile', 'Pancake');
		await expect(page).toHaveURL(/\/demo\/pancake$/);

		// Read the field the moment it is added, before its transition measures it.
		await page.evaluate((stage) => {
			const field = new MutationObserver(() => {
				const added = [...document.querySelectorAll(stage)].find((s) =>
					s.querySelector('[data-gi-grow-tile]')
				);
				if (!added) return;
				(window as unknown as { added: number }).added = Math.round(added.scrollTop);
				field.disconnect();
			});
			field.observe(document.querySelector('.demo-stage')!, { childList: true, subtree: true });
		}, DEMO);
		await back(page, DEMO);
		expect(await page.evaluate(() => (window as unknown as { added: number }).added)).toBe(left);
	});

	test('back and forward across a #hash link on one page', async ({ page }) => {
		test.fail(snapshot, 'needs sveltejs/kit#18046');
		await open(page, GUIDE);
		await settled(page, DOCS);
		await scrollStage(page, DOCS, 1000);
		await acrossHash(page, () => {
			const link = Object.assign(document.createElement('a'), { href: '#your-own', id: 'to-hash' });
			document.body.append(link);
			link.click();
		});
		const atHeading = await topOf(page, DOCS);
		expect(atHeading).not.toBe(1000);
		await acrossHash(page, () => history.back());
		expect(await topOf(page, DOCS)).toBe(1000);
		await acrossHash(page, () => history.forward());
		expect(await topOf(page, DOCS)).toBe(atHeading);
	});
}

test.describe('Glowing Ice, where back and forward bring a page', () => {
	test.use({ viewport: { width: 390, height: 844 } });

	keepsPlaces();
});

test.describe('Glowing Ice, where back and forward bring a page, without the Navigation API', () => {
	test.use({ viewport: { width: 390, height: 844 } });
	test.beforeEach(async ({ page }) => {
		await page.addInitScript(() =>
			Object.defineProperty(window, 'navigation', { value: undefined, configurable: true })
		);
	});

	keepsPlaces(true);
});
