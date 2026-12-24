<script>
	/*
	 * One form of sea ice. Its plate is marked `data-gi-grow-stage`, so the page can grow out of
	 * the field's tile of the same name and shrink back into it. The arrow keys step to the
	 * next and previous forms.
	 */
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import IceArt from '../../IceArt.svelte';
	import { hrefOf } from '../../place.js';
	import { STAGES } from '../stages.js';

	/** @type {{ data: { index: number } }} */
	let { data } = $props();

	const stage = $derived(STAGES[data.index]);
	const previous = $derived(STAGES[data.index - 1]);
	const next = $derived(STAGES[data.index + 1]);
	const field = hrefOf('demo');
	const href = (/** @type {string} */ slug) => hrefOf(`demo/${slug}`);

	/** @param {KeyboardEvent} event */
	function step(event) {
		if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
		// During a transition the page that leaves is still here, and would hear the key first.
		if (page.params.stage !== stage.slug) return;
		const target = /** @type {HTMLElement} */ (event.target);
		if (target.closest('input, textarea, select, [contenteditable]')) return;
		const to = event.key === 'ArrowRight' ? next : event.key === 'ArrowLeft' ? previous : null;
		if (!to) return;
		event.preventDefault();
		goto(href(to.slug));
	}
</script>

<svelte:window onkeydown={step} />

{#snippet arrow(/** @type {'left' | 'right'} */ way)}
	<svg class="arrow arrow--{way}" viewBox="0 0 24 24" aria-hidden="true">
		<path d="M4 12H19M13 6L19 12L13 18" />
	</svg>
{/snippet}

<article class="stage">
	<div class="plate" data-gi-grow-stage={stage.slug}><IceArt kind={stage.kind} /></div>

	<div class="stage-body">
		<a class="all" href={field}>
			<svg class="grid-mark" viewBox="0 0 24 24" aria-hidden="true">
				<path d="M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z" />
			</svg>All five
		</a>

		<h1 class="stage-name">{stage.name}</h1>
		<p class="stage-size">{stage.size}</p>
		<p class="stage-note">{stage.note}</p>

		<dl class="facts">
			{#each stage.facts as fact (fact.term)}
				<div class="fact">
					<dt>{fact.term}</dt>
					<dd>{fact.detail}</dd>
				</div>
			{/each}
		</dl>

		<nav class="moves" aria-label="Forms of sea ice">
			{#if previous}
				<a class="move" href={href(previous.slug)} rel="prev">
					{@render arrow('left')}
					<span class="move-art"><IceArt kind={previous.kind} /></span>
					<span class="move-name">{previous.name}</span>
				</a>
			{/if}
			{#if next}
				<a class="move move--next" href={href(next.slug)} rel="next">
					<span class="move-name">{next.name}</span>
					<span class="move-art"><IceArt kind={next.kind} /></span>
					{@render arrow('right')}
				</a>
			{:else}
				<a class="move move--next" href={field}>
					<span class="move-name">All five</span>
					{@render arrow('right')}
				</a>
			{/if}
		</nav>
		<p class="keys">The arrow keys step through them too.</p>
	</div>
</article>

<style>
	.stage {
		container-type: inline-size;
		display: grid;
		flex: 1;
		align-content: start;
		background: var(--gi-ground);
	}

	.plate {
		height: 13rem;
		overflow: hidden;
	}

	.stage-body {
		padding: 1.25rem var(--gi-edge) 3rem;
	}

	.all {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		color: var(--gi-link);
		font-size: 0.9375rem;
		font-stretch: 112.5%;
		font-weight: 650;
		text-decoration: none;
	}

	.all:hover {
		color: var(--gi-ink);
	}

	.grid-mark {
		width: 1rem;
		height: 1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.25;
	}

	.stage-name {
		margin-top: 0.75rem;
		font-size: 3.25rem;
		font-stretch: 125%;
		font-weight: 750;
		letter-spacing: -0.03em;
		line-height: 0.95;
	}

	.stage-size {
		margin-top: 0.75rem;
		color: var(--gi-link);
		font-family: var(--gi-mono);
		font-size: 0.875rem;
		font-stretch: 87.5%;
	}

	.stage-note {
		max-width: 34rem;
		margin-top: 1rem;
		font-size: 1.1875rem;
		line-height: 1.5;
		text-wrap: pretty;
	}

	.facts {
		max-width: 34rem;
		margin-top: 1.75rem;
		border-top: 0.0625rem solid var(--gi-line);
	}

	.fact {
		display: grid;
		gap: 0.125rem 1.25rem;
		padding-block: 0.75rem;
		border-bottom: 0.0625rem solid var(--gi-line);
	}

	dt {
		color: var(--gi-ink-2);
		font-size: 0.875rem;
		font-stretch: 112.5%;
		font-weight: 650;
	}

	dd {
		text-wrap: pretty;
	}

	/* Previous and next, each with a glimpse of its ice; next always on the right. */
	.moves {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		max-width: 34rem;
		margin-top: 2rem;
	}

	.move {
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.5rem;
		padding: 0.375rem 1rem 0.375rem 0.75rem;
		background: var(--gi-frost);
		color: var(--gi-ink);
		font-size: 1.0625rem;
		font-stretch: 112.5%;
		font-weight: 650;
		line-height: 1;
		text-decoration: none;
		clip-path: polygon(0 0, calc(100% - 0.625rem) 0, 100% 0.625rem, 100% 100%, 0 100%);
		transition: background-color 0.15s ease-out;
	}

	.move:hover {
		background: var(--gi-line);
	}

	.move:focus-visible {
		outline-offset: -0.3125rem;
	}

	.move--next {
		margin-left: auto;
		padding-inline: 1rem 0.75rem;
		background: var(--gi-deep);
		color: var(--gi-deep-ink);
	}

	.move--next:hover {
		background: #0c3d4b;
	}

	/* On the deep panel the glow is the ring with contrast. */
	.move--next:focus-visible {
		outline-color: var(--gi-glow);
	}

	.move-art {
		width: 2.75rem;
		height: 2.75rem;
		overflow: hidden;
	}

	.arrow {
		flex: none;
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.25;
		stroke-linecap: square;
	}

	.arrow--left {
		rotate: 180deg;
	}

	.keys {
		margin-top: 1rem;
		color: var(--gi-ink-2);
		font-size: 0.875rem;
	}

	/* Hands with arrow keys are on wide screens; on touch the hint is noise. */
	@media (hover: none) {
		.keys {
			display: none;
		}
	}

	@container (min-width: 34rem) {
		.plate {
			height: 17rem;
		}

		.stage-name {
			font-size: 4.5rem;
		}

		.fact {
			grid-template-columns: 8rem 1fr;
		}
	}

	/* Wide: the plate stands at the left, the full height of the page; the text beside it. */
	@container (min-width: 50rem) {
		.stage {
			grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
			align-content: stretch;
		}

		.plate {
			height: auto;
			min-height: 100%;
		}

		.stage-body {
			padding-top: 1.75rem;
		}
	}
</style>
