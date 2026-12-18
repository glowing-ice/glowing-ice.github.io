import { describe, expect, it } from 'vitest';
import { checkRule, matchRule, passageOf, within } from './rules.js';

/**
 * A place in an app that isn't this one, so its routes aren't in this one's types.
 * @param {string} id
 * @param {Record<string, string>} [params]
 * @returns {any}
 */
const target = (id, params = {}) => ({
	route: { id },
	params,
	url: new URL(`https://example.com${id.replace(/\/\([^)]+\)/g, '') || '/'}`),
	scroll: null
});

describe('passageOf', () => {
	it('reads a browser back as going back', () => {
		const passage = passageOf({ type: 'popstate', delta: -1, from: null, to: null });
		expect(passage.direction).toBe('back');
		expect(passage.delta).toBe(-1);
	});

	it('reads a popstate that does not say how far as going forward', () => {
		expect(passageOf({ type: 'popstate', from: null, to: null }).direction).toBe('forward');
	});

	it('reads a browser forward, a link and a goto as going forward', () => {
		expect(passageOf({ type: 'popstate', delta: 2, from: null, to: null }).direction).toBe(
			'forward'
		);
		expect(passageOf({ type: 'link', from: null, to: null }).direction).toBe('forward');
		expect(passageOf({ type: 'goto', delta: null, from: null, to: null }).direction).toBe(
			'forward'
		);
	});
});

describe('matchRule', () => {
	const docs = target('/docs');
	const guide = target('/docs/guide');
	const link = passageOf({ type: 'link', from: docs, to: guide });
	const back = passageOf({ type: 'popstate', delta: -1, from: guide, to: docs });

	it('takes the first rule that matches', () => {
		const rules = [{ toRouteId: '/elsewhere' }, { toRouteId: '/docs/guide', id: 'a' }, { id: 'b' }];
		expect(matchRule(rules, link)).toBe(rules[1]);
	});

	it('treats a rule without conditions as a fallback', () => {
		const fallback = {};
		expect(matchRule([{ withType: 'goto' }, fallback], link)).toBe(fallback);
	});

	it('returns nothing when no rule matches', () => {
		expect(matchRule([{ withType: 'goto' }], link)).toBeUndefined();
		expect(matchRule([], link)).toBeUndefined();
	});

	it('matches type, direction and route ids, singly or from a list', () => {
		expect(matchRule([{ withType: ['link', 'popstate'] }], back)).toBeTruthy();
		expect(matchRule([{ direction: 'back' }], link)).toBeUndefined();
		expect(matchRule([{ direction: 'back' }], back)).toBeTruthy();
		expect(
			matchRule([{ fromRouteId: ['/docs', '/x'], toRouteId: '/docs/guide' }], link)
		).toBeTruthy();
		expect(matchRule([{ fromRouteId: '/docs/guide' }], link)).toBeUndefined();
	});

	it('never matches a rule naming where it leaves when there is no `from`', () => {
		const arrival = passageOf({ type: 'link', from: null, to: guide });
		expect(matchRule([{ fromRouteId: '/docs' }], arrival)).toBeUndefined();
	});

	it('asks `when` last, with the passage', () => {
		const step = (/** @type {string} */ n) => target('/demo/[step]', { step: n });
		const forward = passageOf({ type: 'link', from: step('1'), to: step('2') });
		const rule = {
			toRouteId: '/demo/[step]',
			when: (/** @type {any} */ p) => Number(p.to?.params.step) < Number(p.from?.params.step)
		};
		expect(matchRule([rule], forward)).toBeUndefined();
		expect(matchRule([rule], { ...forward, from: step('3') })).toBe(rule);
	});

	it('skips empty slots in the list', () => {
		const rule = {};
		expect(
			matchRule(
				[undefined, null, rule].map((r) => /** @type {any} */ (r)),
				link
			)
		).toBe(rule);
	});
});

describe('checkRule', () => {
	const docs = target('/docs');
	const guide = target('/docs/guide');
	const link = passageOf({ type: 'link', from: docs, to: guide });

	it('checks only the conditions a rule sets, in order', () => {
		/** @type {import('./rules.js').AnyRule & { name: string }} */
		const rule = { toRouteId: '/docs/guide', withType: 'link', name: 'mine' };
		expect(checkRule(rule, link)).toEqual([
			{ field: 'withType', holds: true },
			{ field: 'toRouteId', holds: true }
		]);
		expect(checkRule({}, link)).toEqual([]);
	});

	it('stops at the first failure, and never asks `when` after one', () => {
		let asked = false;
		/** @type {import('./rules.js').AnyRule} */
		const rule = {
			direction: 'back',
			fromRouteId: '/docs',
			when: () => (asked = true)
		};
		expect(checkRule(rule, link)).toEqual([
			{ field: 'direction', holds: false },
			{ field: 'fromRouteId', holds: null },
			{ field: 'when', holds: null }
		]);
		expect(asked).toBe(false);
	});
});

describe('within', () => {
	it('holds the scope itself and every route beneath it', () => {
		expect(within('/(app)/docs', '/(app)/docs')).toBe(true);
		expect(within('/(app)/docs/rules', '/(app)/docs')).toBe(true);
		expect(within('/(app)/docs/rules', '/(app)/docs/')).toBe(true);
	});

	it('does not hold a sibling that merely shares a prefix', () => {
		expect(within('/(app)/docs-old', '/(app)/docs')).toBe(false);
		expect(within('/(app)', '/(app)/docs')).toBe(false);
	});

	it('holds everything in the root scope, and nothing without a route', () => {
		expect(within('/about', '/')).toBe(true);
		expect(within(null, '/')).toBe(false);
	});
});
