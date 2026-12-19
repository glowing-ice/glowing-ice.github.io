<script>
	/*
	 * The landing page: one screen of whole ice, and the way on. It leaves by breaking up
	 * (break-up.js), which is what it has to show, so it says little itself.
	 */
	import archivo from './(docs)/fonts/archivo-latin.woff2';
	import { hrefOf } from './(docs)/place.js';
	import './(docs)/reset.css';
	import './(docs)/look.css';
</script>

<!-- The name is most of the page, so it shouldn't be drawn in another face first. -->
<svelte:head>
	<link rel="preload" href={archivo} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

<main class="ice landing">
	<h1 class="name">Glowing <span>Ice</span></h1>
	<div class="foot">
		<p class="lead">
			Page transitions for SvelteKit, chosen by rules.
			<span class="moving">Open the guide, and watch how this page leaves.</span>
		</p>
		<p class="actions">
			<a class="action" href={hrefOf('demo')}>See the demo</a>
			<a class="action action--deep" href={hrefOf('guide')}>
				Read the guide
				<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true">
					<path d="M4 12H19M13 6L19 12L13 18" />
				</svg>
			</a>
		</p>
	</div>
</main>

<style>
	/* The ice fills the window, paler at the foot so the small text is easy to read. */
	.landing {
		display: flex;
		flex: 1;
		flex-direction: column;
		justify-content: flex-end;
		gap: 1.5rem;
		min-height: 0;
		overflow: hidden auto;
		padding: 1.25rem var(--gi-edge) 1.75rem;
		background:
			linear-gradient(transparent 62%, color-mix(in oklab, var(--gi-ground) 50%, transparent) 88%),
			url('./ice.webp') center / cover,
			#a5dbe9;
	}

	/* As wide as the window lets it be. */
	.name {
		margin-left: -0.03em;
		font-size: min(13.6vw, 44vh);
		font-stretch: 125%;
		font-weight: 750;
		letter-spacing: -0.035em;
		line-height: 1;
		white-space: nowrap;
	}

	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1.25rem 2rem;
	}

	.lead {
		max-width: 24rem;
		font-size: 1.1875rem;
		line-height: 1.45;
		text-wrap: pretty;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1.5rem;
	}

	.action {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 3rem;
		font-stretch: 112.5%;
		font-weight: 650;
		line-height: 1;
		text-decoration: none;
	}

	.action:hover {
		text-decoration: underline;
		text-underline-offset: 0.3em;
	}

	.action--deep {
		padding-inline: 1.25rem 1.125rem;
		background: var(--gi-deep);
		color: var(--gi-deep-ink);
		clip-path: polygon(0 0, calc(100% - 0.625rem) 0, 100% 0.625rem, 100% 100%, 0 100%);
		transition: background-color 0.15s ease-out;
	}

	.action--deep:hover {
		background: #0c3d4b;
		text-decoration: none;
	}

	/* On the deep panel the glow is the ring with contrast, and the panel is cut, so the ring
	   goes inside it. On the ice, the ink is. */
	.action:focus-visible {
		outline-color: var(--gi-ink);
	}

	.action--deep:focus-visible {
		outline-color: var(--gi-glow);
		outline-offset: -0.3125rem;
	}

	.arrow {
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.25;
		stroke-linecap: square;
		transition: translate 0.2s cubic-bezier(0.16, 1, 0.3, 1);
	}

	.action:hover .arrow {
		translate: 0.1875rem 0;
	}

	/* Upright, the name stands on two lines, and the way on runs the width of the thumb's reach. */
	@media (orientation: portrait) {
		.name {
			font-size: min(19vw, 24vh);
			line-height: 0.95;
		}

		.name span {
			display: block;
		}

		.actions {
			width: 100%;
			justify-content: space-between;
		}
	}

	/* With less motion the page swaps at once, so there is nothing to watch. */
	@media (prefers-reduced-motion: reduce) {
		.moving {
			display: none;
		}

		.arrow {
			transition: none;
		}
	}
</style>
