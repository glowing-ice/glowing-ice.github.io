/*
 * Glowing Ice rules: which transition a navigation plays.
 *
 * A rule names the navigations it is for (by type, direction, the route ids it leaves and
 * reaches, or any test of its own) and the transition to play. The first rule that matches
 * wins; a field a rule leaves out matches anything, so a rule with no conditions at all is
 * a fallback, and belongs last.
 */

/**
 * @typedef {import('$app/navigation').NavigationType} NavigationType
 * @typedef {import('$app/navigation').NavigationTarget} NavigationTarget
 * @typedef {'forward' | 'back'} Direction
 */

/**
 * The route ids of the app Glowing Ice is in, from the types SvelteKit generates for it.
 * @typedef {import('$app/types').RouteId} RouteId
 */

/**
 * The route ids of its layouts, which a `scope` is one of.
 * @typedef {import('$app/types').LayoutParamsId} LayoutId
 */

/**
 * The event a rule's hooks get, as Svelte sends it: `currentTarget` is the page's
 * `.glowing-ice-stage` when it comes in, and the `.glowing-ice-page` around that when it goes out.
 * @typedef {CustomEvent<null> & { currentTarget: EventTarget & HTMLElement }} StageEvent
 */

/**
 * What a rule is matched against: the navigation, with its direction worked out.
 * @typedef {object} Passage
 * @property {NavigationType} type How it started: 'link', 'goto', 'popstate' (back or forward), 'form'.
 * @property {Direction} direction 'back' for a browser back (a popstate with a negative delta), else 'forward'.
 * @property {number} [delta] For a popstate, how many history entries it moved (-1 is one back).
 * @property {NavigationTarget | null} from Where it leaves: `url`, `params` and `route.id`.
 * @property {NavigationTarget | null} to Where it arrives, always the page itself. When back or forward
 * leads to a page with a shallow address over it, SvelteKit's own `to` is that address.
 */

/**
 * A Svelte transition (fade, fly, scale, blur, slide, or your own) and its parameters.
 * @typedef {object} TransitionSpec
 * @property {((node: HTMLElement, params: any, options: { direction: 'in' | 'out' | 'both' }) => any) & { prepare?: Prepare }} function
 * @property {Record<string, any>} [params]
 */

/**
 * What a transition function can do before its page is opened. SvelteKit's `forkPreloads` renders a
 * page as soon as its link is hovered, and `prepare` is then called with the stage of that page, which
 * is not in the document yet and may never be, and the stage of the page on show.
 * @callback Prepare
 * @param {HTMLElement} coming
 * @param {HTMLElement} shown
 * @param {any} params
 * @returns {unknown}
 */

/**
 * A rule, for an app with these route ids.
 * @template {string} Id
 * @typedef {object} RuleFor
 * @property {NavigationType | readonly NavigationType[]} [withType] Navigation types it is for.
 * @property {Direction} [direction] 'forward' or 'back'.
 * @property {Id | readonly Id[]} [fromRouteId] Route ids it leaves, as in `page.route.id`.
 * @property {Id | readonly Id[]} [toRouteId] Route ids it reaches.
 * @property {(passage: Passage) => boolean} [when] Any other test: params, URLs, the time of day.
 * @property {TransitionSpec} [transition] Plays both ways: the new page in, the old page out.
 * @property {TransitionSpec} [intro] The new page's way in (overrides `transition`).
 * @property {TransitionSpec} [outro] The old page's way out (overrides `transition`).
 * @property {(event: StageEvent) => void} [onintrostart] Called as the new page starts coming in.
 * @property {(event: StageEvent) => void} [onintroend]
 * @property {(event: StageEvent) => void} [onoutrostart] Called as the old page starts going out.
 * @property {(event: StageEvent) => void} [onoutroend]
 */

/**
 * A rule for this app's routes. (Not a default for RuleFor's `Id`: the package's types would spell
 * that out as this site's routes. See props.d.ts.)
 * @typedef {RuleFor<RouteId>} Rule
 */

/**
 * A rule for any app's routes, as in a package or a test.
 * @typedef {RuleFor<string>} AnyRule
 */

/**
 * The passage for a SvelteKit navigation (as given to `onNavigate`).
 * @param {{ type: NavigationType, delta?: number | null, from: NavigationTarget | null, to: NavigationTarget | null }} navigation
 * @returns {Passage}
 */
export function passageOf({ type, delta, from, to }) {
	return {
		type,
		direction: type === 'popstate' && (delta ?? 0) < 0 ? 'back' : 'forward',
		delta: delta ?? undefined,
		from,
		to
	};
}

/**
 * The first rule that matches the passage, if any.
 * @template {AnyRule} R
 * @param {readonly R[]} rules
 * @param {Passage} passage
 * @returns {R | undefined}
 */
export function matchRule(rules, passage) {
	return rules.find((rule) => rule && checkRule(rule, passage).every((check) => check.holds));
}

/**
 * One of a rule's conditions, checked: `holds` is null when an earlier one failed first, so
 * it was never asked.
 * @typedef {{ field: 'withType' | 'direction' | 'fromRouteId' | 'toRouteId' | 'when', holds: boolean | null }} Check
 */

/**
 * The conditions a rule sets, in the order they are asked. The first that fails ends the
 * check, so `when` only runs for a navigation that passed the rest.
 * @type {[Check['field'], (rule: AnyRule, passage: Passage) => boolean][]}
 */
const CONDITIONS = [
	['withType', (rule, passage) => oneOf(rule.withType, passage.type)],
	['direction', (rule, passage) => rule.direction === passage.direction],
	// A navigation into the site (no `from`) never matches a rule that names where it leaves.
	['fromRouteId', (rule, passage) => oneOf(rule.fromRouteId, passage.from?.route.id)],
	['toRouteId', (rule, passage) => oneOf(rule.toRouteId, passage.to?.route.id)],
	['when', (rule, passage) => Boolean(rule.when?.(passage))]
];

/**
 * Each condition the rule sets, checked against the passage, in order. A rule matches when
 * every one holds (a rule with none matches anything).
 * @param {AnyRule} rule
 * @param {Passage} passage
 * @returns {Check[]}
 */
export function checkRule(rule, passage) {
	/** @type {Check[]} */
	const checks = [];
	let failed = false;
	for (const [field, test] of CONDITIONS) {
		if (rule[field] === undefined) continue;
		const holds = failed ? null : test(rule, passage);
		if (holds === false) failed = true;
		checks.push({ field, holds });
	}
	return checks;
}

/**
 * @template T
 * @param {T | readonly T[] | undefined} expected
 * @param {T | null | undefined} actual
 */
function oneOf(expected, actual) {
	if (actual == null) return false;
	return Array.isArray(expected) ? expected.includes(actual) : expected === actual;
}

/**
 * Whether a route id lies inside a scope: the scope's own route, or any route beneath it.
 * @param {string | null | undefined} routeId
 * @param {string} scope A layout's route id, such as '/(app)/docs'.
 */
export function within(routeId, scope) {
	if (routeId == null) return false;
	const base = scope.endsWith('/') ? scope.slice(0, -1) : scope;
	return routeId === scope || routeId === base || routeId.startsWith(`${base}/`);
}
