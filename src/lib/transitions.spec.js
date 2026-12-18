import { describe, expect, it } from 'vitest';
import { sink, thaw } from './transitions.js';

/*
 * The transitions that only draw. `grow` measures pages, so it is tested in the browsers
 * (e2e/grow.spec.ts).
 */

/** Neither looks at its page. */
const page = /** @type {any} */ (null);

describe('thaw', () => {
	it('comes from a blur and a drift to sharp and in place', () => {
		const { css } = thaw(page);
		expect(css(0, 1)).toBe('opacity: 0; transform: translateY(0.75rem); filter: blur(6px)');
		expect(css(1, 0)).toBe('opacity: 1; transform: translateY(0rem); filter: blur(0px)');
	});

	it('takes its drift, its blur and its timing', () => {
		const easing = (/** @type {number} */ t) => t;
		const { css, ...timing } = thaw(page, { delay: 10, duration: 20, easing, y: -2, amount: 3 });
		expect(css(0, 1)).toBe('opacity: 0; transform: translateY(-2rem); filter: blur(3px)');
		expect(timing).toEqual({ delay: 10, duration: 20, easing });
	});
});

describe('sink', () => {
	it('sinks back and dims, going out', () => {
		const { css } = sink(page, {}, { direction: 'out' });
		expect(css(1, 0)).toBe('transform: scale(1); filter: brightness(1)');
		expect(css(0, 1)).toBe('transform: scale(0.95); filter: brightness(0.5)');
	});

	it('only brightens, in place, coming in', () => {
		const { css } = sink(page, {}, { direction: 'in' });
		expect(css(0, 1)).toBe('transform: scale(1); filter: brightness(0.5)');
	});

	it('takes its depth and its dimming', () => {
		const { css } = sink(page, { depth: 0.25, dim: 0.75 });
		expect(css(0, 1)).toBe('transform: scale(0.75); filter: brightness(0.25)');
	});
});
