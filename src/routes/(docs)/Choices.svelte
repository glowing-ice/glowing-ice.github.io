<script>
	/*
	 * A radio group drawn as a ruled list: each choice a row, with a note (how a navigation
	 * starts) on the right. The docs' playgrounds pick their navigation with it.
	 */

	/**
	 * @type {{
	 *   legend: string,
	 *   name: string,
	 *   options: { id: string, label: string, note?: string }[],
	 *   value: string
	 * }}
	 */
	let { legend, name, options, value = $bindable() } = $props();
</script>

<fieldset class="choices">
	<legend>{legend}</legend>
	{#each options as option (option.id)}
		<label class="choice">
			<input type="radio" {name} value={option.id} bind:group={value} />
			<span class="choice-box" aria-hidden="true"></span>
			<span class="choice-label">{option.label}</span>
			{#if option.note}<span class="choice-note">{option.note}</span>{/if}
		</label>
	{/each}
</fieldset>

<style>
	.choices {
		display: grid;
	}

	legend {
		margin-bottom: 0.5rem;
		font-size: 1rem;
		font-stretch: 112.5%;
		font-weight: 650;
	}

	.choice:first-of-type {
		border-top: 0.0625rem solid var(--gi-line);
	}

	.choice {
		position: relative;
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 0.75rem;
		min-height: 2.75rem;
		padding-inline: 0.5rem 0.75rem;
		border-bottom: 0.0625rem solid var(--gi-line);
		cursor: pointer;
		transition: background-color 0.15s ease-out;
	}

	.choice:hover,
	.choice:has(input:checked) {
		background: var(--gi-frost);
	}

	.choice input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}

	.choice-box {
		width: 0.875rem;
		height: 0.875rem;
		border: 0.125rem solid var(--gi-ink-2);
		clip-path: polygon(0 0, calc(100% - 0.25rem) 0, 100% 0.25rem, 100% 100%, 0 100%);
	}

	.choice:has(input:checked) .choice-box {
		border-color: var(--gi-deep);
		background: var(--gi-glow);
	}

	.choice:has(input:focus-visible) {
		outline: 0.125rem solid var(--gi-focus);
		outline-offset: -0.125rem;
	}

	.choice-label {
		font-size: 0.9375rem;
		line-height: 1.3;
	}

	.choice:has(input:checked) .choice-label {
		font-weight: 600;
	}

	.choice-note {
		color: var(--gi-ink-2);
		font-family: var(--gi-mono);
		font-size: 0.6875rem;
		font-stretch: 87.5%;
		white-space: nowrap;
	}
</style>
