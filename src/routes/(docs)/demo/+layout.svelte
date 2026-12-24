<script>
	/*
	 * The demo: a field of five forms of sea ice, and a page for each. Its own PageTransitions
	 * (scope: this layout) plays every navigation inside it, so the strip above, which names
	 * each rule as it plays, holds still; the docs' only brings the demo in and
	 * out.
	 */
	import { afterNavigate } from '$app/navigation';
	import { on } from 'svelte/events';
	import { MediaQuery } from 'svelte/reactivity';
	import { PageTransitions, passageOf, within } from '#lib';
	import { DOCS } from '../place.js';
	import { soundBy } from '../sounds.svelte.js';
	import demoRules, { DEMO, SHADERS, shaded, SLOW, STAGE } from './demoRules.js';
	import { live } from './live.svelte.js';
	import { STAGES } from './stages.js';

	let { children } = $props();

	$effect(() => soundBy(demoRules));

	let slow = $state(false);

	// The spike: which shader plays, if any, and how long its pictures took to take.
	/** @type {keyof typeof SHADERS | ''} */
	let shader = $state('');
	/** @type {{ old: number, new: number, all: number, ready: { old: boolean, new: boolean } } | null} */
	let took = $state(null);
	$effect(() =>
		on(window, 'snap-gl', (event) => {
			took = /** @type {CustomEvent} */ (event).detail;
		})
	);
	const rules = $derived(shader ? shaded(shader, slow) : slow ? SLOW : demoRules);
	const reducedMotion = new MediaQuery('prefers-reduced-motion: reduce');

	/**
	 * How the page on show arrived: opened directly, brought in from elsewhere by an
	 * instance further out, or by one of the demo's rules.
	 * @type {{ by: 'opened' } | { by: 'docs' | 'outside', from: string } | { by: 'demo', line: string }}
	 */
	let arrival = $state({ by: 'opened' });

	/** @param {import('#lib').Passage['to']} target */
	function nameOf(target) {
		const id = target?.route.id;
		if (id === DEMO) return 'Field';
		if (id === STAGE) return STAGES.find((s) => s.slug === target?.params?.stage)?.name ?? 'Ice';
		if (id === '/') return 'the landing page';
		if (id && within(id, DOCS))
			return id.slice(DOCS.length + 1).replace(/^./, (/** @type {string} */ c) => c.toUpperCase());
		return target?.url.pathname ?? '';
	}

	afterNavigate((navigation) => {
		const { from } = navigation;
		if (!from) {
			arrival = { by: 'opened' };
			live.rule = null;
		} else if (!within(from.route.id, DEMO)) {
			arrival = { by: within(from.route.id, DOCS) ? 'docs' : 'outside', from: nameOf(from) };
			live.rule = null;
		} else {
			const passage = passageOf(navigation);
			const way = passage.type === 'popstate' ? `${passage.direction} button` : passage.type;
			arrival = { by: 'demo', line: `${way} · ${nameOf(passage.from)} to ${nameOf(passage.to)}` };
		}
	});

	const running = $derived(
		demoRules.find((rule) => rule.name === live.rule)?.intro?.params?.duration ?? 0
	);
</script>

