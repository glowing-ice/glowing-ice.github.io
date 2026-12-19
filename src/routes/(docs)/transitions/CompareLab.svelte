<script>
	/*
	 * Plays Svelte's functions and the raw ones side by side, on the examples in cases.js. The results are
	 * measured on screen, not written by hand, and e2e/transitions-page.spec.ts checks them.
	 */
	import Choices from '../Choices.svelte';
	import { CASES } from './cases.js';
	import Trial from './Trial.svelte';

	let chosen = $state(CASES[0].id);
	/** The example played last, and how many times any was played. */
	let played = $state({ id: '', count: 0 });

	const each = $derived(CASES.find(({ id }) => id === chosen) ?? CASES[0]);
	const play = $derived(played.id === chosen);
</script>

<div class="lab" data-live>
	<div class="lab-ask">
		<Choices legend="Choose an example" name="compare-case" options={CASES} bind:value={chosen} />
		<div class="lab-play">
			<p>{each.asked}</p>
			<button
				class="lab-button"
				type="button"
				onclick={() => (played = { id: chosen, count: played.count + 1 })}
			>
				{play ? 'Play again' : 'Play both'}
			</button>
		</div>
	</div>

	{#key `${chosen} ${play && played.count}`}
		<div class="lab-windows">
			<Trial name="Svelte" {each} side={each.svelte} {play} />
			<Trial name="Raw" {each} side={each.ours} {play} />
		</div>
	{/key}
</div>

<style>
	.lab {
		display: grid;
		gap: 1.5rem;
		margin-block: 2rem 1rem;
	}

	.lab-ask,
	.lab-windows {
		display: grid;
		gap: 1.25rem;
	}

	/* Side by side on phones too, so that they can be compared. */
	.lab-windows {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.75rem;
	}

	.lab-play {
		display: grid;
		gap: 1rem;
		align-content: end;
		justify-items: start;
		text-wrap: pretty;
	}

	.lab-button {
		min-height: 2.75rem;
		padding-inline: 1rem;
		background: var(--gi-deep);
		color: var(--gi-deep-ink);
		font: inherit;
		font-size: 0.9375rem;
		font-stretch: 112.5%;
		font-weight: 650;
		cursor: pointer;
		transition: background-color 0.15s ease-out;
	}

	.lab-button:hover {
		background: #0c3d4b;
	}

	@container (min-width: 36rem) {
		.lab-ask {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.lab-windows {
			gap: 1.25rem;
		}
	}
</style>
