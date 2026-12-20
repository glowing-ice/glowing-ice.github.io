import { expect, test, type Page } from '@playwright/test';
import { open, slowly } from './app';

/*
 * A page that is told to leave while it still arrives. It should leave from where it is seen, and
 * end where its rule says. What is measured is what a reader sees: the boxes a page stands in,
 * all together, with the animations stopped where they are looked at.
 */

interface Seen {
	opacity: number;
	/** How far off its place the page is, in pixels, and its size, 1 at rest. */
	x: number;
	y: number;
	scale: number;
	blur: number;
}

interface Passing {
	heading: Element;
	arriving: Animation;
	leaving: Animation;
	seen(): Seen;
	/** The transition that plays on the page now, other than the one it arrives by. */
	playing(): Animation | undefined;
	stop(animation: Animation, share: number): void;
}

declare const passing: Passing;

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => {
		/** The boxes a page stands in, the innermost first. */
		const boxes = () => {
			const found = [];
			let box = passing.heading.parentElement!;
			for (; !box.matches('.glowing-ice'); box = box.parentElement!) found.push(box);
			return found;
		};
		Object.assign(window, {
			passing: {
				seen() {
					let opacity = 1;
					let blur = 0;
					for (const box of boxes()) {
						const style = getComputedStyle(box);
						opacity *= Number(style.opacity);
						blur += Number(/blur\(([\d.]+)px\)/.exec(style.filter)?.[1] ?? 0);
					}
					// At rest, the page fills the box all pages share.
					const at = boxes()[0].getBoundingClientRect();
					const rest = passing.heading.closest('.glowing-ice')!.getBoundingClientRect();
					const [x, y] = [at.left - rest.left, at.top - rest.top];
					return { opacity, x, y, scale: at.width / rest.width, blur };
				},
				playing() {
					return boxes()
						.flatMap((box) => box.getAnimations())
						.find(
							(animation) =>
								animation !== passing.arriving &&
								// Svelte holds a page still with a keyframe or two till its transition starts.
								(animation.effect as KeyframeEffect).getKeyframes().length > 2
						);
				},
				stop(animation: Animation, share: number) {
					animation.pause();
					animation.currentTime = Number(animation.effect!.getTiming().duration) * share;
				}
			} satisfies Partial<Passing>
		});
	});
});

/** Makes a move, stops the page with this heading partway in, and reports how it is seen there. */
async function partwayIn(page: Page, heading: string, move: () => unknown) {
	await move();
	await page.waitForFunction((heading) => {
		const found = [...document.querySelectorAll('.glowing-ice h1')].find(
			(h1) => h1.textContent === heading
		);
		if (!found) return false;
		passing.heading = found;
		const arriving = passing.playing();
		if (!arriving) return false;
		passing.arriving = arriving;
		// The transitions ease out, so by a tenth of the time the page is halfway.
		passing.stop(arriving, 0.1);
		return true;
	}, heading);
	return page.evaluate(() => passing.seen());
}

/** Makes a move that page leaves by, and reports how it is seen as it starts to. */
async function startsToLeave(page: Page, move: () => unknown) {
	await move();
	await page.waitForFunction(() => {
		const leaving = passing.playing();
		if (!leaving) return false;
		passing.leaving = leaving;
		passing.stop(leaving, 0);
		return true;
	});
	return page.evaluate(() => passing.seen());
}

/** Lets that page finish arriving, which it does first, and reports how it is seen as it goes. */
async function hasLeft(page: Page) {
	return page.evaluate(async () => {
		passing.arriving.finish();
		await new Promise((drawn) => requestAnimationFrame(() => requestAnimationFrame(drawn)));
		// Just short of the end, where Svelte would take the page away.
		passing.stop(passing.leaving, 0.9999);
		return passing.seen();
	});
}

function expectSame(now: Seen, before: Seen) {
	for (const key of Object.keys(before) as (keyof Seen)[]) {
		expect(
			Math.abs(now[key] - before[key]),
			`${key}: ${now[key]}, was ${before[key]}`
		).toBeLessThan(key === 'x' || key === 'y' || key === 'blur' ? 0.5 : 0.01);
	}
}

