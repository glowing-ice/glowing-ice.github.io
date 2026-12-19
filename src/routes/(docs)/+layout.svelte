<script>
	/*
	 * The Glowing Ice docs: a guide, rules by example, scope, scroll, transitions and a demo, in a look of
	 * their own (look.css). They bring what they need (type, a reset, titles for the head in
	 * metadata.js), so they can stand in any app as tall as its window.
	 *
	 * The docs animate their own pages with a nested PageTransitions: its `scope` is this
	 * layout's route id, so an instance around the docs leaves navigations in here to it,
	 * and the bar below stays put while pages pass.
	 */
	import { page } from '$app/state';
	import { PageTransitions, within } from '#lib';
	import docsRules from './docsRules.js';
	import { DOCS, hrefOf } from './place.js';
	import SoundButton from './SoundButton.svelte';
	import './reset.css';
	import './look.css';

	let { children } = $props();

	const sections = [
		{ label: 'Guide', href: hrefOf('guide'), route: `${DOCS}/guide` },
		{ label: 'Rules', href: hrefOf('rules'), route: `${DOCS}/rules` },
		{ label: 'Scope', href: hrefOf('scope'), route: `${DOCS}/scope` },
		{ label: 'Scroll', href: hrefOf('scroll'), route: `${DOCS}/scroll` },
		{ label: 'Transitions', href: hrefOf('transitions'), route: `${DOCS}/transitions` },
		{ label: 'Demo', href: hrefOf('demo'), route: `${DOCS}/demo` }
	];

	/** @param {{ route: string }} section */
	const current = (section) => (within(page.route.id, section.route) ? 'page' : undefined);
</script>

