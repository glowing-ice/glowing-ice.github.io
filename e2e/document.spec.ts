import { expect, test, type Page } from '@playwright/test';
import { alone, atSpeed, DEMO, DOCS, letDocsScroll, open, SITE, slowly } from './app';

/*
 * Pages on a document that scrolls, as in an app without `scroll`. The site is as tall as the
 * window, so these let it grow, and its pages with it. What is measured is where each page is on
 * screen, every frame from the click until the old one has gone.
 */

/**
 * Lets the document scroll, with pages this tall. The landing page's ice isn't drawn as it breaks:
 * over so tall a page, a slow machine would show hardly a frame of the pages passing.
 */
const letScroll = (page: Page, css = '') =>
	page.addStyleTag({
		content: `.window { height: auto !important; min-height: 100dvh } .break-up { display: none } ${css}`
	});

/** Scrolls the document, which must be tall enough to. */
async function scrollTo(page: Page, top: number) {
	await page.evaluate((top) => window.scrollTo(0, top), top);
	expect(await page.evaluate(() => scrollY)).toBe(top);
}

/** Follows a link as a reader would: Playwright's own click scrolls it into view first. */
const follow = (page: Page, link: string) =>
	page.evaluate((link) => document.querySelector<HTMLElement>(link)!.click(), link);

/** Makes a move, and reports where the old page was on screen, frame by frame, as it left. */
async function watch(page: Page, stage: string, move: () => Promise<unknown>) {
	await page.evaluate((stage) => {
		const old = document.querySelector<HTMLElement>(stage)!.parentElement!;
		const seen = { tops: [] as number[], done: false };
		(window as unknown as { seen: typeof seen }).seen = seen;
		const look = () => {
			if (!old.isConnected) return void (seen.done = true);
			if (document.querySelectorAll(stage).length > 1) {
				// Its place without what the transition does to it.
				const box = old.offsetParent!.getBoundingClientRect();
				seen.tops.push(Math.round(box.top + old.offsetTop));
			}
			requestAnimationFrame(look);
		};
		look();
	}, stage);
	await slowly(page);
	await move();
	await page.waitForFunction(
		() => (window as unknown as { seen: { tops: number[] } }).seen.tops.length > 0
	);
	await atSpeed(page);
	const seen = await page.waitForFunction(() => {
		const { seen } = window as unknown as { seen: { tops: number[]; done: boolean } };
		return seen.done && seen.tops.length ? [...new Set(seen.tops)] : null;
	});
	return seen.jsonValue();
}

/** The demo, its field longer than the window and its pages scrolled by the document. */
const DEMO_SCROLLS = `
	.ice, .ice-stage, .demo, .demo-stage { height: auto !important; overflow: visible !important }
	.glowing-ice-stage { overflow: visible !important }
	.field { padding-top: 900px !important }
	.stage { min-height: 2000px !important }`;

/** Where the Nilas tile is on screen: left, top, right and bottom. */
const tileOf = (page: Page) =>
	page.evaluate(() => {
		const { left, top, right, bottom } = document
			.querySelector('[data-gi-grow-tile="nilas"]')!
			.getBoundingClientRect();
		return [left, top, right, bottom];
	});

/** What shows of the form at the small end of its `gi_grow`, on screen, from its own keyframes. */
async function smallEnd(page: Page) {
	const end = await page.waitForFunction((stage) => {
		const form = [...document.querySelectorAll<HTMLElement>(stage)].find((el) =>
			el.querySelector('[data-gi-grow-stage]')
		)?.parentElement;
		const frames = [form, form?.firstElementChild]
			.flatMap((box) => box?.getAnimations() ?? [])
			.map((animation) => (animation.effect as KeyframeEffect).getKeyframes())
			.find((frames) => frames.length > 2);
		if (!form || !frames) return null;
		const frame = [frames[0], frames[frames.length - 1]].find(
			({ transform }) => !/scale\(1\)/.test(String(transform))
		);
		if (!frame || !String(frame.clipPath).startsWith('polygon')) return 'thawed';
		// Where the form stands without its transform, which its transition set against.
		const box = form.offsetParent!.getBoundingClientRect();
		const at = new DOMMatrix(String(frame.transform));
		const points = [...String(frame.clipPath).matchAll(/([-\d.e]+)px ([-\d.e]+)px/g)].map(
			([, x, y]) => at.transformPoint(new DOMPoint(Number(x), Number(y)))
		);
		const xs = points.map(({ x }) => x + box.left + form.offsetLeft);
		const ys = points.map(({ y }) => y + box.top + form.offsetTop);
		return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
	}, DEMO);
	return end.jsonValue();
}

