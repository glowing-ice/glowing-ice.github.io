<script>
	/*
	 * A ruled reference list: each field's name and type on one line (the type drops beneath
	 * when the column is narrow), what it does below.
	 */

	/** @type {{ fields: { name: string, type: string, about: string, href?: string }[] }} */
	let { fields } = $props();
</script>

<dl class="fields">
	{#each fields as field (field.name)}
		<div class="field">
			<dt>
				<code class="field-name">{field.name}</code>
				<code class="field-type">{field.type}</code>
			</dt>
			<dd>
				{field.about}
				{#if field.href}<a href={field.href}>More on {field.name}</a>{/if}
			</dd>
		</div>
	{/each}
</dl>

<style>
	.fields {
		margin-block: 1.25rem 0.5rem;
		border-top: 0.0625rem solid var(--gi-line);
	}

	.field {
		padding-block: 0.875rem 1rem;
		border-bottom: 0.0625rem solid var(--gi-line);
	}

	dt {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1rem;
		align-items: baseline;
	}

	code {
		font-family: var(--gi-mono);
		font-stretch: 87.5%;
	}

	.field-name {
		font-size: 0.9375rem;
		font-weight: 600;
	}

	.field-type {
		color: var(--gi-link);
		font-size: 0.8125rem;
	}

	dd {
		margin-top: 0.375rem;
		color: var(--gi-ink-2);
		text-wrap: pretty;
	}

	a {
		color: var(--gi-link);
		text-decoration-color: color-mix(in oklab, var(--gi-glow) 70%, transparent);
		text-underline-offset: 0.2em;
	}
</style>
