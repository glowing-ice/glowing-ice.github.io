<script>
	/*
	 * Glowing Ice: page transitions for SvelteKit, chosen by rules.
	 *
	 * Put it around a layout's children. When a navigation changes the page under that
	 * layout, the old page and the new one share the stage for the length of a transition,
	 * and the first rule matching the navigation (rules.js) says which transition plays.
	 *
	 * Nesting: a Glowing Ice inside a deeper layout passes its layout's route id as `scope`.
	 * The instances above it then leave navigations inside that layout to it, so one
	 * navigation is animated once, by the deepest instance whose layout stays on screen.
	 *
	 * Scrolling: with `scroll`, each page scrolls on its own stage, so neither jumps while they
	 * pass, and back and forward return a page to where it was scrolled (positions.js): kept by
	 * history entry, through a reload, and put back before the transition measures anything.
	 *
	 * Under `prefers-reduced-motion: reduce` pages swap at once; the rules' hooks still run. So
	 * do they after a swipe back or forward that the browser has animated itself (it slides the
	 * pages for you), so the move isn't played twice.
	 */
	import { getContext, setContext } from 'svelte';
	import { on } from 'svelte/events';
	import { MediaQuery } from 'svelte/reactivity';
	import { onNavigate, snapshot } from '$app/navigation';
	import { page } from '$app/state';
	import { entries, here, recall, remember } from './positions.js';
	import { matchRule, passageOf, within } from './rules.js';

	/**
	 * @typedef {import('./rules.js').Rule} Rule
	 * @typedef {import('./rules.js').Passage} Passage
	 * @typedef {import('./rules.js').TransitionSpec} TransitionSpec
	 */

	/**
	 * @typedef {object} Props
	 * @property {import('svelte').Snippet} children The layout's children.
	 * @property {readonly Rule[]} [rules] The rules, in order: the first that matches a navigation plays. Without any, pages swap at once.
	 * @property {string} [scope] For an instance in a deeper layout: that layout's route id, such as '/(app)/docs'.
	 * @property {boolean} [scroll] Each page scrolls on its own stage, and back and forward return to where it was.
	 * @property {boolean} [debug] Logs each navigation, its route ids and the rule it matched.
	 */

	/** @type {Props} */
	let { children, rules = [], scope, scroll = false, debug = false } = $props();

	/**
	 * A page on the stage: the rule it arrived by, and, once a newer page replaces it, the
	 * rule it leaves by (the newer page's). Also its stage, and, when it arrives by back or
	 * forward, how far down to scroll that. `swiped` and `swipedAway`: it arrived, or left, by
	 * a swipe the browser animated, so it moves at once.
	 * @typedef {{ id: number, path: string, rule?: Rule, leaving?: Rule, swiped?: boolean, swipedAway?: boolean, node?: HTMLElement, restore?: number }} Entry
	 */

	const SCOPES = Symbol.for('glowing-ice.scopes');
	const reducedMotion = new MediaQuery('prefers-reduced-motion: reduce');

	// Tell the Glowing Ice above which layout this one animates inside, and collect the same
	// from the ones below.
	/** @type {string[] | undefined} */
	const above = getContext(SCOPES);
	/** @type {string[]} */
	const below = [];
	setContext(SCOPES, below);

	$effect(() => {
		if (!above || !scope) return;
		const claim = scope;
		above.push(claim);
		return () => {
			above.splice(above.indexOf(claim), 1);
		};
	});

	/** @type {Entry} */
	let entry = { id: 0, path: page.url.pathname };

	/** What the coming page change will be, decided before it lands. */
	/** @type {{ path: string, swap: boolean, rule?: Rule, swiped: boolean, restore?: number } | null} */
	let pending = null;

	// Whether the last back or forward was a swipe the browser animated itself. Heard before
	// SvelteKit's own popstate listener, which starts the navigation; every popstate rewrites
	// it, and only a popstate navigation reads it.
	let swiped = false;
	$effect(() =>
		on(
			window,
			'popstate',
			(event) => {
				swiped =
					/** @type {PopStateEvent & { hasUAVisualTransition?: boolean }} */ (event)
						.hasUAVisualTransition === true;
			},
			{ capture: true }
		)
	);

	// With `scroll`, where each page was is kept by history entry (positions.js). The page
	// being left is noted as the browser starts any navigation, a #hash link's included,
	// while it is still on screen: SvelteKit has already moved to the new entry by the time
	// it calls onNavigate.
	$effect(() => {
		if (!scroll || !entries) return;
		const api = entries;
		const off = on(api, 'navigate', () => {
			const key = here();
			if (key && entry.node) remember(scope ?? '/', key, entry.node.scrollTop);
		});
		// Back or forward within one page, as across a #hash: no page comes in to put it back.
		const offWithin = on(api, 'currententrychange', (event) => {
			const { navigationType } = /** @type {NavigationCurrentEntryChangeEvent} */ (event);
			const key = here();
			if (navigationType !== 'traverse' || !key || !entry.node) return;
			if (new URL(api.currentEntry?.url ?? location.href).pathname !== entry.path) return;
			const y = recall(scope ?? '/', key);
			if (y !== undefined) entry.node.scrollTop = y;
		});
		return () => {
			off();
			offWithin();
		};
	});

	// Without the Navigation API, SvelteKit's snapshot keeps a page's place by history entry,
	// and through a reload. `early` puts it back as the page updates, before the transition
	// measures; it, and snapshots across #hash links, are proposed to SvelteKit
	// (sveltejs/kit#18049 and #18046). Until it has them, SvelteKit ignores `early`: it puts the
	// place back once the transition has measured, and forgets it across a #hash link.
	if (!entries) {
		snapshot({
			// Fixed when registered, as a snapshot's id has to be: an instance keeps its scope.
			// svelte-ignore state_referenced_locally
			id: `glowing-ice ${scope ?? '/'}`,
			// @ts-expect-error until sveltejs/kit#18049
			early: true,
			capture: () => (scroll && entry.node ? entry.node.scrollTop : null),
			// The arriving stage may not be attached yet: `stand` then scrolls it.
			restore: (/** @type {number | null} */ y) => {
				if (!scroll || y === null) return;
				entry.restore = y;
				if (entry.node) entry.node.scrollTop = y;
			}
		});
	}

	onNavigate((navigation) => {
		const browserAnimated = swiped && navigation.type === 'popstate';
		swiped = false;
		const { from, to } = navigation;
		if (!to || to.url.pathname === from?.url.pathname) return;

		const key = here();
		const back = scroll && navigation.type === 'popstate' && key;
		const restore = back ? recall(scope ?? '/', key) : undefined;

		// A deeper Glowing Ice whose layout holds both ends animates this one itself.
		const deeper = below.some(
			(claim) => within(from?.route.id, claim) && within(to.route.id, claim)
		);
		const passage = passageOf(navigation);
		const rule = deeper ? undefined : matchRule(rules, passage);
		pending = { path: to.url.pathname, swap: !deeper, rule, swiped: browserAnimated, restore };

		if (debug) {
			const route = `${from?.route.id ?? '(none)'} → ${to.route.id}`;
			console.log(
				`[glowing-ice ${scope ?? '/'}]`,
				passage.type,
				passage.direction,
				route,
				deeper ? 'left to a deeper instance' : (rule ?? 'no rule'),
				browserAnimated ? '(swiped: the browser animated it, so it swaps at once)' : ''
			);
		}
	});

	// The page change itself: a new entry swaps the stage, unless a deeper instance has it.
	const current = $derived.by(() => {
		const path = page.url.pathname;
		if (path === entry.path) return entry;

		const next = pending?.path === path ? pending : null;
		pending = null;
		if (next && !next.swap) {
			entry.path = path;
			return entry;
		}

		entry.leaving = next?.rule;
		entry.swipedAway = next?.swiped;
		entry = {
			id: entry.id + 1,
			path,
			rule: next?.rule,
			swiped: next?.swiped,
			restore: next?.restore
		};
		return entry;
	});

	/**
	 * Keeps each page's stage, and on back or forward scrolls it to where the page was left.
	 * The first page an instance shows goes back too, by its entry: after a reload, or when
	 * the instance comes back with its layout.
	 * @param {Entry} stage
	 * @returns {import('svelte/attachments').Attachment<HTMLElement>}
	 */
	function stand(stage) {
		return (node) => {
			stage.node = node;
			if (!scroll) return;
			const key = stage.id === 0 ? here() : null;
			const y = stage.restore ?? (key ? recall(scope ?? '/', key) : undefined);
			if (y) node.scrollTop = y;
		};
	}

	/**
	 * Plays a rule's transition, or nothing (at once) without one, under reduced motion, or
	 * after a swipe the browser animated.
	 * @param {HTMLElement} node
	 * @param {TransitionSpec | undefined} spec
	 * @param {boolean | undefined} swipe
	 * @param {{ direction: 'in' | 'out' | 'both' }} options
	 */
	function play(node, spec, swipe, options) {
		if (!spec?.function || swipe || reducedMotion.current) return { duration: 0 };
		return spec.function(node, spec.params ?? {}, options);
	}

	// The arriving page stands above the leaving one, unless a rule's hooks restack them.
	/** @param {HTMLElement} node @param {Entry} arriving @param {{ direction: 'in' | 'out' | 'both' }} options */
	function arrive(node, arriving, options) {
		node.style.zIndex = '1';
		return play(node, arriving.rule?.intro ?? arriving.rule?.transition, arriving.swiped, options);
	}

	/** @param {HTMLElement} node @param {Entry} leaving @param {{ direction: 'in' | 'out' | 'both' }} options */
	function leave(node, leaving, options) {
		node.style.zIndex = '0';
		return play(
			node,
			leaving.leaving?.outro ?? leaving.leaving?.transition,
			leaving.swipedAway,
			options
		);
	}
