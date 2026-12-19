<script>
	/*
	 * An app's four nested PageTransitions, drawn as nested frames: the site's, the app
	 * shell's, the docs' and a tour's inside them. Pick a navigation and the map plays it: the
	 * deepest instance whose scope holds both ends lights up, and the page passes inside its
	 * frame while everything outside stays put. Worked out with the real `within`.
	 */
	import { untrack } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { within } from '#lib';
	import { gi_thaw } from '#lib/transitions.js';
	import Choices from '../Choices.svelte';

	const APP = '/(app)';
	const DOCS = `${APP}/docs`;
	const TOUR = `${DOCS}/tour`;

	const LEVELS = [
		{ name: 'Site', scope: '/', chrome: [] },
		{ name: 'App shell', scope: APP, chrome: ['Home', 'Blog', 'Docs'] },
		{ name: 'Docs', scope: DOCS, chrome: ['Guide', 'API', 'Tour'] },
		{ name: 'Tour', scope: TOUR, chrome: ['Step 1', 'Step 2', 'Step 3'] }
	];

	/** @type {Record<string, string>} */
	const PAGES = {
		'/': 'Home',
		[`${APP}/blog`]: 'Blog',
		[DOCS]: 'Guide',
		[`${DOCS}/api`]: 'API',
		[TOUR]: 'Tour',
		[`${TOUR}/[step]`]: 'Step 1'
	};

	const TRIPS = [
		{ id: 'home-blog', from: '/', to: `${APP}/blog` },
		{ id: 'blog-guide', from: `${APP}/blog`, to: DOCS },
		{ id: 'guide-api', from: DOCS, to: `${DOCS}/api` },
		{ id: 'api-tour', from: `${DOCS}/api`, to: TOUR },
		{ id: 'tour-step', from: TOUR, to: `${TOUR}/[step]` },
		{ id: 'step-home', from: `${TOUR}/[step]`, to: '/' }
	].map((trip) => ({ ...trip, label: `${PAGES[trip.from]} to ${PAGES[trip.to]}` }));

	let chosen = $state('guide-api');
	const trip = $derived(TRIPS.find((each) => each.id === chosen) ?? TRIPS[0]);

	/** The deepest instance whose scope holds both ends plays the navigation. */
	const player = $derived(
		LEVELS.findLastIndex((level) => within(trip.from, level.scope) && within(trip.to, level.scope))
	);

	// The map shows where the navigation leaves, still, then plays it a beat later.
	let route = $state(TRIPS[0].from);
	let quiet = $state(true);
	const reducedMotion = new MediaQuery('prefers-reduced-motion: reduce');

	$effect(() => {
		const { from, to } = trip;
		untrack(() => {
			quiet = true;
			route = from;
		});
		const timer = setTimeout(() => {
			quiet = false;
			route = to;
		}, 700);
		return () => clearTimeout(timer);
	});

	/** @param {Element} node */
	function pass(node) {
		if (quiet || reducedMotion.current) return { duration: 0 };
		return gi_thaw(node, { duration: 700, y: 0.5, amount: 4 });
	}

	/** @param {number} depth */
	function stateOf(depth) {
		if (depth < player) return 'steps aside';
		if (depth === player) return 'plays';
		return 'arrives with the page';
	}

	const said = $derived.by(() => {
		const both = `both ${PAGES[trip.from]} and ${PAGES[trip.to]}`;
		if (player === 0) return `No deeper scope holds ${both}, so the site's own instance plays it.`;
		const aside = LEVELS.slice(0, player).map((level) => `the ${level.name.toLowerCase()}`);
		const list =
			aside.length > 1 ? `${aside.slice(0, -1).join(', ')} and ${aside.at(-1)}` : aside[0];
		const verbs = aside.length > 1 ? 'step aside and hold' : 'steps aside and holds';
		const name = LEVELS[player].name.toLowerCase();
		const owner = name.endsWith('s') ? `${name}'` : `${name}'s`;
		return `The ${owner} instance plays it: its scope holds ${both}. Outside it, ${list} ${verbs} still.`;
	});
</script>

