<script>
	/*
	 * The Rules page's playground. Pick a navigation of the photo journal: the little browser
	 * plays it, and the journal's rules file shows how it was matched. Rules are asked in
	 * order; each condition is checked until one fails; the first rule whose conditions all
	 * hold plays, and the rules after it are never asked.
	 */
	import { checkRule } from '#lib';
	import Choices from '../Choices.svelte';
	import { highlight } from '../highlight.js';
	import Browser from './Browser.svelte';
	import { CASES, JOURNAL } from './journal.js';

	let chosen = $state(CASES[0].id);
	let run = $state(0);

	const picked = $derived(CASES.find((each) => each.id === chosen) ?? CASES[0]);
	const checks = $derived(JOURNAL.map((shown) => checkRule(shown.rule, picked.passage)));
	const winner = $derived(checks.findIndex((list) => list.every((check) => check.holds)));
	const rule = $derived(JOURNAL[winner]?.rule);
	const skipped = $derived(
		JOURNAL.slice(0, Math.max(winner, 0)).map((shown, index) => ({
			name: shown.rule.name,
			field: checks[index].find((check) => check.holds === false)?.field
		}))
	);

	/** @param {number} index */
	const statusOf = (index) =>
		index === winner ? 'plays' : winner === -1 || index < winner ? 'fails' : 'unasked';

	/** @param {number} index */
	const failedAt = (index) => checks[index].find((check) => check.holds === false)?.field;

	/** @param {number} index @param {string | undefined} field */
	const holds = (index, field) => checks[index].find((check) => check.field === field)?.holds;
</script>

{#snippet code(
	/** @type {string} */ text
)}{#each highlight(text) as token, index (index)}{#if token.kind}<span class="tk-{token.kind}">
				{token.text}
			</span>{:else}{token.text}{/if}{/each}{/snippet}

{#snippet line(
	/** @type {string} */ text,
	/** @type {boolean | null | undefined} */ state = undefined
)}
	<div class={['line', state === false && 'line--failed']}>
		{@render mark(state)}<code class="src">{@render code(text)}</code>
	</div>
{/snippet}