const section = (page: Page, name: string) =>
	page.locator('a.ice-section', { hasText: name }).evaluate((a: HTMLAnchorElement) => a.click());

test.describe('A page told to leave while it arrives', () => {
	test('slides on from where it is to where its rule says', async ({ page }) => {
		await open(page, '/demo/nilas');
		await page.getByRole('button', { name: 'Slow motion' }).click();
		const width = await page.evaluate(
			() => document.querySelector<HTMLElement>('.demo-stage')!.offsetWidth
		);

		const before = await partwayIn(page, 'Pancake', () => page.click('a[rel=next]'));
		expect(before.x).toBeGreaterThan(width / 4);
		const start = await startsToLeave(page, () =>
			page.evaluate(() =>
				passing.heading.closest('article')!.querySelector<HTMLElement>('a[rel=next]')!.click()
			)
		);
		expectSame(start, before);

		const end = await hasLeft(page);
		expect(end.x / width).toBeCloseTo(-0.3, 2);
		expect(end.opacity).toBeCloseTo(0.5, 2);
	});

	test('freezes again from as far as it had thawed', async ({ page }) => {
		await open(page, '/guide');
		await slowly(page);
		const before = await partwayIn(page, 'Rules', () => section(page, 'Rules'));
		expect(before.opacity).toBeGreaterThan(0.2);
		expect(before.opacity).toBeLessThan(0.8);
		expectSame(await startsToLeave(page, () => section(page, 'Scope')), before);
		expect((await hasLeft(page)).opacity).toBeCloseTo(0, 2);
	});

	test('shrinks back into its tile before it has grown out of it', async ({ page }) => {
		await open(page, '/demo');
		await page.getByRole('button', { name: 'Slow motion' }).click();
		const before = await partwayIn(page, 'Nilas', () =>
			page.locator('a.tile', { hasText: 'Nilas' }).click()
		);
		expect(before.scale).toBeLessThan(0.98);
		expectSame(await startsToLeave(page, () => page.evaluate(() => history.back())), before);

		await hasLeft(page);
		const { shows, plate, tile } = await page.evaluate(() => {
			const sides = ({ left, top, right, bottom }: DOMRect) => [left, top, right, bottom];
			const box = (passing.leaving.effect as KeyframeEffect).target as HTMLElement;
			const style = getComputedStyle(box);
			const place = box.offsetParent!.getBoundingClientRect();
			const at = new DOMMatrix(style.transform);
			const points = [...style.clipPath.matchAll(/([-\d.e]+)px ([-\d.e]+)px/g)].map(([, x, y]) =>
				at.transformPoint(new DOMPoint(Number(x), Number(y)))
			);
			const xs = points.map(({ x }) => x + place.left);
			const ys = points.map(({ y }) => y + place.top);
			const [left, top] = [Math.min(...xs), Math.min(...ys)];
			// What the stage shows of the plate: a tall one runs on below it.
			const stage = box.getBoundingClientRect();
			const whole = box.querySelector('[data-gi-grow-stage]')!.getBoundingClientRect();
			return {
				shows: [left, top, Math.max(...xs), Math.max(...ys)],
				plate: [
					Math.max(whole.left, stage.left),
					Math.max(whole.top, stage.top),
					Math.min(whole.right, stage.right),
					Math.min(whole.bottom, stage.bottom)
				],
				tile: sides(document.querySelector('[data-gi-grow-tile="nilas"]')!.getBoundingClientRect())
			};
		});
		tile.forEach((side, i) => {
			expect(Math.abs(shows[i] - side), `${shows} over ${tile}`).toBeLessThan(1.5);
		});
		// And it is the plate that is cut to the tile: about its middle, and no larger than it needs.
		const middle = ([left, top, right, bottom]: number[]) => [
			(left + right) / 2,
			(top + bottom) / 2
		];
		middle(tile).forEach((at, i) => {
			expect(Math.abs(middle(plate)[i] - at), `${plate} about ${tile}`).toBeLessThan(1.5);
		});
		const size = ([left, top, right, bottom]: number[]) => [right - left, bottom - top];
		const covers = size(plate).map((side, i) => side / size(tile)[i]);
		expect(Math.min(...covers)).toBeCloseTo(1, 1);
	});
});