{#snippet frame(/** @type {number} */ depth, /** @type {string} */ at)}
	{@const level = LEVELS[depth]}
	<div class={['frame', depth === player && 'frame--plays', depth < player && 'frame--aside']}>
		<p class="frame-head">
			<span class="frame-name">{level.name}</span>
			<code class="frame-scope">
				{level.scope === '/' ? 'no scope' : level.scope}
			</code>
			<span class="frame-state">{stateOf(depth)}</span>
		</p>
		{#if level.chrome.length}
			<p class="frame-chrome" aria-hidden="true">
				{#each level.chrome as item (item)}<span>{item}</span>{/each}
			</p>
		{/if}
		<div class="frame-inner">
			{#if depth === player}
				{#key at}
					<div class="pass" in:pass out:pass>{@render inside(depth, at)}</div>
				{/key}
			{:else}
				{@render inside(depth, at)}
			{/if}
		</div>
	</div>
{/snippet}

{#snippet inside(/** @type {number} */ depth, /** @type {string} */ at)}
	{#if LEVELS[depth + 1] && within(at, LEVELS[depth + 1].scope)}
		{@render frame(depth + 1, at)}
	{:else}
		<div class="page">
			<span class="page-name">{PAGES[at]}</span>
			<code class="page-route">{at}</code>
		</div>
	{/if}
{/snippet}

<div class="scope-map" data-live>
	<div class="scope-pick">
		<Choices
			legend="Pick a navigation"
			name="scope-trip"
			options={TRIPS.map((each) => ({ id: each.id, label: each.label }))}
			bind:value={chosen}
		/>
		<p class="said" aria-live="polite">{said}</p>
	</div>

	<div class="map" aria-hidden="true">
		{@render frame(0, route)}
	</div>
</div>

<style>
	.scope-map {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
		margin-block: 2rem 1rem;
	}

	.said {
		margin-top: 1rem;
		font-size: 0.9375rem;
		line-height: 1.5;
		text-wrap: pretty;
	}

	/* Frames inside frames: each a layout, its scope in its head, what it draws around its
	   children as a strip, its children inside. The one that plays glows. */
	.map {
		align-self: start;
	}

	.frame {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
		padding: 0.375rem 0.5rem 0.5rem;
		border: 0.125rem solid var(--gi-line);
		background: color-mix(in oklab, var(--gi-frost) 45%, transparent);
		transition: border-color 0.25s ease-out;
	}

	.frame--plays {
		border-color: var(--gi-glow);
	}

	.frame-head {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.625rem;
		font-size: 0.8125rem;
		line-height: 1.5;
	}

	.frame-name {
		font-stretch: 112.5%;
		font-weight: 700;
	}

	.frame-scope {
		color: var(--gi-link);
		font-family: var(--gi-mono);
		font-size: 0.6875rem;
		font-stretch: 87.5%;
	}

	.frame-state {
		margin-left: auto;
		color: var(--gi-ink-2);
		font-size: 0.75rem;
		font-stretch: 112.5%;
		font-weight: 650;
	}

	.frame--plays > .frame-head .frame-state {
		padding-inline: 0.375rem;
		background: var(--gi-deep);
		color: var(--gi-glow);
	}

	.frame-chrome {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.75rem;
		padding: 0.25rem 0.5rem;
		background: var(--gi-ground);
		border-bottom: 0.125rem solid var(--gi-line);
		color: var(--gi-ink-2);
		font-size: 0.6875rem;
		font-stretch: 112.5%;
		font-weight: 600;
	}

	.frame-inner {
		display: grid;
	}

	.frame-inner > :global(*) {
		grid-area: 1 / 1;
	}

	.pass {
		display: grid;
	}

	.page {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 0.125rem;
		min-height: 5.5rem;
		padding: 0.625rem 0.75rem;
		background: var(--gi-deep);
		color: var(--gi-deep-ink);
		clip-path: polygon(0 0, calc(100% - 0.5rem) 0, 100% 0.5rem, 100% 100%, 0 100%);
	}

	.page-name {
		color: #ffffff;
		font-size: 1.125rem;
		font-stretch: 125%;
		font-weight: 700;
		line-height: 1.1;
	}

	.page-route {
		color: var(--gi-deep-dim);
		font-family: var(--gi-mono);
		font-size: 0.6875rem;
		font-stretch: 87.5%;
		overflow-wrap: anywhere;
	}

	@container (min-width: 52rem) {
		.scope-map {
			grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
			gap: 2rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.frame {
			transition: none;
		}
	}
</style>