function expectOver(end: number[] | string, tile: number[]) {
	expect(end).toHaveLength(4);
	tile.forEach((side, i) => {
		expect(Math.abs(Number(end[i]) - side), `${end} over ${tile}`).toBeLessThan(1.5);
	});
}

test.describe('On a document that scrolls', () => {
	test('the page left keeps its place, and the next one starts at its top', async ({ page }) => {
		await open(page, '/');
		await letScroll(page, '.landing { min-height: 3000px !important }');
		await scrollTo(page, 700);

		expect(await watch(page, SITE, () => follow(page, 'a[href="/guide"]'))).toEqual([-700]);
		expect(await page.evaluate(() => scrollY)).toBe(0);
	});

	test('so does the page a back button leaves', async ({ page }) => {
		await open(page, '/');
		await letScroll(page, '.landing, .ice { min-height: 3000px !important }');
		await scrollTo(page, 700);
		await watch(page, SITE, () => follow(page, 'a[href="/guide"]'));
		await scrollTo(page, 400);

		expect(await watch(page, SITE, () => page.evaluate(() => history.back()))).toEqual([-400]);
		expect(await page.evaluate(() => scrollY)).toBe(700);
	});

	test('a page still leaving keeps its place when the next one is left too', async ({ page }) => {
		await open(page, '/');
		await letScroll(page, '.landing, .ice { min-height: 3000px !important }');
		await scrollTo(page, 700);
		/**
		 * Waits for this many pages on the stage, scrolled to the top, with the ones being left on
		 * their way, and stops them there. Reports where each starts on screen, the newest first.
		 */
		const stop = async (count: number) => {
			const tops = await page.waitForFunction(
				([site, count]) => {
					const stages = [...document.querySelectorAll<HTMLElement>(site)];
					const going = (stage: HTMLElement) =>
						[stage, stage.parentElement!]
							.flatMap((box) => box.getAnimations())
							.some(({ effect }) => Number(effect!.getTiming().duration) > 0);
					if (stages.length !== count || scrollY || !stages.slice(1).every(going)) return null;
					for (const animation of document.getAnimations()) animation.pause();
					return stages.map(({ parentElement: page }) =>
						Math.round(page!.parentElement!.getBoundingClientRect().top + page!.offsetTop)
					);
				},
				[SITE, count] as const
			);
			return tops.jsonValue();
		};

		await slowly(page);
		await follow(page, 'a[href="/guide"]');
		expect(await stop(2)).toEqual([0, -700]);
		await scrollTo(page, 300);
		await follow(page, '.ice-mark');
		// The first had gone up with the document by then, and stays there.
		expect(await stop(3)).toEqual([0, -300, -1000]);
	});

	for (const { where, scroller, let: letIt } of [
		{
			where: 'where it was clicked',
			scroller: 'html',
			let: (page: Page) => letScroll(page, DEMO_SCROLLS)
		},
		{ where: 'on a stage further out that scrolls', scroller: DOCS, let: letDocsScroll }
	]) {
		test(`a page grows out of the tile ${where}, and shrinks back into it`, async ({ page }) => {
			const scroll = (top: number) =>
				page.evaluate(([el, top]) => (document.querySelector(el)!.scrollTop = top), [
					scroller,
					top
				] as const);
			await open(page, '/demo');
			await letIt(page);
			await page.getByRole('button', { name: 'Slow motion' }).evaluate((el) => el.click());
			await scroll(Math.round((await tileOf(page))[1]) - 200);
			const tile = await tileOf(page);
			expect(tile[1]).toBeLessThan(300);

			await follow(page, 'a[href="/demo/nilas"]');
			expectOver(await smallEnd(page), tile);
			await page.evaluate((stage) => {
				for (const el of document.querySelectorAll(stage)) {
					for (const box of [el, el.parentElement!]) {
						for (const animation of box.getAnimations()) animation.finish();
					}
				}
			}, DEMO);
			await alone(page, DEMO);
			await scroll(60);

			await page.evaluate(() => history.back());
			expectOver(await smallEnd(page), tile);
			expect(await tileOf(page)).toEqual(tile);
		});
	}
});
