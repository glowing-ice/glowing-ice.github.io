import { expect, test, type Page } from '@playwright/test';
import { transitions } from './app';

/*
 * The `raw_` transitions, on an element with styles of its own. They are called as Svelte calls
 * them, and what they draw at each end is put on the element by hand.
 */

type Parts = {
	raw_fly?: { x?: number | string; y?: number | string };
	raw_scale?: { start?: number };
	raw_fade?: { opacity?: number };
	raw_blur?: { amount?: number };
};
type Css = { css: (t: number, u: number) => string };

declare const ice: Record<keyof Parts, (node: Element, params?: object) => Css> & {
	compose: (
		...parts: unknown[]
	) => (node: Element, params: object, options: { direction: 'in' | 'out' }) => Css;
};

let library: string;

test.beforeAll(async () => {
	library = await transitions();
});

async function set(page: Page, style: string) {
	await page.setContent(`<!doctype html><style>body { margin: 0 }</style>
		<div id="el" style="position: absolute; left: 100px; top: 100px; width: 200px; height: 100px; ${style}"></div>`);
	await page.addScriptTag({ content: library });
}

/**
 * How the element looks before the parts play together on the way out, as they start, and as they end.
 * @param halfway Another transition, which is halfway when they start.
 */
const ends = (page: Page, parts: Parts, halfway?: Keyframe[]) =>
	page.evaluate(
		([parts, halfway]) => {
			const el = document.querySelector<HTMLElement>('#el')!;
			const look = () => {
				const { opacity, filter, transform } = getComputedStyle(el);
				const { left, right, top, bottom } = el.getBoundingClientRect();
				return {
					opacity: Number(opacity),
					filter,
					transform,
					// How far its middle is from its normal place, and how wide it is.
					x: (left + right) / 2 - 200,
					y: (top + bottom) / 2 - 150,
					width: right - left
				};
			};
			const other = halfway && el.animate(halfway, { duration: 1000, fill: 'both' });
			other?.pause();
			if (other) other.currentTime = 500;
			const before = look();
			const named = Object.entries(parts).map(([name, params]) => [
				ice[name as keyof Parts],
				params
			]);
			const { css } = ice.compose(...named)(el, {}, { direction: 'out' });
			other?.cancel();
			const style = el.style.cssText;
			el.style.cssText = `${style}; ${css(1, 0)}`;
			const start = look();
			el.style.cssText = `${style}; ${css(0, 1)}`;
			return { before, start, end: look() };
		},
		[parts, halfway] as const
	);

test.describe('The raw transitions, composed', () => {
	test('end at exactly the values given, whatever the element has of its own', async ({ page }) => {
		await set(page, 'opacity: 0.35; transform: rotate(180deg); filter: contrast(0.5)');
		const { before, start, end } = await ends(page, {
			raw_fly: { x: 40, y: '50%' },
			raw_scale: { start: 0.5 },
			raw_fade: { opacity: 0.8 },
			raw_blur: { amount: 4 }
		});
		expect(start).toMatchObject({ opacity: 0.35, x: 0, y: 0, width: 200 });
		expect(end.opacity).toBeCloseTo(0.8, 3);
		expect(end.x).toBeCloseTo(40, 1);
		expect(end.y).toBeCloseTo(50, 1);
		expect(end.width).toBeCloseTo(100, 1);
		expect(end.filter).toBe('contrast(0.5) blur(4px)');
		expect(end.transform).toBe(before.transform);
	});

	test('can show an element that is invisible at rest', async ({ page }) => {
		await set(page, 'opacity: 0');
		const { start, end } = await ends(page, { raw_fade: { opacity: 1 } });
		expect([start.opacity, end.opacity]).toEqual([0, 1]);
	});

	test('start from what is on screen, halfway through another transition', async ({ page }) => {
		await set(page, '');
		const { before, start, end } = await ends(
			page,
			{
				raw_fly: { x: '-30%' },
				raw_scale: { start: 0.9 },
				raw_fade: { opacity: 0.5 },
				raw_blur: { amount: 2 }
			},
			[
				{ translate: '100% 20px', scale: 0.5, opacity: 0, filter: 'blur(6px)' },
				{ translate: '0px 0px', scale: 1, opacity: 1, filter: 'blur(0px)' }
			]
		);
		expect(before).toMatchObject({ opacity: 0.5, y: 10, width: 150, filter: 'blur(3px)' });
		for (const key of ['opacity', 'x', 'y', 'width'] as const) {
			expect(start[key], key).toBeCloseTo(before[key], 1);
		}
		expect(start.filter).toBe('blur(3px)');
		expect(end.opacity).toBeCloseTo(0.5, 3);
		expect(end.x).toBeCloseTo(-60, 1);
		// No y was given, so it stays.
		expect(end.y).toBeCloseTo(10, 1);
		expect(end.width).toBeCloseTo(180, 1);
		expect(end.filter).toBe('blur(2px)');
	});

	test('set one property each, so that none replaces another', async ({ page }) => {
		await set(page, '');
		const set_by = await page.evaluate(() => {
			const el = document.querySelector('#el')!;
			return (['raw_fly', 'raw_scale', 'raw_fade', 'raw_blur'] as const).map((name) =>
				ice[name](el)
					.css(0.5, 0.5)
					.split(';')
					.map((declaration) => declaration.split(':')[0].trim())
			);
		});
		expect(set_by).toEqual([['translate'], ['scale'], ['opacity'], ['filter']]);
	});
});
