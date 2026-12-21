import { fade, fly } from 'svelte/transition';
import { describe, expect, it } from 'vitest';
import { defineRules, matchRule, passageOf } from './index.js';

/*
 * Most of what defineRules does is in its types, so most of this is for `bun run check`: each
 * `@ts-expect-error` is a mistake it has to find, and the check fails if it stops finding it.
 * The route ids are this site's own.
 */

/** @typedef {import('./index.js').Rule} Rule */
/** @typedef {import('svelte').ComponentProps<typeof import('./PageTransitions.svelte').default>} Props */

describe('defineRules', () => {
	it('returns the list as it is', () => {
		const rules = /** @type {const} */ ([{ direction: 'back' }, {}]);
		expect(defineRules(rules)).toBe(rules);
	});

	it('keeps the fields a rule carries of its own, with their types', () => {
		const rules = defineRules([{ name: 'Back', direction: 'back' }, { name: 'Any' }]);
		/** @type {'Back' | 'Any' | undefined} */
		const name = matchRule(rules, passageOf({ type: 'link', from: null, to: null }))?.name;
		expect(name).toBe('Any');

		const [rule] = defineRules([{ name: 'Link', when: ({ type }) => type === 'link' }]);
		// @ts-expect-error its name is 'Link', not just anything
		expect(rule.name === 'Other').toBe(false);
	});

	it('takes lists made elsewhere, and is taken where rules are', () => {
		/** @type {Rule[]} */
		const before = [{ direction: 'back' }];
		const some = defineRules([{ toRouteId: '/(docs)/rules', transition: { function: fade } }]);
		/** @type {Props['rules']} */
		const rules = defineRules([...before, ...some, { transition: { function: fade } }]);
		expect(rules).toHaveLength(3);
	});
});

describe('the types of defineRules', () => {
	it("know the app's route ids", () => {
		defineRules([
			{ toRouteId: '/(docs)/rules' },
			{ fromRouteId: ['/(docs)/guide', '/(docs)/scope'] }
		]);
		// @ts-expect-error misspelled
		defineRules([{ toRouteId: '/(docs)/rulse' }]);
		// @ts-expect-error misspelled, in a list
		defineRules([{ fromRouteId: ['/(docs)/guide', '/(docs)/scoop'] }]);
	});

	it("know a transition's params", () => {
		const needs = (/** @type {Element} */ _, /** @type {{ to: string }} */ { to }) => ({
			css: () => to
		});
		defineRules([
			{ intro: { function: fly, params: { y: 24, duration: 300 } }, outro: { function: fade } },
			{ transition: { function: needs, params: { to: 'x' } } },
			{ transition: { function: () => ({ duration: 0 }) } }
		]);
		// @ts-expect-error misspelled, beside one that isn't
		defineRules([{ intro: { function: fly, params: { y: 24, dration: 300 } } }]);
		// @ts-expect-error another transition's
		defineRules([{ outro: { function: fade, params: { y: 24 } } }]);
		// @ts-expect-error not a number
		defineRules([{ transition: { function: fly, params: { duration: '300' } } }]);
		// @ts-expect-error left out, though it needs one
		defineRules([{ transition: { function: needs } }]);
	});

	it('take a transition that needs both pages for both, not for one', () => {
		const both = Object.assign(
			(/** @type {Element} */ _, /** @type {{ duration?: number }} */ params = {}) => params,
			{ bothPages: /** @type {const} */ (true) }
		);
		defineRules([{ transition: { function: both, params: { duration: 300 } } }]);
		// @ts-expect-error only the page that arrives
		defineRules([{ intro: { function: both, params: { duration: 300 } } }]);
		// @ts-expect-error only the page that leaves
		defineRules([{ intro: { function: fly }, outro: { function: both } }]);
	});

	it('give `when` the ends its rule names, and only those', () => {
		defineRules([
			{ direction: 'back' },
			{
				fromRouteId: '/(docs)/guide',
				toRouteId: '/(docs)/demo/[stage]',
				when: ({ from, to }) => to.params.stage === 'floe' && from.route.id === '/(docs)/guide'
			},
			// @ts-expect-error that route has no such param
			{ toRouteId: '/(docs)/demo/[stage]', when: ({ to }) => to.params.step === '1' },
			// @ts-expect-error a rule that doesn't name where it leaves may have nowhere
			{ toRouteId: '/(docs)/guide', when: ({ from }) => from.url.pathname === '/' }
		]);
	});
});

describe('the types of PageTransitions', () => {
	it("take a layout's route id as scope", () => {
		/** @type {Props['scope'][]} */
		const scopes = ['/', '/(docs)/demo'];
		// @ts-expect-error a page's, with no layout of its own
		scopes.push('/(docs)/rules');
	});

	it("take rules for any app's routes as AnyRule, but not for this one", () => {
		/** @type {import('./index.js').AnyRule} */
		const other = { toRouteId: '/photos' };
		/** @type {Props['rules']} */
		// @ts-expect-error not a route here
		const rules = [other];
		expect(rules).toHaveLength(1);
	});
});
