import { cubicInOut } from 'svelte/easing';
import { fade, fly, scale } from 'svelte/transition';
import { compose, raw_fade, raw_fly, raw_scale } from '#lib/transitions.js';

/*
 * The examples on the Transitions page. Each asks Svelte's functions and the raw ones for the same thing. Only
 * this page uses Svelte's functions, to show what they do. `code` is what visitors read and `come`
 * and `go` are what plays, so change them together.
 */

/** @typedef {(node: Element) => ReturnType<import('#lib/transitions.js').Transition<object>>} Play */

/**
 * One of the two versions of an example.
 * @typedef {{ code: string, come?: Play, go: Play }} Side
 */

/**
 * Where a card ended, measured on screen. `x` is how far it is from its place, as a share of its
 * width. `through` is the most that the background showed through the cards.
 * @typedef {{ x: number, scale: number, opacity: number, through: number }} Measured
 */

/**
 * @typedef {object} Case
 * @property {string} id
 * @property {string} label
 * @property {string} asked What we ask both versions to do.
 * @property {number} [opacity] The card's own opacity, if it isn't 1.
 * @property {'leaves' | 'leaves early' | 'is replaced'} how
 * @property {{ x?: number, scale?: number }} [mark] Where the card should end. It is drawn as a dashed outline.
 * @property {Side} svelte
 * @property {Side} ours
 * @property {(measured: Measured) => string} got
 */

const SLOW = { duration: 1200, easing: cubicInOut };

/** @param {number} share */
const percent = (share) => `${Math.round(Math.abs(share) * 100)}%`;
/** @param {number} x */
const placeOf = (x) =>
	percent(x) === '0%' ? 'in its place' : `${percent(x)} to the ${x < 0 ? 'left' : 'right'}`;
/** @param {number} n */
const short = (n) => String(Math.round(n * 100) / 100);

/** @type {Case[]} */
export const CASES = [
	{
		id: 'exact',
		label: 'Change the opacity',
		asked: 'The card has opacity 0.35. We ask for 0.8.',
		opacity: 0.35,
		how: 'leaves',
		svelte: {
			code: 'out:scale={{ start: 1, opacity: 0.8 }}',
			go: (node) => scale(node, { ...SLOW, start: 1, opacity: 0.8 })
		},
		ours: {
			code: 'out:raw_fade={{ opacity: 0.8 }}',
			go: (node) => raw_fade(node, { ...SLOW, opacity: 0.8 })
		},
		got: ({ opacity }) => `Ended at opacity ${short(opacity)}`
	},
	{
		id: 'early',
		label: 'Leave while still arriving',
		asked: 'The card is halfway in from the right. We ask it to leave, and to end 30% to the left.',
		how: 'leaves early',
		mark: { x: -0.3 },
		svelte: {
			code: `in:fly={{ x: '100%', opacity: 1 }}\nout:fly={{ x: '-30%', opacity: 1 }}`,
			come: (node) => fly(node, { ...SLOW, x: '100%', opacity: 1 }),
			go: (node) => fly(node, { ...SLOW, x: '-30%', opacity: 1 })
		},
		ours: {
			code: `in:raw_fly={{ x: '100%' }}\nout:raw_fly={{ x: '-30%' }}`,
			come: (node) => raw_fly(node, { ...SLOW, x: '100%' }),
			go: (node) => raw_fly(node, { ...SLOW, x: '-30%' })
		},
		got: ({ x }) => `Ended ${placeOf(x)}`
	},
	{
		id: 'both',
		label: 'Move and shrink',
		asked: 'We ask the card to move 30% to the left and shrink to 0.7 of its size.',
		how: 'leaves',
		mark: { x: -0.3, scale: 0.7 },
		svelte: {
			code: `const a = fly(node, { x: '-30%', opacity: 1 });\nconst b = scale(node, { start: 0.7, opacity: 1 });\ncss: (t, u) => a.css(t, u) + ';' + b.css(t, u)`,
			go: (node) => {
				const a = fly(node, { ...SLOW, x: '-30%', opacity: 1 });
				const b = scale(node, { ...SLOW, start: 0.7, opacity: 1 });
				return { ...SLOW, css: (t, u) => `${a.css?.(t, u)};${b.css?.(t, u)}` };
			}
		},
		ours: {
			code: `const leave = compose(\n  [raw_fly, { x: '-30%' }],\n  [raw_scale, { start: 0.7 }]\n);\nout:leave`,
			go: (node) =>
				compose([raw_fly, { x: '-30%' }], [raw_scale, { start: 0.7 }])(node, SLOW, {
					direction: 'out'
				})
		},
		got: ({ x, scale }) => `Ended ${placeOf(x)}, at ${short(scale)} of its size`
	},
	{
		id: 'over',
		label: 'Fade from one to another',
		asked: 'A new card fades in over the old one. The stripes behind them should stay hidden.',
		how: 'is replaced',
		svelte: {
			code: `in:fade\nout:fade`,
			come: (node) => fade(node, SLOW),
			go: (node) => fade(node, SLOW)
		},
		ours: {
			code: `in:raw_fade\nout:raw_fade={{ opacity: 1 }}`,
			come: (node) => raw_fade(node, SLOW),
			go: (node) => raw_fade(node, { ...SLOW, opacity: 1 })
		},
		got: ({ through }) => `The stripes were ${percent(through)} visible`
	}
];
