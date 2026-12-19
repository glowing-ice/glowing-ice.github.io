import { expect, test, type Page } from '@playwright/test';
import { build } from 'vite';

/*
 * `grow`, on two pages of its own: a field with a tile, and a form with a plate, each scrolling
 * on its stage. It is called as Svelte calls it, and what it returns is put on the page by
 * hand, so every end of it can be measured standing still.
 */

type Transition = { css: (t: number, u: number) => string; tick?: (t: number, u: number) => void };
type Grow = (
	node: HTMLElement,
	params: { cut?: number; reveal?: boolean },
	options: { direction: 'in' | 'out' }
) => () => Transition;

declare const ice: { grow: Grow };

let library: string;

test.beforeAll(async () => {
	const built = await build({
		configFile: false,
		logLevel: 'error',
		build: {
			write: false,
			lib: { entry: 'src/lib/transitions.js', name: 'ice', formats: ['iife'] }
		}
	});
	const [bundle] = [built].flat();
	if (!('output' in bundle)) throw new Error('Vite built nothing');
	library = bundle.output[0].code;
});

interface Scene {
	/** Where the tile and the plate stand on their pages, and what they hold. */
	tile?: string;
	plate?: string;
	picture?: string;
	/** Both pages on the document, with no stages that scroll. */
	flat?: boolean;
}

const TILE = 'left: 100px; top: 200px; width: 160px; height: 90px';
const PLATE = 'left: 0; top: 0; width: 100%; height: 400px';

/** Sets both pages on the screen. */
async function set(page: Page, { tile = TILE, plate = PLATE, picture = '', flat }: Scene = {}) {
	await page.setViewportSize({ width: 800, height: 600 });
	await page.setContent(`<!doctype html>
		<style>
			html { font-size: 16px }
			body { margin: 0 }
			.page { position: absolute; inset: 0; ${flat ? '' : 'overflow: auto'} }
			.long { height: 3000px }
			[data-gi-grow-tile], [data-gi-grow-stage] { position: absolute; overflow: hidden }
			img, svg { display: block; width: 100%; height: 100% }
			img { object-fit: cover }
		</style>
		<div class="page" id="field"><div class="long"></div>
			<div data-gi-grow-tile="floe" style="${tile}">${picture}</div></div>
		<div class="page" id="form"><div class="long"></div>
			<div data-gi-grow-stage="floe" style="${plate}">${picture}</div></div>`);
	await page.addScriptTag({ content: library });
	await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
}

/**
 * Plays the form's `grow`, and stands it at its small end. Reports whether it grew (or thawed),
 * and the corners of what shows of the page then, on screen, beside the tile's.
 */
function small(
	page: Page,
	direction: 'in' | 'out',
	params: { cut?: number; reveal?: boolean } = {}
) {
	return page.evaluate(
		([direction, params]) => {
			const form = document.querySelector<HTMLElement>('#form')!;
			const tile = document.querySelector('[data-gi-grow-tile]')!;
			const { css, tick } = ice.grow(form, params, { direction })();
			const drawn = css(0, 1);
			const box = form.getBoundingClientRect();
			form.style.cssText += `; ${drawn}`;
			tick?.(direction === 'in' ? 0 : 0.0001, 1);

			const at = new DOMMatrix(getComputedStyle(form).transform);
			const corners = [...drawn.matchAll(/([-\d.e]+)px ([-\d.e]+)px[,)]/g)].map(([, x, y]) => {
				const point = at.transformPoint(new DOMPoint(Number(x), Number(y)));
				return [point.x + box.left, point.y + box.top];
			});
			const { left, top, right, bottom } = tile.getBoundingClientRect();
			const plate = document.querySelector('[data-gi-grow-stage]')!.getBoundingClientRect();
			return {
				grew: getComputedStyle(form).clipPath.startsWith('polygon'),
				thawed: drawn.includes('blur'),
				corners: drawn.includes('polygon') ? corners.slice(-5) : [],
				tile: { left, top, right, bottom },
				// How many times the tile the plate is, each way.
				covers: [plate.width / (right - left), plate.height / (bottom - top)],
				scrolled: ['#field', '#form', 'html'].map((s) => document.querySelector(s)!.scrollTop)
			};
		},
		[direction, params] as const
	);
}