</script>

<div class="glowing-ice">
	<!-- One item at a time, keyed by entry: each page keeps its own entry while it leaves. -->
	{#each [current] as stage (stage.id)}
		<div
			class={['glowing-ice-stage', scroll && 'glowing-ice-stage--scroll']}
			{@attach stand(stage)}
			in:arrive={stage}
			out:leave={stage}
			onintrostart={(event) => stage.rule?.onintrostart?.(event)}
			onintroend={(event) => stage.rule?.onintroend?.(event)}
			onoutrostart={(event) => stage.leaving?.onoutrostart?.(event)}
			onoutroend={(event) => stage.leaving?.onoutroend?.(event)}
		>
			{@render children()}
		</div>
	{/each}
</div>

<style>
	.glowing-ice {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: stretch;
		min-width: 100%;
		min-height: 100%;
		height: 100%;
	}

	/* Pages share the stage while they pass, so each fills it. */
	.glowing-ice-stage {
		position: absolute;
		inset: 0;
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: stretch;
		min-width: 100%;
		min-height: 100%;
	}

	/* With `scroll`, each page scrolls on its own stage: the leaving page keeps its place
	   while it goes, and the arriving page starts at its top. */
	.glowing-ice-stage--scroll {
		overflow: auto;
	}
</style>
