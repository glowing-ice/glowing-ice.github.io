<script>
	/*
	 * A page of the photo journal, in miniature, for the little browser on the Rules page:
	 * the grid, a photo, About or the sign-in form.
	 */
	import IceArt from '../IceArt.svelte';
	import { PAGES, photoOf } from './journal.js';

	/** @type {{ target: import('$app/navigation').NavigationTarget }} */
	let { target } = $props();

	/** @type {import('../ice-art.js').IceKind[]} */
	const KINDS = ['frazil', 'grease', 'nilas', 'pancake', 'floe', 'frazil'];

	const kind = $derived(PAGES[/** @type {keyof typeof PAGES} */ (target.route.id)]);
	const id = $derived(photoOf(target));
</script>

<div class="mock">
	<div class="mock-bar" aria-hidden="true">
		<span class="mock-mark">Journal</span>
		<span class="mock-links"><i></i><i></i><i></i></span>
	</div>

	{#if kind === 'grid'}
		<div class="mock-grid">
			{#each KINDS as each, index (index)}
				<span class="mock-photo"><IceArt kind={each} /></span>
			{/each}
		</div>
	{:else if kind === 'photo'}
		<div class="mock-shot"><IceArt kind={KINDS[(id - 1) % KINDS.length]} /></div>
		<p class="mock-caption">Photo {id}</p>
	{:else if kind === 'about'}
		<p class="mock-title">About</p>
		<span class="mock-lines" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
	{:else}
		<p class="mock-title">Sign in</p>
		<span class="mock-form" aria-hidden="true"><i></i><i></i><b>Sign in</b></span>
	{/if}
</div>

<style>
	.mock {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		height: 100%;
		padding: 0 0.75rem 0.75rem;
		background: #ffffff;
		color: var(--gi-ink);
	}

	.mock-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 1.75rem;
		border-bottom: 0.0625rem solid var(--gi-frost);
	}

	.mock-mark {
		font-size: 0.6875rem;
		font-stretch: 125%;
		font-weight: 700;
	}

	.mock-links {
		display: flex;
		gap: 0.375rem;
	}

	.mock-links i {
		width: 1.25rem;
		height: 0.25rem;
		background: var(--gi-line);
	}

	.mock-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.25rem;
	}

	.mock-photo {
		aspect-ratio: 1;
		overflow: hidden;
	}

	.mock-shot {
		flex: 1;
		min-height: 0;
		overflow: hidden;
	}

	.mock-caption,
	.mock-title {
		font-size: 0.75rem;
		font-stretch: 112.5%;
		font-weight: 700;
		line-height: 1.2;
	}

	.mock-title {
		margin-top: 0.25rem;
		font-size: 0.9375rem;
	}

	.mock-lines,
	.mock-form {
		display: grid;
		gap: 0.375rem;
	}

	.mock-lines i {
		height: 0.3125rem;
		background: var(--gi-frost);
	}

	.mock-lines i:last-child {
		width: 60%;
	}

	.mock-form {
		max-width: 10rem;
	}

	.mock-form i {
		height: 1.25rem;
		border: 0.0625rem solid var(--gi-line);
	}

	.mock-form b {
		justify-self: start;
		padding: 0.25rem 0.625rem;
		background: var(--gi-deep);
		color: var(--gi-deep-ink);
		font-size: 0.625rem;
		font-weight: 650;
	}
</style>
