import { expect, test, type Page } from '@playwright/test';
import { alone, DOCS, open, SITE } from './app';

/*
 * The elements `PageTransitions` puts around what a layout renders: a page, or another layout with
 * a `PageTransitions` of its own. The page on show takes its place in the layout like any other
 * element, so what comes after it stands below it, at every level. The site is as tall as the window,
 * so most of these let it grow, and give two of its nested layouts a footer.
 */

const FOOTER = 40;

/** Gives the site's layout and the docs' inside it a footer each. */
const addFooters = (page: Page) =>
	page.evaluate((height) => {
		for (const [layout, id] of [
			['.ice', 'inner'],
			['.window', 'outer']
		]) {
			const footer = document.createElement('footer');
			footer.id = id;
			footer.style.cssText = `flex: none; height: ${height}px`;
			document.querySelector(layout)!.append(footer);
		}
	}, FOOTER);

/** Lets the document scroll, and every layout in it be as tall as what it holds. */
const letGrow = (page: Page) =>
	page.addStyleTag({
		content: `
			.window { height: auto !important; min-height: 100dvh }
			.ice, .ice-stage, .demo, .demo-stage { height: auto !important; overflow: visible !important }
			.glowing-ice-stage { overflow: visible !important }
			.break-up { display: none }`
	});

/** Follows a link where it stands: Playwright's own click scrolls it into view first. */
const follow = (page: Page, link: string) =>
	page.evaluate((link) => document.querySelector<HTMLElement>(link)!.click(), link);

/** Waits for this many pages on a stage, the old ones on their way, and stops them there. */
async function stop(page: Page, stage: string, count: number) {
	await page.waitForFunction(
		([stage, count]) => {
			const stages = [...document.querySelectorAll<HTMLElement>(stage)];
			const going = ({ parentElement }: HTMLElement) =>
				parentElement!
					.getAnimations()
					.some(({ effect }) => Number(effect!.getTiming().duration) > 0);
			if (stages.length !== count || scrollY || !stages.slice(1).every(going)) return false;
			for (const animation of document.getAnimations()) animation.pause();
			return true;
		},
		[stage, count] as const
	);
}

/**
 * Where things are from the top of the document, without what a transition does to them: the end of
 * the docs' page on show, and both footers.
 */
const ends = (page: Page) =>
	page.evaluate((docs) => {
		const topOf = (el: Element | null) => {
			let top = 0;
			for (let up = el as HTMLElement | null; up; up = up.offsetParent as HTMLElement | null) {
				top += up.offsetTop;
			}
			return top;
		};
		const shown = document.querySelector<HTMLElement>(`${docs} > *`)!;
		return {
			page: topOf(shown) + shown.offsetHeight,
			inner: topOf(document.querySelector('#inner')),
			outer: topOf(document.querySelector('#outer')),
			tall: shown.offsetHeight > innerHeight
		};
	}, DOCS);

/** Offsets are whole pixels, and each level may round its own. */
const close = (actual: number, expected: number) =>
	expect(Math.abs(actual - expected), `${actual}, not ${expected}`).toBeLessThanOrEqual(2);

async function expectBelow(page: Page) {
	const { page: end, inner, outer, tall } = await ends(page);
	expect(tall).toBe(true);
	close(inner, end);
	close(outer, inner + FOOTER);
}

test.describe('The elements around a page', () => {
	test('are as tall as it, so footers stand below it, in nested layouts too', async ({ page }) => {
		await open(page, '/guide');
		await letGrow(page);
		await addFooters(page);
		await expectBelow(page);

		await follow(page, 'a.ice-section[href="/rules"]');
		await stop(page, DOCS, 2);
		// Already while the old page leaves: it takes up no room.
		await expectBelow(page);
	});

	test('keep the page being left at the size it had, next to a shorter one', async ({ page }) => {
		await open(page, '/guide');
		await letGrow(page);
		const sizeOf = (nth: number) =>
			page
				.locator(DOCS)
				.nth(nth)
				.evaluate(({ parentElement }) => {
					const { width, height } = getComputedStyle(parentElement!);
					return { width, height };
				});
		const before = await sizeOf(0);

		await follow(page, 'a.ice-section[href="/scroll"]');
		await stop(page, DOCS, 2);
		expect(await sizeOf(1)).toEqual(before);
		expect((await sizeOf(0)).height).not.toBe(before.height);
	});

	test('leave room for what stands beside them in a layout of a fixed height', async ({ page }) => {
		await open(page, '/guide');
		await addFooters(page);
		const { bottoms, window, scrolls, document } = await page.evaluate((docs) => {
			const stage = globalThis.document.querySelector(docs)!;
			const bottomOf = (el: Element) => el.getBoundingClientRect().bottom;
			return {
				bottoms: [stage, ...globalThis.document.querySelectorAll('footer')].map(bottomOf),
				window: innerHeight,
				scrolls: stage.scrollHeight > stage.clientHeight,
				document: globalThis.document.documentElement.scrollHeight
			};
		}, DOCS);
		// The docs' stage, two levels down, still scrolls, and the document doesn't.
		expect(bottoms).toEqual([window - 2 * FOOTER, window - FOOTER, window]);
		expect(scrolls).toBe(true);
		expect(document).toBe(window);
	});

	test('move a page once, when its whole layout leaves while it does', async ({ page }) => {
		await open(page, '/guide');
		await letGrow(page);
		await page.addStyleTag({ content: '.landing, .ice { min-height: 3000px !important }' });
		const guide = await page.locator(DOCS).elementHandle();
		const top = () =>
			guide!.evaluate((stage) => {
				let top = -scrollY;
				let up = stage as HTMLElement | null;
				for (; up; up = up.offsetParent as HTMLElement | null) top += up.offsetTop;
				return top;
			});
		const atTop = await top();

		await page.evaluate(() => scrollTo(0, 700));
		await follow(page, 'a.ice-section[href="/rules"]');
		await stop(page, DOCS, 2);
		close(await top(), atTop - 700);

		// It goes up with the document, and then out with the docs around it.
		await page.evaluate(() => scrollTo(0, 300));
		close(await top(), atTop - 1000);
		await follow(page, '.ice-mark');
		await stop(page, SITE, 2);
		close(await top(), atTop - 1000);
	});

	test('are as tall as the page again once the old one has gone', async ({ page }) => {
		await open(page, '/guide');
		await letGrow(page);
		await addFooters(page);
		await follow(page, 'a.ice-section[href="/rules"]');
		await expect(page).toHaveURL('/rules');
		await alone(page, DOCS);
		await expectBelow(page);
	});
});
