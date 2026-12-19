<script>
	/* Mutes the site's sounds, and turns them on again. The package remembers the choice. */
	import { sound } from 'cuelume-svelte';
</script>

<button
	class="sound"
	type="button"
	aria-label="Sound"
	title="Sound"
	aria-pressed={sound.enabled}
	onclick={sound.toggle}
>
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<path d="M4 9.5H7.5L12 5.5V18.5L7.5 14.5H4Z" />
		{#if sound.enabled}
			<path d="M15 9.5Q17 12 15 14.5M17.5 7Q21.5 12 17.5 17" />
		{:else}
			<path d="M15.5 9.5L20.5 14.5M20.5 9.5L15.5 14.5" />
		{/if}
	</svg>
</button>

<style>
	.sound {
		display: grid;
		flex: none;
		place-items: center;
		width: 2.75rem;
		color: var(--gi-ink-2);
		cursor: pointer;
		transition: color 0.15s ease-out;
	}

	.sound:hover,
	.sound[aria-pressed='true'] {
		color: var(--gi-ink);
	}

	.sound:focus-visible {
		outline-offset: -0.375rem;
	}

	svg {
		width: 1.5rem;
		height: 1.5rem;
		fill: none;
		stroke: currentColor;
		stroke-linecap: square;
		stroke-width: 1.75;
	}
</style>
