<script>
	/*
	 * Glowing Ice: page transitions for SvelteKit, chosen by rules.
	 *
	 * Put it around a layout's children. When a navigation changes the page under that
	 * layout, the old page and the new one share the stage for the length of a transition,
	 * and the first rule matching the navigation (rules.js) says which transition plays.
	 *
	 * What it puts around those children is part of the layout. The page on show stands in it like
	 * any other element, as tall as what it holds, or as the layout lets it be. Only a page that
	 * leaves is taken out of it, at the size it had, so the new one has the place to itself. Those
	 * children may be a deeper layout with a PageTransitions of its own, so a fixed height has to
	 * reach through this one to the stages that scroll in there.
	 *
	 * Apps may style these elements, by their classes and by `--gi-middle`, the middle of what is on
	 * screen of a page, which it scales about. Every instance has the same ones.
	 *
	 * Each page stands in two boxes: it leaves by the outer one, and arrives on the inner one, its
	 * stage. Svelte's transitions take an element as they find it for how it looks at rest. On one
	 * box, a page told to leave while it still arrived would be taken half faded, or half across the
	 * screen, and would end off by as much. The box it leaves by is always at rest, so it goes on
	 * from where it is seen to where its rule says.
	 *
	 * SvelteKit may render a page before anyone opens it: with its `forkPreloads`, as soon as a link
	 * is hovered. So rendering changes nothing about the page on show, and decides nothing. A page has
	 * its rule from the navigation that brings it (`decide`), and is the one on show once it stands on
	 * its stage (`stand`).
	 *
	 * Nesting: a PageTransitions inside a deeper layout passes its layout's route id as `scope`.
	 * The instances above it then leave navigations inside that layout to it, so one
	 * navigation is animated once, by the deepest instance whose layout stays on screen.
	 *
	 * Scrolling: when the document scrolls, SvelteKit scrolls it for the new page while the old
	 * one is still on screen. The old one is moved by as much the other way, so it leaves from
	 * where it was. With `scroll`, each page scrolls on its own stage instead, and back and
	 * forward return it to where it was scrolled (positions.js): kept by history entry, through
	 * a reload, and put back before the transition measures anything.
	 *
	 * Under `prefers-reduced-motion: reduce` pages swap at once; the rules' hooks still run. So
	 * do they after a swipe back or forward that the browser has animated itself (it slides the
	 * pages for you), so the move isn't played twice.
	 */
	import { createRawSnippet, getContext, setContext, untrack } from 'svelte';
	import { on } from 'svelte/events';
	import { MediaQuery } from 'svelte/reactivity';
	import { afterNavigate, onNavigate, snapshot } from '$app/navigation';
	import { page } from '$app/state';
	import { entries, here, recall, remember } from './positions.js';
	import { matchRule, passageOf, within } from './rules.js';

	/**
	 * @typedef {import('./rules.js').Rule} Rule
	 * @typedef {import('./rules.js').Passage} Passage
	 * @typedef {import('./rules.js').TransitionSpec} TransitionSpec
	 */

	/** @type {import('./props.js').Props} */
	let { children, rules = [], scope, scroll = false, debug = false } = $props();

	/** @typedef {Parameters<Parameters<typeof onNavigate>[0]>[0]} Navigation */

	/**
	 * A page on the stage, by its `path` and route id: the rule it arrived by, and, once a newer page
	 * replaces it, the rule it leaves by (the newer page's). Also its stage (`node`), where it `stood`
	 * as it was told to leave, and, when it arrives by back or forward, how far down to scroll its
	 * stage. `swiped` and `swipedAway`: it arrived, or left, by a swipe the browser animated, so it
	 * moves at once.
	 * @typedef {{ id: number, path: string, route: string | null, rule?: Rule, leaving?: Rule, swiped?: boolean, swipedAway?: boolean, node?: HTMLElement, stood?: { left: string, top: string, width: string, height: string }, restore?: number }} Entry
	 */

	const SCOPES = Symbol.for('glowing-ice.scopes');
	const STAGES = Symbol.for('glowing-ice.stages');
	const reducedMotion = new MediaQuery('prefers-reduced-motion: reduce');

	// Tell the PageTransitions above which layout this one animates inside, and collect the same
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

	// This one may stand on a stage of the PageTransitions above, which scrolls when a page changes in
	// here. So it can have that done first, or tried out, before it measures where things are.
	/** @type {{ settle: () => void, ahead: () => () => void } | undefined} */
	const around = getContext(STAGES);
	setContext(STAGES, { settle, ahead });

	/**
	 * The page on show.
	 * @type {Entry}
	 */
	let entry = { id: 0, path: page.url.pathname, route: page.route.id };

	/**
	 * The page that has been rendered to come after it, perhaps for a link that is only hovered.
	 * @type {Entry | null}
	 */
	let next = null;

	/**
	 * The page change under way, from `onNavigate` to `afterNavigate`. Once that is decided, also the
	 * `path` of the page it brings, whether a `deeper` instance plays it, and if not, by which `rule`.
	 * @type {{ navigation: Navigation, swiped: boolean, restore?: number, path?: string, deeper?: boolean, rule?: Rule } | null}
	 */
	let change = null;

	/** The box the pages stand in. */
	/** @type {HTMLElement} */
	let box;

	/**
	 * Where that box was on screen as a page change began, with which page on show, and where
	 * SvelteKit will scroll the window, if that is known. `down` is where to scroll the stage, when a
	 * deeper instance changes the page on it. Kept until all that is done.
	 * @type {{ left: number, top: number, shown: Entry, scroll: { x: number, y: number } | null, down?: number } | null}
	 */
	let before = null;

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
	// and through a reload. It has two gaps: it puts the place back only once the transition has
	// measured, and it forgets the place across a #hash link. Fixes for both are proposed to
	// SvelteKit (sveltejs/kit#18068 and #18046). With them, one snapshot can do this in every
	// browser, without positions.js.
	if (!entries) {
		snapshot({
			// Fixed when registered, as a snapshot's id has to be: an instance keeps its scope.
			// svelte-ignore state_referenced_locally
			id: `glowing-ice ${scope ?? '/'}`,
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
		before = null;
		change = null;
		const { from, to, type, shallow } = navigation;
		if (!to) return;
		// A shallow navigation changes the address and leaves the page. Only back and forward can bring
		// another one, with the shallow address over it. `to` is that address then, so which page it is
		// shows as it arrives.
		const unknown = shallow && type === 'popstate';
		if (!unknown && (shallow || to.url.pathname === from?.url.pathname)) return;

		const { left, top } = box.getBoundingClientRect();
		// To where the page was, or to the top. Where a #hash is, its own transition decides:
		// SvelteKit scrolls to it as it is drawn by then.
		before = {
			left,
			top,
			shown: entry,
			scroll: to.scroll ?? (to.url.hash ? null : { x: 0, y: 0 })
		};

		const key = here();
		const back = scroll && type === 'popstate' && key;
		const restore = back ? recall(scope ?? '/', key) : undefined;
		change = { navigation, swiped: browserAnimated, restore };
		if (!unknown) decide();

		// The page has the place to itself still. Its size is in used values: a rectangle would be as
		// large as a transition draws it, and whole pixels could break a line elsewhere.
		const shown = entry.node?.parentElement;
		if (shown && !change.deeper) {
			const { width, height } = getComputedStyle(shown);
			const [left, top] = [`${shown.offsetLeft}px`, `${shown.offsetTop}px`];
			entry.stood = { left, top, width, height };
			aim(shown);
		}
	});

	/**
	 * Decides how the page change under way is played, and by which instance: as SvelteKit announces
	 * it, or once its page is there, if that alone tells which page it is.
	 */
	function decide() {
		if (!change || change.path !== undefined) return;
		const { navigation, restore, swiped } = change;
		const { from, shallow, type } = navigation;
		const { url, params, route } = page;
		const to = /** @type {import('./rules.js').NavigationTarget} */ (
			shallow ? { ...navigation.to, url, params, route } : navigation.to
		);
		change.path = to.url.pathname;
		// Back or forward was shallow, and stays on the page after all.
		if (change.path === from?.url.pathname) return;

		// When the layout this one is in leaves too, the PageTransitions around it moves them both.
		if (scope && !within(to.route.id, scope)) before = null;

		change.deeper = isDeeper(from?.route.id, to.route.id);
		// The page changes on this one's stage, which stays. SvelteKit would scroll a document to the
		// top then, or back to where it was, so the stage goes there too. A #hash it scrolls to itself.
		if (before && change.deeper && scroll) {
			if (type === 'popstate') before.down = restore;
			else if (!to.url.hash && !staysPut(navigation)) before.down = 0;
		}
		const passage = passageOf({ ...navigation, to });
		change.rule = change.deeper ? undefined : matchRule(rules, passage);

		if (debug) {
			// A warning, as Vite passes those on to the terminal when a coding agent runs the dev
			// server, and passes no plain log on.
			console.warn(
				`[glowing-ice ${scope ?? '/'}]`,
				passage.type,
				passage.direction,
				`${from?.route.id ?? '(none)'} → ${to.route.id}`,
				change.deeper ? 'left to a deeper instance' : (change.rule ?? 'no rule'),
				swiped ? '(swiped: the browser animated it, so it swaps at once)' : ''
			);
		}
	}

	/**
	 * What was decided for the page that is there now. Nothing, if the navigation under way is for
	 * another page: SvelteKit can still show one whose navigation was overtaken by the next.
	 */
	function decided() {
		return untrack(() => {
			decide();
			return change?.path === page.url.pathname ? change : null;
		});
	}

	/**
	 * Whether a deeper PageTransitions, whose layout holds both routes, plays the way between them.
	 * @param {string | null | undefined} from
	 * @param {string | null} to
	 */
	function isDeeper(from, to) {
		return below.some((claim) => within(from, claim) && within(to, claim));
	}

	/**
	 * Whether the link followed says to leave the scroll alone, as SvelteKit reads it.
	 * @param {Navigation} navigation
	 */
	function staysPut(navigation) {
		const link = navigation.type === 'link' ? navigation.event.target : null;
		const said = link instanceof Element && link.closest('[data-sveltekit-reset]');
		return said && said.getAttribute('data-sveltekit-reset') === 'false';
	}

	afterNavigate(() => {
		settle();
		change = null;
		// A deeper instance may have changed the page on this one's stage.
		entry.path = page.url.pathname;
		entry.route = page.route.id;
	});

	/**
	 * Puts the pages in their places. SvelteKit has scrolled by now, and nothing is painted yet. The
	 * instances further out go first, whichever of them SvelteKit calls first: this one moves with
	 * their stages.
	 */
	function settle() {
		around?.settle();
		decide();
		if (!before) return;
		const { shown, down } = before;
		if (entry.node && down !== undefined) entry.node.scrollTop = down;
		hold(...moved(before));
		// A page that was there already may be arriving still: its own navigation aimed it.
		if (entry.node && entry !== shown) aim(entry.node);
		before = null;
	}

	/**
	 * Scrolls the stages a deeper instance stands on to where `settle` will.
	 * @returns {() => void} Puts them back.
	 */
	function ahead() {
		const back = around?.ahead();
		decide();
		const { node } = entry;
		const down = before?.down;
		if (!node || down === undefined) return () => back?.();
		const { scrollTop } = node;
		node.scrollTop = down;
		return () => {
			node.scrollTop = scrollTop;
			back?.();
		};
	}

	/**
	 * Has a page scale and turn about the middle of what is on screen of it: that of a long page
	 * can be far out of sight. A transition can still set a `transform-origin` of its own.
	 * @param {HTMLElement} node
	 */
	function aim(node) {
		const { top, bottom } = asArrived(node, () => node.getBoundingClientRect());
		const [from, to] = [Math.max(top, 0), Math.min(bottom, innerHeight)];
		if (from < to) node.style.setProperty('--gi-middle', `${(from + to) / 2 - top}px`);
	}

	/**
	 * How far the box has moved on screen, the other way round.
	 * @param {{ left: number, top: number }} from
	 * @returns {[x: number, y: number]}
	 */
	function moved(from) {
		const { left, top } = box.getBoundingClientRect();
		return [from.left - left, from.top - top];
	}

	/**
	 * Moves the pages that are leaving, each on from where it is: one may still be going when
	 * the next navigation scrolls again.
	 * @param {number} x
	 * @param {number} y
	 */
	function hold(x, y) {
		if (!x && !y) return;
		for (const { style } of /** @type {Iterable<HTMLElement>} */ (box.children)) {
			if (style === entry.node?.parentElement?.style) continue;
			style.left = `${(parseFloat(style.left) || 0) + x}px`;
			style.top = `${(parseFloat(style.top) || 0) + y}px`;
		}
	}

	/**
	 * Lets a transition measure with both pages where they are about to be. One that returns a
	 * function, as `gi_grow` and Svelte's `crossfade` do, measures before SvelteKit scrolls. So the
	 * window is scrolled for it, and then put back: the scroll itself stays SvelteKit's, which a
	 * link can tell to leave it alone. So are the stages this instance stands on.
	 * @template T
	 * @param {() => T} measure
	 * @returns {T}
	 */
	function inPlace(measure) {
		if (!before?.scroll) return measure();
		const back = around?.ahead();
		const { scrollX, scrollY } = window;
		window.scrollTo({ left: before.scroll.x, top: before.scroll.y, behavior: 'instant' });
		const [x, y] = moved(before);
		hold(x, y);
		try {
			return measure();
		} finally {
			hold(-x, -y);
			window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
			back?.();
		}
	}

	/**
	 * Measures a page where it stands once it has arrived. One that leaves may be arriving still, and
	 * it goes on arriving as it leaves, so that is where it will be.
	 * @template T
	 * @param {HTMLElement | undefined} stage
	 * @param {() => T} measure
	 * @returns {T}
	 */
	function asArrived(stage, measure) {
		const moves = (stage?.getAnimations() ?? [])
			.map(({ effect }) => effect)
			.filter((effect) => effect instanceof KeyframeEffect);
		// Off the stage and back on it: that leaves their timing alone.
		for (const move of moves) move.target = null;
		try {
			return measure();
		} finally {
			for (const move of moves) move.target = stage ?? null;
		}
	}

	// With `forkPreloads`, a page's link has only been hovered when the page is rendered, and its rule's
	// transition can get ready for it (`prepare`). A raw snippet's `setup` is what runs then with an
	// element to go by: attachments and effects wait for the page to be opened. The element goes at once.
	const rendered = createRawSnippet(() => ({
		render: () => '<i hidden></i>',
		setup: (mark) => {
			const stage = mark.parentElement;
			mark.remove();
			if (stage && !change) untrack(() => getReady(stage));
		}
	}));

	/**
	 * Has the transition get ready that a link to a page would play. No rule is asked if none has a
	 * transition that can, as `when` may not expect to be asked about a navigation that never comes.
	 * @param {HTMLElement} stage The stage of that page.
	 */
	function getReady(stage) {
		if (reducedMotion.current || !rules.some((rule) => rule?.transition?.function.prepare)) return;
		const target = () => ({ url: page.url, params: page.params, route: page.route });
		const to = /** @type {import('./rules.js').NavigationTarget} */ (target());
		const coming = next;
		// All of the page is there by then, and what `page` says is of the page on show again.
		setTimeout(() => {
			if (change || next !== coming || !entry.node) return;
			const from = /** @type {import('./rules.js').NavigationTarget} */ (target());
			const spec = matchRule(rules, { type: 'link', direction: 'forward', from, to })?.transition;
			spec?.function.prepare?.(stage, entry.node, spec.params ?? {});
		});
	}

	// The page change itself: a new entry swaps the stage, unless a deeper instance has it. It may be
	// asked for more than once, and for a page that never comes, so a page gets one entry, and nothing
	// else changes here.
	let made = 0;
	const current = $derived.by(() => {
		const path = page.url.pathname;
		const route = page.route.id;
		if (path === entry.path || isDeeper(entry.route, route)) return entry;
		if (next?.path !== path) next = { id: ++made, path, route };
		return next;
	});

	/**
	 * Has a page be the one on show, now that it is in the document. Keeps its stage, and on back or
	 * forward scrolls it to where the page was left.
	 * The first page an instance shows goes back too, by its entry: after a reload, or when
	 * the instance comes back with its layout.
	 * @param {Entry} stage
	 * @returns {import('svelte/attachments').Attachment<HTMLElement>}
	 */
	function stand(stage) {
		return (node) => {
			stage.node = node;
			if (stage === next) {
				stage.restore = decided()?.restore;
				[entry, next] = [stage, null];
			}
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
	 * @param {HTMLElement} [stage] The stage of a page that leaves.
	 */
	function play(node, spec, swipe, options, stage) {
		if (!spec?.function || swipe || reducedMotion.current) return { duration: 0 };
		const played = asArrived(stage, () => spec.function(node, spec.params ?? {}, options));
		if (typeof played !== 'function') return played;
		return (/** @type {{ direction: 'in' | 'out' }} */ way) =>
			inPlace(() => asArrived(stage, () => played(way)));
	}

	// The arriving page stands above the leaving one, unless a rule's hooks restack them. The box
	// around a stage has no order of its own till it leaves, so the stage's counts among the pages.
	/** @param {HTMLElement} node @param {Entry} arriving @param {{ direction: 'in' | 'out' | 'both' }} options */
	function arrive(node, arriving, options) {
		const change = decided();
		arriving.rule = change?.rule;
		arriving.swiped = change?.swiped;
		node.style.zIndex = '1';
		return play(node, arriving.rule?.intro ?? arriving.rule?.transition, arriving.swiped, options);
	}

	// The leaving page gives its place to the arriving one, before any transition measures them.
	/** @param {HTMLElement} node @param {Entry} leaving @param {{ direction: 'in' | 'out' | 'both' }} options */
	function leave(node, leaving, options) {
		const change = decided();
		leaving.leaving = change?.rule;
		leaving.swipedAway = change?.swiped;
		const stood = leaving.stood ?? { left: '0', top: '0', width: '100%', height: '100%' };
		node.classList.add('glowing-ice-page--leaving');
		Object.assign(node.style, { position: 'absolute', margin: '0', ...stood, zIndex: '0' });
		return play(
			node,
			leaving.leaving?.outro ?? leaving.leaving?.transition,
			leaving.swipedAway,
			options,
			leaving.node
		);
	}
</script>

<div class="glowing-ice" bind:this={box}>
	<!-- One item at a time, keyed by entry: each page keeps its own entry while it leaves. -->
	{#each [current] as stage (stage.id)}
		<div
			class="glowing-ice-page"
			out:leave={stage}
			onoutrostart={(event) => stage.leaving?.onoutrostart?.(event)}
			onoutroend={(event) => stage.leaving?.onoutroend?.(event)}
		>
			<div
				class={['glowing-ice-stage', scroll && 'glowing-ice-stage--scroll']}
				{@attach stand(stage)}
				in:arrive={stage}
				onintrostart={(event) => stage.rule?.onintrostart?.(event)}
				onintroend={(event) => stage.rule?.onintroend?.(event)}
			>
				{@render children()}
				{#if stage.id}{@render rendered()}{/if}
			</div>
		</div>
	{/each}
</div>

<style>
	/*
	 * Each of the three takes the height it is given, and is as tall as its page where it is given
	 * none. `min-height: 0` lets it be shorter than its page: in a layout as tall as the window, a
	 * stage that scrolls, here or in a layout deeper in, then gets what room there is.
	 *
	 * None of it has any specificity, so that a rule of the app's wins by naming a class.
	 */
	:global(:where(.glowing-ice, .glowing-ice-page, .glowing-ice-stage)) {
		position: relative;
		display: flex;
		flex: auto;
		flex-direction: column;
		min-height: 0;
	}

	/* A stage that scrolls has room for all of its page, whose elements keep the height they ask for. */
	:global(:where(.glowing-ice-stage--scroll > *)) {
		flex-shrink: 0;
	}

	:global(:where(.glowing-ice)) {
		flex: 1;
		width: 100%;
		min-width: 0;
		height: 100%;
	}

	/* So does an instance right on it, unless a stage deeper in scrolls, and needs a height to fill. */
	:global(:where(.glowing-ice-stage--scroll > .glowing-ice:not(:has(.glowing-ice-stage--scroll)))) {
		height: auto;
		min-height: auto;
	}

	/* Set anew on each, as it would otherwise be inherited by the pages of a layout deeper in. */
	:global(:where(.glowing-ice-page, .glowing-ice-stage)) {
		--gi-middle: 50%;
		transform-origin: 50% var(--gi-middle);
	}

	/* With `scroll`, each page scrolls on its own stage: the leaving page keeps its place
	   while it goes, and the arriving page starts at its top. */
	:global(:where(.glowing-ice-stage--scroll)) {
		overflow: auto;
	}
</style>