/** The corners a page cut to the tile should have, clockwise from the top left. */
const cornersOf = (
	{ left, top, right, bottom }: { left: number; top: number; right: number; bottom: number },
	cut = 0
) => [
	[left, top],
	[right - cut, top],
	[right, top + cut],
	[right, bottom],
	[left, bottom]
];

function expectCorners(actual: number[][], expected: number[][]) {
	expect(actual).toHaveLength(expected.length);
	actual.forEach(([x, y], i) => {
		expect(Math.abs(x - expected[i][0]), `corner ${i}, across`).toBeLessThan(0.5);
		expect(Math.abs(y - expected[i][1]), `corner ${i}, down`).toBeLessThan(0.5);
	});
}

test.describe('grow', () => {
	for (const direction of ['in', 'out'] as const) {
		test(`lies exactly over the tile at its small end, going ${direction}`, async ({ page }) => {
			await set(page);
			const { grew, corners, tile, covers } = await small(page, direction);
			expect(grew).toBe(true);
			expectCorners(corners, cornersOf(tile));
			// The plate covers the tile and no more: all of it shows, one way at least.
			expect(Math.min(...covers)).toBeCloseTo(1, 2);
		});
	}

	test('fills its stage at its large end', async ({ page }) => {
		await set(page);
		const css = await page.evaluate(() =>
			ice.grow(document.querySelector<HTMLElement>('#form')!, {}, { direction: 'in' })().css(1, 0)
		);
		expect(css).toContain('transform: translate(0px, 0px) scale(1)');
		const { width, height } = (await page.locator('#form').boundingBox())!;
		expect(css).toContain(
			`polygon(0px 0px, ${width}px 0px, ${width}px 0px, ${width}px ${height}px, 0px ${height}px)`
		);
	});

	test("cuts the tile's corner, in rem", async ({ page }) => {
		await set(page);
		const { corners, tile } = await small(page, 'in', { cut: 0.875 });
		expectCorners(corners, cornersOf(tile, 14));
	});

	test('shrinks what is in sight of a plate that runs on below its stage', async ({ page }) => {
		await set(page, { plate: 'left: 0; top: 0; width: 300px; height: 2500px' });
		const { grew, corners, tile } = await small(page, 'in');
		expect(grew).toBe(true);
		expectCorners(corners, cornersOf(tile));
	});

	const SVG =
		'<svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice"><circle cx="150" cy="100" r="80"/></svg>';
	const IMG = `<img alt="" src="data:image/svg+xml,${encodeURIComponent(
		'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><circle cx="150" cy="100" r="80"/></svg>'
	)}">`;

	for (const [kind, picture] of [
		['an svg', SVG],
		['an img', IMG]
	]) {
		test(`draws ${kind} as the tile does at its small end, and gives it back`, async ({ page }) => {
			// A tall plate and a wide tile frame the same picture differently.
			await set(page, { plate: 'left: 0; top: 0; width: 300px; height: 500px', picture });
			await small(page, 'in');
			const drawn = await page.evaluate(() =>
				['[data-gi-grow-tile]', '[data-gi-grow-stage]'].map((end) => {
					const r = document.querySelector(`${end} :is(svg, img)`)!.getBoundingClientRect();
					const scale = Math.max(r.width / 300, r.height / 200);
					return { x: r.x + r.width / 2, y: r.y + r.height / 2, scale };
				})
			);
			expect(Math.abs(drawn[0].x - drawn[1].x)).toBeLessThan(0.5);
			expect(Math.abs(drawn[0].y - drawn[1].y)).toBeLessThan(0.5);
			expect(drawn[1].scale).toBeCloseTo(drawn[0].scale, 2);
		});
	}

	test('keeps the picture steady when the form leaves before it has grown', async ({ page }) => {
		await set(page, { plate: 'left: 0; top: 0; width: 300px; height: 500px', picture: SVG });
		const { before, after, end, tile } = await page.evaluate(() => {
			const form = document.querySelector<HTMLElement>('#form')!;
			const drawn = (end: string) => {
				const r = document.querySelector(`${end} svg`)!.getBoundingClientRect();
				return [
					r.x + r.width / 2,
					r.y + r.height / 2,
					100 * Math.max(r.width / 300, r.height / 200)
				];
			};
			const coming = ice.grow(form, {}, { direction: 'in' })();
			coming.tick!(0.5, 0.5);
			const before = drawn('[data-gi-grow-stage]');
			const going = ice.grow(form, {}, { direction: 'out' })();
			going.tick!(1, 0);
			const after = drawn('[data-gi-grow-stage]');
			// The way in ends first, and then the way out.
			coming.tick!(1, 0);
			form.style.cssText += `; ${going.css(0, 1)}`;
			going.tick!(0.0001, 1);
			return {
				before,
				after,
				end: drawn('[data-gi-grow-stage]'),
				tile: drawn('[data-gi-grow-tile]')
			};
		});
		before.forEach((at, i) =>
			expect(Math.abs(after[i] - at), `${after}, was ${before}`).toBeLessThan(0.5)
		);
		tile.forEach((at, i) => expect(Math.abs(end[i] - at), `${end} over ${tile}`).toBeLessThan(0.5));
	});

	test('holds the tile still till the page has landed, then gives its style back', async ({
		page
	}) => {
		await set(page, { tile: `${TILE}; transition: scale 1s; scale: 1.5`, picture: SVG });
		const held = await page.evaluate(() => {
			const tile = document.querySelector<HTMLElement>('[data-gi-grow-tile]')!;
			const picture = document.querySelector<SVGElement>('[data-gi-grow-stage] svg')!;
			const style = () => [tile.style.transition, tile.style.scale, picture.style.transform];
			const form = document.querySelector<HTMLElement>('#form')!;
			const before = style();
			const { tick } = ice.grow(form, {}, { direction: 'in' })();
			tick!(0, 1);
			const during = style();
			tick!(1, 0);
			return { before, during, after: style() };
		});
		expect(held.during[0]).toContain('none');
		expect(held.during[2]).not.toBe('');
		expect(held.after).toEqual(held.before);
	});

	test('thaws without a tile of its name', async ({ page }) => {
		await set(page);
		await page.evaluate(() => document.querySelector('[data-gi-grow-tile]')!.remove());
		const css = await page.evaluate(() =>
			ice.grow(document.querySelector<HTMLElement>('#form')!, {}, { direction: 'in' })().css(0, 1)
		);
		expect(css).toContain('blur');
	});

	test('grows while half of the plate is in sight, and thaws under that', async ({ page }) => {
		await set(page, { plate: 'left: 0; top: 360px; width: 100%; height: 400px' });
		expect(await small(page, 'in')).toMatchObject({ grew: true, thawed: false });
		await set(page, { plate: 'left: 0; top: 440px; width: 100%; height: 400px' });
		expect(await small(page, 'in')).toMatchObject({ grew: false, thawed: true });
	});

	const AWAY = 'left: 100px; top: 2000px; width: 160px; height: 90px';

	test('thaws, and scrolls nothing, when the tile is out of sight', async ({ page }) => {
		await set(page, { tile: AWAY });
		expect(await small(page, 'out')).toMatchObject({ thawed: true, scrolled: [0, 0, 0] });
	});

	test('with reveal, scrolls the field to the tile, going out', async ({ page }) => {
		await set(page, { tile: AWAY });
		const { grew, corners, tile, scrolled } = await small(page, 'out', { reveal: true });
		expect(grew).toBe(true);
		// The least way: the tile stands at the bottom of the screen, whole.
		expect(scrolled[0]).toBeGreaterThan(0);
		expect(tile.bottom).toBeLessThanOrEqual(600);
		expect(tile.bottom).toBeGreaterThan(570);
		expectCorners(corners, cornersOf(tile));
	});

	test('with reveal, scrolls the form to its plate, coming in', async ({ page }) => {
		await set(page, { plate: 'left: 0; top: 1500px; width: 100%; height: 400px' });
		const { grew, scrolled } = await small(page, 'in', { reveal: true });
		expect(grew).toBe(true);
		expect(scrolled[0]).toBe(0);
		expect(scrolled[1]).toBeGreaterThan(0);
	});

	test('with reveal, never scrolls the page going out', async ({ page }) => {
		await set(page, { tile: AWAY });
		const coming = await small(page, 'in', { reveal: true });
		expect(coming).toMatchObject({ thawed: true, scrolled: [0, 0, 0] });
	});

	test('with reveal, leaves the document alone when it scrolls both pages', async ({ page }) => {
		await set(page, { tile: AWAY, flat: true });
		const going = await small(page, 'out', { reveal: true });
		expect(going).toMatchObject({ thawed: true, scrolled: [0, 0, 0] });
	});
});
