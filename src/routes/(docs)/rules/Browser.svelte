<script>
	/*
	 * A little browser that plays one navigation of the photo journal: it shows the page the
	 * navigation leaves, then passes to the page it reaches by the rule that matched, as a
	 * Glowing Ice would (the arriving page above the leaving one; a side without a
	 * transition swaps at once; under reduced motion, everything does).
	 */
	import { untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import MockPage from './MockPage.svelte';

	/**
	 * @type {{
	 *   from: import('$app/navigation').NavigationTarget,
	 *   to: import('$app/navigation').NavigationTarget,
	 *   rule?: import('#lib').AnyRule,
	 *   run: number
	 * }}
	 */
	let { from, to, rule, run } = $props();

	/** @typedef {{ key: number, target: import('$app/navigation').NavigationTarget, rule?: import('#lib').AnyRule, leaving?: import('#lib').AnyRule }} View */

	const reducedMotion = new MediaQuery('prefers-reduced-motion: reduce');
	let key = 0;
	// The page it leaves, until the first run (below) takes over.
	/** @type {View} */
	let view = $state.raw({ key: key++, target: untrack(() => from) });

	/** @param {import('$app/navigation').NavigationTarget} target @param {import('#lib').AnyRule} [by] */
	function show(target, by) {
		view.leaving = by;
		view = { key: key++, target, rule: by };
	}

	// Each run: the page it leaves at once, a beat to read the address, then the passage.
	$effect(() => {
		void run;
		const leave = from;
		const reach = to;
		const by = rule;
		untrack(() => show(leave));
		const timer = setTimeout(() => show(reach, by), 650);
		return () => clearTimeout(timer);
	});

	/**
	 * @param {HTMLElement} node
	 * @param {import('#lib').TransitionSpec | undefined} spec
	 * @param {{ direction: 'in' | 'out' | 'both' }} options
	 */
	function play(node, spec, options) {
		if (!spec?.function || reducedMotion.current) return { duration: 0 };
		return spec.function(node, spec.params ?? {}, options);
	}

	/** @param {HTMLElement} node @param {View} arriving @param {{ direction: 'in' | 'out' | 'both' }} options */
	function arrive(node, arriving, options) {
		node.style.zIndex = '1';
		return play(node, arriving.rule?.intro ?? arriving.rule?.transition, options);
	}

	/** @param {HTMLElement} node @param {View} leaving @param {{ direction: 'in' | 'out' | 'both' }} options */
	function leave(node, leaving, options) {
		node.style.zIndex = '0';
		return play(node, leaving.leaving?.outro ?? leaving.leaving?.transition, options);
	}
</script>

<div class="browser">
	<p class="address">
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path d="M7 11V8A5 5 0 0 1 17 8V11M5 11H19V20H5Z" />
		</svg>
		<span>journal.example<b>{view.target.url.pathname}</b></span>
	</p>
	<div class="viewport" aria-hidden="true">
		{#each [view] as each (each.key)}
			<div class="page" in:arrive={each} out:leave={each}>
				<MockPage target={each.target} />
			</div>
		{/each}
	</div>
</div>

<style>
	.browser {
		padding: 0 0.375rem 0.375rem;
		background: var(--gi-deep);
		clip-path: var(--gi-facet);
	}

	.address {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.25rem;
		padding-inline: 0.5rem;
		color: var(--gi-deep-dim);
		font-family: var(--gi-mono);
		font-size: 0.75rem;
		font-stretch: 87.5%;
		white-space: nowrap;
		overflow: hidden;
	}

	.address b {
		color: #ffffff;
		font-weight: 500;
	}

	.address svg {
		flex: none;
		width: 0.875rem;
		height: 0.875rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
	}

	.viewport {
		position: relative;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		background: #ffffff;
	}

	.page {
		position: absolute;
		inset: 0;
	}
</style>
