<script>
	/*
	 * Plays one version of an example, Svelte's or ours, and then says where the card ended. That is
	 * measured on screen as the transition ends. Every run gets a new one of these.
	 */
	import { onMount } from 'svelte';

	/**
	 * @type {{
	 *   name: string,
	 *   each: import('./cases.js').Case,
	 *   side: import('./cases.js').Side,
	 *   play: boolean
	 * }}
	 */
	let { name, each, side, play } = $props();

	// These don't change during a run, because every run gets a new component.
	// svelte-ignore state_referenced_locally
	let first = $state(!(play && each.how === 'leaves early'));
	let second = $state(false);
	let moving = $state(false);
	/** @type {import('./cases.js').Measured | null} */
	let measured = $state(null);

	/** The card's normal place. @type {HTMLElement} */
	let place;
	let through = 0;

	/** @param {Element} node */
	const come = (node) => side.come?.(node) ?? { duration: 0 };
	/** @param {Element} node */
	const go = (node) => side.go(node);

	/** @param {Element} card */
	function measure(card) {
		const [at, rest] = [card.getBoundingClientRect(), place.getBoundingClientRect()];
		return {
			x: (at.left + at.right - rest.left - rest.right) / 2 / rest.width,
			scale: at.width / rest.width,
			opacity: Number(getComputedStyle(card).opacity),
			through
		};
	}

	/** Measures the card just before Svelte removes it. */
	function land(/** @type {Event & { currentTarget: Element }} */ { currentTarget }) {
		measured = measure(currentTarget);
		moving = false;
	}

	onMount(() => {
		if (!play) return;
		moving = true;
		if (each.how === 'leaves early') first = true;
		else first = false;
		if (each.how === 'is replaced') second = true;

		// On every frame, checks whether the card is halfway in, and how much shows through the two.
		let frame = requestAnimationFrame(function watch() {
			const cards = [...place.querySelectorAll('.card')];
			if (each.how === 'leaves early' && first && cards[0] && measure(cards[0]).x <= 0.5) {
				first = false;
			}
			if (each.how === 'is replaced' && cards.length === 2) {
				const clear = cards.map((card) => 1 - Number(getComputedStyle(card).opacity));
				through = Math.max(through, clear[0] * clear[1]);
			}
			if (moving) frame = requestAnimationFrame(watch);
		});
		return () => cancelAnimationFrame(frame);
	});
</script>

<figure class="trial">
	<figcaption>{name}</figcaption>
	<div class={['view', each.how === 'is replaced' && 'view--striped']} aria-hidden="true">
		<div class="place" bind:this={place}>
			{#if each.mark}
				<span
					class="mark"
					style:translate="{(each.mark.x ?? 0) * 100}%"
					style:scale={each.mark.scale}
				></span>
			{/if}
			{#if first}
				<div
					class={['card', moving && 'card--moving']}
					style:opacity={each.opacity}
					in:come
					out:go
					onoutroend={land}
				>
					One
				</div>
			{/if}
			{#if second}
				<div class={['card', 'card--new', moving && 'card--moving']} in:come>Two</div>
			{/if}
			{#if measured && !second}
				<!-- Svelte has removed the card, so this one shows where it ended. -->
				<div
					class="card"
					style:translate="{measured.x * 100}%"
					style:scale={measured.scale}
					style:opacity={measured.opacity}
				>
					One
				</div>
			{/if}
		</div>
	</div>
	<pre class="gi-code code">{side.code}</pre>
	<p class="got" aria-live="polite">{measured ? each.got(measured) : ''}</p>
</figure>

<style>
	.trial {
		display: grid;
		grid-template-rows: auto auto 1fr auto;
		min-width: 0;
	}

	figcaption {
		margin-bottom: 0.5rem;
		font-size: 1rem;
		font-stretch: 112.5%;
		font-weight: 650;
	}

	/* The dark frame around the card. */
	.view {
		display: grid;
		place-items: center;
		height: 8rem;
		overflow: hidden;
		border: 0.375rem solid var(--gi-deep);
		background: #ffffff;
	}

	/* Stripes, to see whether the background shows through. */
	.view--striped {
		background: repeating-linear-gradient(135deg, var(--gi-glow) 0 0.75rem, #ffffff 0.75rem 1.5rem);
	}

	.place {
		position: relative;
		width: 46%;
		height: 62%;
	}

	.card,
	.mark {
		position: absolute;
		inset: 0;
	}

	.card {
		display: grid;
		place-items: center;
		background: var(--gi-deep);
		color: var(--gi-deep-ink);
		font-size: 1.25rem;
		font-stretch: 125%;
		font-weight: 700;
	}

	.card--new {
		background: #0c3d4b;
	}

	.mark {
		border: 0.125rem dashed var(--gi-focus);
	}

	.code {
		padding: 0.625rem 0.5rem;
		font-size: 0.6875rem;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	/* Keeps its height while it is empty, so the page doesn't move. */
	.got {
		min-height: 1.6em;
		margin-top: 0.5rem;
		font-weight: 650;
	}

	@container (min-width: 36rem) {
		.view {
			height: 12rem;
		}

		.code {
			padding: 0.75rem 0.875rem;
			font-size: 0.75rem;
		}
	}

	/* With reduced motion, only the start and the end are shown. */
	@media (prefers-reduced-motion: reduce) {
		.card--moving {
			visibility: hidden;
		}
	}
</style>
