<script>
	/*
	 * Two little windows, each passing between the same two pages with the same transition.
	 * On the left both pages share one scroll, as they do when the document scrolls: when the
	 * router scrolls to the top for the new page, the old one jumps there too as it fades. On
	 * the right each page scrolls on its own stage, as with `scroll`: the old page leaves from
	 * where it was.
	 */
	import { tick } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { thaw } from '#lib/transitions.js';

	/** @type {'log' | 'entry'} */
	let page = $state('log');
	/** @type {HTMLElement | undefined} */
	let shared = $state();
	/** @type {HTMLElement | undefined} */
	let own;

	const reducedMotion = new MediaQuery('prefers-reduced-motion: reduce');

	const HOURS = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, '0')}:00`);
	const SEEN = [
		'Frazil, glittering below the surface',
		'Grease ice, the sea gone matt',
		'Nilas, bending on the swell',
		'Pancakes, rims knocking',
		'A floe drifting past the lead',
		'The lead closing'
	];

	/** @param {Element} node */
	function pass(node) {
		return reducedMotion.current
			? { duration: 400, css: (/** @type {number} */ t) => `opacity: ${t}` }
			: thaw(node, { duration: 900, y: 1, amount: 3 });
	}

	async function swap() {
		page = page === 'log' ? 'entry' : 'log';
		// What a router does after a navigation, when the document scrolls: back to the top.
		await tick();
		if (shared) shared.scrollTop = 0;
	}

	function scrollDown() {
		const behavior = reducedMotion.current ? 'instant' : 'smooth';
		for (const view of [shared, own]) {
			view?.scrollTo({ top: (view.scrollHeight - view.clientHeight) * 0.6, behavior });
		}
	}

	/** @type {import('svelte/attachments').Attachment<HTMLElement>} */
	const keep = (node) => {
		own = node;
	};
</script>

{#snippet content(/** @type {'log' | 'entry'} */ which)}
	{#if which === 'log'}
		<div class="lab-log">
			<p class="lab-title">Ice log</p>
			<ol>
				{#each HOURS as hour, index (hour)}
					<li><span class="lab-hour">{hour}</span>{SEEN[index % SEEN.length]}</li>
				{/each}
			</ol>
		</div>
	{:else}
		<div class="lab-entry">
			<p class="lab-banner">Entry, 14:00</p>
			<p>
				The pancakes have frozen together into a sheet, and the swell no longer reaches it. By
				evening the sheet is white from edge to edge.
			</p>
			<p>
				A lead opens along the east side at dusk, a black line through the white, and steam rises
				from it in the cold.
			</p>
			<p>
				Overnight it skins over with nilas, dark and thin, bending as the last of the swell passes
				under.
			</p>
		</div>
	{/if}
{/snippet}

<div class="lab" data-live>
	<div class="lab-windows">
		<figure class="lab-window">
			<figcaption>
				<span class="lab-name">The document scrolls</span>
				<span class="lab-note">One scroll for both pages</span>
			</figcaption>
			<!-- A window that scrolls must be reachable from the keyboard to be scrolled. -->
			<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
			<div class="lab-view" bind:this={shared} tabindex="0" aria-label="One scroll for both pages">
				<div class="lab-stack">
					{#key page}
						<div class="lab-page" in:pass out:pass>{@render content(page)}</div>
					{/key}
				</div>
			</div>
		</figure>

		<figure class="lab-window">
			<figcaption>
				<span class="lab-name"><code>scroll</code></span>
				<span class="lab-note">Each page scrolls on its own</span>
			</figcaption>
			<div class="lab-view lab-view--own">
				{#key page}
					<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
					<div
						class="lab-page lab-page--own"
						tabindex="0"
						aria-label="A page that scrolls on its own"
						{@attach keep}
						in:pass
						out:pass
					>
						{@render content(page)}
					</div>
				{/key}
			</div>
		</figure>
	</div>

	<p class="lab-controls">
		<button class="lab-button" type="button" onclick={scrollDown}> Scroll both down </button>
		<button class="lab-button lab-button--deep" type="button" onclick={swap}>
			{page === 'log' ? 'Open the entry' : 'Back to the log'}
		</button>
	</p>
</div>

<style>
	.lab {
		margin-block: 2rem 1rem;
	}

	.lab-windows {
		display: grid;
		gap: 1.25rem;
	}

	figcaption {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 0.75rem;
		margin-bottom: 0.5rem;
	}

	.lab-name {
		font-size: 1rem;
		font-stretch: 112.5%;
		font-weight: 650;
	}

	.lab-name code {
		font-family: var(--gi-mono);
		font-size: 0.9375rem;
		font-stretch: 87.5%;
	}

	.lab-note {
		color: var(--gi-ink-2);
		font-size: 0.875rem;
	}

	/* A window: a deep bezel, the pages inside it. */
	.lab-view {
		position: relative;
		height: 16rem;
		overflow: auto;
		border: 0.375rem solid var(--gi-deep);
		background: #ffffff;
		scrollbar-color: var(--gi-line) #ffffff;
	}

	.lab-view--own {
		overflow: hidden;
	}

	.lab-view:focus-visible,
	.lab-page--own:focus-visible {
		outline: 0.125rem solid var(--gi-focus);
		outline-offset: 0.125rem;
	}

	.lab-page--own:focus-visible {
		outline-offset: -0.125rem;
	}

	.lab-stack {
		display: grid;
	}

	.lab-stack > .lab-page {
		grid-area: 1 / 1;
	}

	.lab-page {
		background: #ffffff;
	}

	.lab-page--own {
		position: absolute;
		inset: 0;
		overflow: auto;
		scrollbar-color: var(--gi-line) #ffffff;
	}

	.lab-log {
		padding: 0.75rem 0.875rem 1rem;
	}

	.lab-title {
		margin-bottom: 0.5rem;
		font-size: 1.125rem;
		font-stretch: 125%;
		font-weight: 700;
	}

	.lab-log li {
		display: flex;
		gap: 0.75rem;
		padding-block: 0.375rem;
		border-top: 0.0625rem solid var(--gi-frost);
		font-size: 0.875rem;
		line-height: 1.35;
	}

	.lab-hour {
		flex: none;
		color: var(--gi-link);
		font-family: var(--gi-mono);
		font-size: 0.75rem;
		font-stretch: 87.5%;
		line-height: 1.6;
	}

	.lab-entry {
		display: grid;
		gap: 0.75rem;
		padding: 0 0.875rem 1rem;
		font-size: 0.9375rem;
		line-height: 1.5;
	}

	.lab-banner {
		margin-inline: -0.875rem;
		padding: 2.5rem 0.875rem 0.75rem;
		background: var(--gi-deep);
		color: #ffffff;
		font-size: 1.375rem;
		font-stretch: 125%;
		font-weight: 700;
		line-height: 1.1;
	}

	.lab-controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 1rem;
	}

	.lab-button {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		padding-inline: 1rem;
		border: 0.0625rem solid var(--gi-line);
		color: var(--gi-ink);
		font: inherit;
		font-size: 0.9375rem;
		font-stretch: 112.5%;
		font-weight: 650;
		cursor: pointer;
		transition: background-color 0.15s ease-out;
	}

	.lab-button:hover {
		background: var(--gi-frost);
	}

	.lab-button--deep {
		border-color: var(--gi-deep);
		background: var(--gi-deep);
		color: var(--gi-deep-ink);
	}

	.lab-button--deep:hover {
		background: #0c3d4b;
	}

	@container (min-width: 36rem) {
		.lab-windows {
			grid-template-columns: 1fr 1fr;
		}
	}
</style>