<div class="demo">
	<section class="strip" aria-label="What played">
		<ol class="rail">
			{#each demoRules as rule (rule.name)}
				{@const lit = arrival.by === 'demo' && live.rule === rule.name}
				<li class={['rail-rule', lit && 'rail-rule--lit']} aria-current={lit ? 'step' : undefined}>
					<span class="rail-name">{rule.name}</span>
					{#if lit}
						{#key live.runs}
							<span
								class={['rail-run', live.playing && 'rail-run--playing']}
								style:--run="{running * (slow ? 5 : 1)}ms"
								aria-hidden="true"
							></span>
						{/key}
					{/if}
				</li>
			{/each}
		</ol>

		<button class="slow" type="button" aria-pressed={slow} onclick={() => (slow = !slow)}>
			<span class="slow-track" aria-hidden="true"><span class="slow-knob"></span></span>
			Slow motion
		</button>

		<p class="said">
			{#if arrival.by === 'opened'}
				Opened directly, so nothing has passed yet. Open a form of ice.
			{:else if arrival.by === 'demo'}
				<span class="said-line">{arrival.line}</span>
				{#if live.rule && !shader}<span class="said-how">
						{demoRules.find((rule) => rule.name === live.rule)?.how}
					</span>{/if}
			{:else if arrival.by === 'docs'}
				In from {arrival.from}: the docs' own rules played that one, as they do for every page of
				the docs.
			{:else}
				In from {arrival.from}, outside the docs: the rules around them played that one.
			{/if}
			{#if reducedMotion.current}
				<span class="said-still">
					Less motion is on: pages swap at once, and the rules still match.
				</span>
			{/if}
		</p>

		<label class="spike">
			{#if shader && took}
				<span data-took>
					pictures: {took.ready.old ? 'ready' : `${Math.round(took.old)} ms`} +
					{took.ready.new ? 'ready' : `${Math.round(took.new)} ms`}, {Math.round(took.all)} ms in all
				</span>
			{/if}
			Shader
			<select bind:value={shader}>
				<option value="">none</option>
				{#each Object.keys(SHADERS) as name (name)}<option>{name}</option>{/each}
			</select>
		</label>
	</section>

	<div class="demo-stage">
		<PageTransitions {rules} scope={DEMO} scroll>
			{@render children()}
		</PageTransitions>
	</div>
</div>

<style>
	.demo {
		container-type: inline-size;
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		height: 100%;
	}

	/*
	 * The strip: an instrument on deep ice. The demo's four rules in a rail, the one that
	 * played lit, with a line that runs for as long as it plays; what passed, below.
	 */
	.strip {
		position: relative;
		display: grid;
		grid-template-areas: 'rail slow' 'said said';
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: stretch;
		column-gap: 1rem;
		padding-inline: var(--gi-edge);
		background: var(--gi-deep);
		color: var(--gi-deep-ink);
	}

	.rail {
		grid-area: rail;
		display: grid;
		grid-template-columns: repeat(4, minmax(0, auto));
		justify-content: start;
		gap: 0 1.25rem;
	}

	.rail-rule {
		position: relative;
		display: grid;
		align-items: center;
		min-height: 2.75rem;
		color: var(--gi-deep-dim);
		font-size: 0.875rem;
		font-stretch: 112.5%;
		font-weight: 600;
		line-height: 1.1;
		white-space: nowrap;
		transition: color 0.2s ease-out;
	}

	.rail-rule::after {
		position: absolute;
		inset-inline: 0;
		bottom: 0;
		height: 0.1875rem;
		background: color-mix(in oklab, var(--gi-deep-dim) 30%, transparent);
		content: '';
	}

	.rail-rule--lit {
		color: #ffffff;
	}

	.rail-run {
		position: absolute;
		z-index: 1;
		inset-inline: 0;
		bottom: 0;
		height: 0.1875rem;
		background: var(--gi-glow);
		transform-origin: 0 50%;
	}

	.rail-run--playing {
		animation: run var(--run) linear both;
	}

	@keyframes run {
		from {
			transform: scaleX(0);
		}
	}

	.slow {
		grid-area: slow;
		display: inline-flex;
		align-items: center;
		gap: 0.625rem;
		min-height: 2.75rem;
		color: var(--gi-deep-ink);
		font: inherit;
		font-size: 0.875rem;
		font-stretch: 112.5%;
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
		cursor: pointer;
	}

	.slow:focus-visible {
		outline-color: var(--gi-glow);
		outline-offset: -0.125rem;
	}

	.slow-track {
		position: relative;
		width: 2.25rem;
		height: 1.25rem;
		border: 0.0625rem solid var(--gi-deep-dim);
		transition:
			background-color 0.2s ease-out,
			border-color 0.2s ease-out;
	}

	.slow-knob {
		position: absolute;
		top: 0.1875rem;
		left: 0.1875rem;
		width: 0.75rem;
		height: 0.75rem;
		background: var(--gi-deep-dim);
		transition:
			translate 0.25s cubic-bezier(0.16, 1, 0.3, 1),
			background-color 0.2s ease-out;
	}

	.slow[aria-pressed='true'] .slow-track {
		border-color: var(--gi-glow);
		background: color-mix(in oklab, var(--gi-glow) 25%, transparent);
	}

	.slow[aria-pressed='true'] .slow-knob {
		translate: 1rem 0;
		background: var(--gi-glow);
	}

	.said {
		grid-area: said;
		/* As tall for a line in the smaller type, or the pages below would move by the difference. */
		min-height: calc(1.45em + 1.125rem);
		display: flex;
		flex-wrap: wrap;
		gap: 0.125rem 1rem;
		padding-block: 0.5rem 0.625rem;
		color: var(--gi-deep-dim);
		font-size: 0.875rem;
		line-height: 1.45;
		text-wrap: pretty;
	}

	/* Out of the flow, so that the strip is as tall as without it. */
	.spike {
		position: absolute;
		right: var(--gi-edge);
		bottom: 0.375rem;
		color: var(--gi-deep-dim);
		font-size: 0.8125rem;
	}

	.spike select {
		border: 0.0625rem solid var(--gi-deep-dim);
		background: var(--gi-deep);
		color: var(--gi-deep-ink);
		font: inherit;
	}

	.said-line {
		color: var(--gi-deep-ink);
		font-family: var(--gi-mono);
		font-size: 0.8125rem;
		font-stretch: 87.5%;
	}

	.demo-stage {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		overflow: hidden;
	}

	/* Narrow: the rail spreads across the strip, and the switch stands by what passed. */
	@container (max-width: 33.99rem) {
		.strip {
			grid-template-areas: 'rail rail' 'said slow';
		}

		.rail {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 0 0.625rem;
		}

		.rail-rule {
			font-size: 0.8125rem;
			font-stretch: 87.5%;
		}

		.slow {
			align-self: start;
		}

		.said-how {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.rail-run--playing {
			animation: none;
		}
	}
</style>
