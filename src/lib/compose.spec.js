import { describe, expect, it } from 'vitest';
import { compose, raw_fade, raw_fly } from './transitions.js';

/*
 * `compose`, with parts that need no page. How the `raw_` functions draw is in e2e/raw.spec.ts.
 */

const node = /** @type {any} */ (null);

/**
 * A transition that writes how far it is from rest, as a property with this name.
 * @param {string} name
 */
const part =
	(name) =>
	(
		/** @type {any} */ _node,
		/** @type {{ delay?: number, duration?: number, easing?: (t: number) => number, far?: number }} */ {
			delay = 0,
			duration = 100,
			easing,
			far = 1
		} = {}
	) => ({
		delay,
		duration,
		easing,
		css: (/** @type {number} */ _t, /** @type {number} */ u) => `${name}: ${u * far}`
	});
const [a, b] = [part('a'), part('b')];

/** @param {ReturnType<ReturnType<typeof compose>>} played @param {number} t */
function at(played, t) {
	if (typeof played === 'function') throw new Error('It should not wait');
	return played.css?.(t, 1 - t);
}

describe('compose', () => {
	it('plays its parts together, each with its own params', () => {
		const out = compose([a, { far: 2 }], b)(node, {}, { direction: 'out' });
		expect(at(out, 1)).toBe('a: 0; b: 0');
		expect(at(out, 0.5)).toBe('a: 1; b: 0.5');
		expect(at(out, 0)).toBe('a: 2; b: 1');
	});

	it('gives every part the params of the whole, unless it has its own', () => {
		const out = compose([a, { duration: 50 }], b)(node, { duration: 200 }, { direction: 'out' });
		expect(out).toMatchObject({ duration: 200 });
		// After 50 of 200 ms, the first has ended and waits for the other.
		expect(at(out, 0.75)).toBe('a: 1; b: 0.25');
	});

	it('holds a part where it starts until its delay is over, either way', () => {
		const late = compose([a, { delay: 100 }], [b, { duration: 200 }]);
		const coming = late(node, {}, { direction: 'in' });
		expect([0, 0.5, 0.75, 1].map((t) => at(coming, t))).toEqual([
			'a: 1; b: 1',
			'a: 1; b: 0.5',
			'a: 0.5; b: 0.25',
			'a: 0; b: 0'
		]);
		const going = late(node, {}, { direction: 'out' });
		expect([1, 0.5, 0.25, 0].map((t) => at(going, t))).toEqual([
			'a: 0; b: 0',
			'a: 0; b: 0.5',
			'a: 0.5; b: 0.75',
			'a: 1; b: 1'
		]);
	});

	it('eases each part by itself', () => {
		const eased = compose([a, { easing: (t) => t * t }], b);
		expect(at(eased(node, {}, { direction: 'in' }), 0.5)).toBe('a: 0.75; b: 0.5');
		expect(at(eased(node, {}, { direction: 'out' }), 0.5)).toBe('a: 0.25; b: 0.5');
	});

	it('leaves no empty declaration, where Svelte would stop reading', () => {
		const untidy = () => ({ duration: 100, css: () => 'c: 1;\n\t' });
		const silent = () => ({ duration: 100, tick: () => {} });
		expect(at(compose(untidy, silent, b)(node), 0)).toBe('c: 1; b: 1');
	});

	it('calls each tick with the progress of its own part', () => {
		/** @type {number[][]} */
		const seen = [];
		const ticking = (/** @type {any} */ _node, { duration = 100 } = {}) => ({
			duration,
			tick: (/** @type {number} */ t, /** @type {number} */ u) => void seen.push([t, u])
		});
		const played = compose([ticking, { duration: 50 }], ticking)(node);
		if (typeof played === 'function') throw new Error('It should not wait');
		played.tick?.(0.25, 0.75);
		expect(seen).toEqual([
			[0.5, 0.5],
			[0.25, 0.75]
		]);
		expect(played.css).toBeUndefined();
	});

	it('waits for a part that measures later, as grow does', () => {
		const later =
			() =>
			(/** @type {{ direction: string }} */ { direction }) => ({
				duration: 100,
				css: () => `way: ${direction}`
			});
		const played = compose(later, b)(node, {}, { direction: 'out' });
		if (typeof played !== 'function') throw new Error('It should wait');
		expect(at(played({ direction: 'out' }), 0)).toBe('way: out; b: 1');
	});

	it('checks the params of each part', () => {
		compose([raw_fly, { x: '-30%', duration: 200 }], raw_fade, [raw_fade, { opacity: 0.5 }]);
		// @ts-expect-error raw_fly has no z.
		compose([raw_fly, { z: 1 }]);
		// @ts-expect-error An opacity is a number.
		compose(raw_fly, [raw_fade, { opacity: 'half' }]);
	});
});