<div class="ice">
	<header class="ice-bar">
		<a class="ice-mark" href={hrefOf()}>Glowing Ice</a>
		<nav aria-label="Glowing Ice">
			<ul class="ice-sections">
				{#each sections as section (section.href)}
					<li>
						<a class="ice-section" href={section.href} aria-current={current(section)}>
							{section.label}
						</a>
					</li>
				{/each}
			</ul>
		</nav>
		<SoundButton />
	</header>

	<div class="ice-stage">
		<PageTransitions rules={docsRules} scope={DOCS} scroll>
			{@render children()}
		</PageTransitions>
	</div>
</div>

<style>
	.ice {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		height: 100%;
		scrollbar-color: var(--gi-line) var(--gi-ground);
	}

	/* Code on deep ice, highlighted (highlight.js): comments recede, strings and tags
	   glow, keywords stand out, object keys tint. */
	.ice :global(.gi-code) {
		background: var(--gi-deep);
		color: var(--gi-deep-ink);
		font-family: var(--gi-mono);
		font-size: 0.8125rem;
		font-stretch: 87.5%;
		line-height: 1.7;
		tab-size: 2;
		scrollbar-color: var(--gi-deep-dim) var(--gi-deep);
	}

	.ice :global(.gi-code ::selection) {
		background: var(--gi-glow);
		color: var(--gi-deep);
	}

	.ice :global(.tk-comment) {
		color: var(--gi-deep-dim);
	}

	.ice :global(:is(.tk-string, .tk-tag, .tk-number)) {
		color: #74dbf0;
	}

	.ice :global(.tk-keyword) {
		color: #ffffff;
		font-weight: 600;
	}

	.ice :global(.tk-key) {
		color: #b3e2ee;
	}

	/* The bar: the mark, which leads back to the landing page, and the sections. Along the top
	   on landscape screens; on a portrait screen it moves to the bottom, within thumb reach, and
	   drops the mark, which the guide then has above its title. */
	.ice-bar {
		display: flex;
		align-items: stretch;
		gap: 0.5rem;
		height: 3.25rem;
		padding-inline: var(--gi-edge);
		border-bottom: 0.0625rem solid var(--gi-line);
		background: var(--gi-ground);
	}

	.ice-mark {
		display: grid;
		place-items: center;
		font-size: 1.125rem;
		font-stretch: 125%;
		font-weight: 700;
		letter-spacing: -0.01em;
		line-height: 1;
		text-decoration: none;
		white-space: nowrap;
	}

	.ice-mark:focus-visible {
		outline-offset: -0.375rem;
	}

	nav {
		margin-left: auto;
	}

	.ice-sections {
		display: flex;
		height: 100%;
	}

	.ice-sections li {
		display: flex;
	}

	.ice-section {
		position: relative;
		display: grid;
		place-items: center;
		padding-inline: 1rem;
		color: var(--gi-ink-2);
		font-size: 1rem;
		font-stretch: 112.5%;
		font-weight: 600;
		line-height: 1;
		text-decoration: none;
		transition: color 0.15s ease-out;
	}

	/* The current section glows along the bar's edge; a hovered one shows the line. */
	.ice-section::after {
		position: absolute;
		inset-inline: 1rem;
		bottom: -0.0625rem;
		height: 0.1875rem;
		background: transparent;
		content: '';
		transition: background-color 0.15s ease-out;
	}

	.ice-section:hover {
		color: var(--gi-ink);
	}

	.ice-section:hover::after {
		background: var(--gi-line);
	}

	.ice-section[aria-current] {
		color: var(--gi-ink);
	}

	.ice-section[aria-current]::after {
		background: var(--gi-glow);
	}

	.ice-section:focus-visible {
		outline-offset: -0.375rem;
	}

	.ice-stage {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		overflow: hidden;
	}

	/*
	 * Reading: the pages' shared type. Fixed rem sizes only, stepping at container widths
	 * (rem is an angular unit, set per device tier: app.css). Text runs in a 40rem measure.
	 */
	.ice :global(.gi-page) {
		container-type: inline-size;
		padding: 2.25rem var(--gi-edge) 4.5rem;
	}

	.ice :global(.gi-measure) {
		max-width: 40rem;
		margin-inline: auto;
	}

	.ice :global(.gi-title) {
		font-size: 2.25rem;
		font-stretch: 125%;
		font-weight: 650;
		letter-spacing: -0.02em;
		line-height: 1.05;
		text-wrap: balance;
	}

	.ice :global(.gi-lead) {
		margin-top: 1rem;
		color: var(--gi-ink-2);
		font-size: 1.1875rem;
		line-height: 1.5;
		text-wrap: pretty;
	}

	.ice :global(.gi-prose h2) {
		margin-top: 3rem;
		margin-bottom: 0.75rem;
		font-size: 1.5rem;
		font-stretch: 112.5%;
		font-weight: 650;
		letter-spacing: -0.01em;
		line-height: 1.2;
		text-wrap: balance;
	}

	.ice :global(.gi-prose h3) {
		margin-top: 2rem;
		margin-bottom: 0.5rem;
		font-size: 1.125rem;
		font-weight: 650;
		line-height: 1.3;
	}

	.ice :global(.gi-prose p),
	.ice :global(.gi-prose li) {
		min-width: 0;
		text-wrap: pretty;
	}

	.ice :global(.gi-prose p + p) {
		margin-top: 0.875rem;
	}

	.ice :global(.gi-prose ul),
	.ice :global(.gi-prose ol) {
		display: grid;
		gap: 0.625rem;
		margin-block: 1rem;
		padding-left: 1.375rem;
	}

	.ice :global(.gi-prose ul) {
		list-style: square;
	}

	.ice :global(.gi-prose ol) {
		list-style: decimal;
	}

	.ice :global(.gi-prose li::marker) {
		color: var(--gi-glow);
		font-weight: 700;
	}

	.ice :global(.gi-prose a) {
		color: var(--gi-link);
		text-decoration-color: color-mix(in oklab, var(--gi-glow) 70%, transparent);
		text-decoration-thickness: 0.0625rem;
		text-underline-offset: 0.2em;
		transition: text-decoration-thickness 0.12s ease-out;
	}

	.ice :global(.gi-prose a:hover) {
		text-decoration-thickness: 0.125rem;
	}

	/* Inline code; :where keeps it easy for a page to restyle its own. */
	.ice :global(:where(.gi-prose :not(pre), .gi-lead) > code) {
		padding: 0.0625rem 0.3125rem;
		background: var(--gi-frost);
		font-family: var(--gi-mono);
		font-size: 0.8125em;
		font-stretch: 87.5%;
		overflow-wrap: break-word;
	}

	@container (min-width: 34rem) {
		.ice :global(.gi-title) {
			font-size: 3rem;
		}
	}

	@media (orientation: portrait) {
		.ice-bar {
			order: 1;
			gap: 0;
			height: 3.5rem;
			padding-inline: 0;
			border-top: 0.0625rem solid var(--gi-line);
			border-bottom: 0;
		}

		.ice-mark {
			display: none;
		}

		nav,
		.ice-sections,
		.ice-sections li {
			flex: 1;
		}

		.ice-section {
			flex: 1;
			/* They share what room there is; this is what is left between them on the smallest. */
			padding-inline: 0.125rem;
			font-size: 0.9375rem;
			font-stretch: 100%;
		}

		.ice-section::after {
			inset-inline: 0.5rem;
			top: -0.0625rem;
			bottom: auto;
		}
	}

	/* The names don't fit a small phone at their normal width, so they get a narrower one. */
	@media (orientation: portrait) and (max-width: 23rem) {
		.ice-section {
			font-stretch: 80%;
		}
	}
</style>