{#snippet mark(/** @type {boolean | null | undefined} */ state)}
	<span class="mark" aria-hidden="true">
		{#if state === true}
			<svg class="mark-yes" viewBox="0 0 24 24"><path d="M5 12.5L10 17.5L19 7" /></svg>
		{:else if state === false}
			<svg class="mark-no" viewBox="0 0 24 24"><path d="M7 7L17 17M17 7L7 17" /></svg>
		{/if}
	</span>
{/snippet}

<div class="matcher">
	<div class="play" data-live>
		<Choices
			legend="Pick a navigation"
			name="journal-case"
			options={CASES.map((each) => ({ id: each.id, label: each.label, note: each.how }))}
			bind:value={chosen}
		/>

		<Browser from={picked.passage.from} to={picked.passage.to} {rule} {run} />

		<div class="verdict">
			<p aria-live="polite">
				{#if rule}
					<strong>{rule.name}</strong> plays{#if !rule.transition && !rule.intro && !rule.outro}: it
						has no transition, so the page swaps at once{/if}.
				{:else}
					No rule matches, so the page swaps at once.
				{/if}
				{#if skipped.length}
					<span class="verdict-skipped">
						Asked first:
						{#each skipped as each, index (each.name)}{each.name}, failing at
							<code>{each.field}</code>{index < skipped.length - 1 ? '; ' : '.'}
						{/each}
					</span>
				{/if}
			</p>
			<button class="again" type="button" onclick={() => (run += 1)}>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="M4 12A8 8 0 1 0 6.5 6.2M4 4V9H9" />
				</svg>
				Play again
			</button>
		</div>
	</div>

	<figure class="file">
		<figcaption>src/routes/transitionRules.js</figcaption>
		<!-- The file scrolls sideways on a narrow screen, so it takes keyboard focus. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
		<div class="gi-code file-body" tabindex="0" role="group" aria-label="The journal's rules">
			{@render line(
				"import { compose, raw_fade, raw_fly, raw_scale } from 'glowing-ice/transitions';"
			)}
			{@render line('')}
			{@render line('export default [')}
			{#each JOURNAL as shown, index (shown.rule.name)}
				{@const status = statusOf(index)}
				<div class="rule rule--{status}">
					<div class="line">
						{@render mark(undefined)}<code class="src">{'  {'}</code>
						<span class="tag">
							{#if status === 'plays'}plays{:else if status === 'fails'}fails at {failedAt(
									index
								)}{:else}not asked{/if}
						</span>
					</div>
					{#each shown.lines as [text, field] (text)}
						{@render line(`    ${text}`, field ? holds(index, field) : undefined)}
					{/each}
					{@render line('  },')}
				</div>
			{/each}
			{@render line('];')}
		</div>
	</figure>
</div>

<style>
	.matcher {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 1.5rem;
		margin-block: 2rem 1rem;
	}

	.play {
		display: grid;
		gap: 1rem;
		align-content: start;
	}

	.verdict {
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: start;
		gap: 1rem;
		font-size: 0.9375rem;
		line-height: 1.5;
	}

	.verdict p {
		text-wrap: pretty;
	}

	.verdict-skipped {
		display: block;
		margin-top: 0.25rem;
		color: var(--gi-ink-2);
		font-size: 0.875rem;
	}

	.verdict code {
		font-family: var(--gi-mono);
		font-size: 0.8125em;
		font-stretch: 87.5%;
	}

	.again {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding-inline: 0.75rem 0.875rem;
		border: 0.0625rem solid var(--gi-line);
		color: var(--gi-ink);
		font: inherit;
		font-size: 0.875rem;
		font-stretch: 112.5%;
		font-weight: 650;
		white-space: nowrap;
		cursor: pointer;
		transition: background-color 0.15s ease-out;
	}

	.again:hover {
		background: var(--gi-frost);
	}

	.again svg {
		width: 1rem;
		height: 1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.25;
	}

	/* The rules file: each rule a block, marked as it was asked. */
	.file figcaption {
		margin-bottom: 0.5rem;
		overflow-wrap: anywhere;
		color: var(--gi-ink-2);
		font-family: var(--gi-mono);
		font-size: 0.8125rem;
		font-stretch: 87.5%;
	}

	/* Two classes deep: the shared code panel (.gi-code) sets its own size and width. */
	.file .file-body {
		overflow-x: auto;
		padding: 0.875rem 1rem 1rem 0.5rem;
		font-size: 0.75rem;
		line-height: 1.75;
		clip-path: var(--gi-facet);
	}

	.file-body:focus-visible {
		outline: 0.125rem solid var(--gi-glow);
		outline-offset: -0.375rem;
	}

	.line {
		display: flex;
		align-items: center;
		min-height: 1.75em;
	}

	.src {
		white-space: pre;
	}

	.mark {
		display: inline-grid;
		flex: none;
		place-items: center;
		width: 1.5rem;
	}

	.mark svg {
		width: 0.875rem;
		height: 0.875rem;
		fill: none;
		stroke-width: 3;
		stroke-linecap: square;
	}

	.mark-yes {
		stroke: var(--gi-glow);
	}

	.mark-no {
		stroke: var(--gi-miss);
	}

	.rule {
		transition:
			opacity 0.25s ease-out,
			background-color 0.25s ease-out;
	}

	.rule--plays {
		background: #0d3c4a;
		box-shadow: inset 0 0.0625rem 0 #1d5d70;
	}

	.rule--unasked {
		opacity: 0.45;
	}

	.line--failed {
		color: var(--gi-miss);
	}

	.line--failed :global(span) {
		color: inherit;
	}

	.tag {
		margin-left: 1.25rem;
		font-family: var(--gi-sans);
		font-size: 0.75rem;
		font-stretch: 112.5%;
		font-weight: 650;
		white-space: nowrap;
	}

	.rule--plays .tag {
		color: var(--gi-glow);
	}

	.rule--fails .tag {
		color: var(--gi-miss);
	}

	.rule--unasked .tag {
		color: var(--gi-deep-dim);
	}

	@container (min-width: 52rem) {
		.matcher {
			grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
			gap: 2rem;
		}

		.file .file-body {
			font-size: 0.6875rem;
			font-stretch: 75%;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.rule {
			transition: none;
		}
	}
</style>
