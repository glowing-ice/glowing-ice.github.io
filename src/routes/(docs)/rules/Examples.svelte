<script>
	/*
	 * A few of the journal's navigations and the rule each one plays, worked out by the
	 * real matcher, with a word on why where it isn't plain.
	 */
	import { matchRule } from '#lib';
	import { RULES, caseOf } from './journal.js';

	/** @type {{ cases: { id: string, why?: string }[] }} */
	let { cases } = $props();

	const rows = $derived(
		cases.map(({ id, why }) => ({ ...caseOf(id), why, rule: matchRule(RULES, caseOf(id).passage) }))
	);
</script>

<table class="examples">
	<thead>
		<tr>
			<th scope="col">Navigation</th>
			<th scope="col">Plays</th>
		</tr>
	</thead>
	<tbody>
		{#each rows as row (row.id)}
			<tr>
				<td>
					{row.label} <span class="how">{row.how}</span>
				</td>
				<td>
					<strong>{row.rule?.name ?? 'Nothing'}</strong>
					{#if row.why}<span class="why">{row.why}</span>{/if}
				</td>
			</tr>
		{/each}
	</tbody>
</table>

<style>
	.examples {
		width: 100%;
		margin-block: 1rem 1.5rem;
		border-collapse: collapse;
		font-size: 0.9375rem;
		line-height: 1.45;
	}

	th {
		padding-bottom: 0.375rem;
		color: var(--gi-ink-2);
		font-size: 0.8125rem;
		font-stretch: 112.5%;
		font-weight: 650;
		text-align: left;
	}

	td {
		padding-block: 0.625rem;
		border-top: 0.0625rem solid var(--gi-line);
		vertical-align: top;
	}

	tbody tr:last-child td {
		border-bottom: 0.0625rem solid var(--gi-line);
	}

	td:first-child {
		width: 55%;
		padding-right: 1rem;
	}

	.how {
		color: var(--gi-ink-2);
		font-family: var(--gi-mono);
		font-size: 0.6875rem;
		font-stretch: 87.5%;
		white-space: nowrap;
	}

	strong {
		font-weight: 650;
	}

	.why {
		display: block;
		color: var(--gi-ink-2);
		font-size: 0.875rem;
		text-wrap: pretty;
	}
</style>
