<script>
	/*
	 * The field: five forms of sea ice, smallest first, each a tile. On wide screens the
	 * tiles stand in a row and grow taller left to right, as the ice does. A tile's drawing
	 * is marked `data-gi-grow-tile`, for its page to grow out of (`grow`).
	 */
	import IceArt from '../IceArt.svelte';
	import { hrefOf } from '../place.js';
	import { STAGES } from './stages.js';
</script>

<article class="field">
	<header class="field-head">
		<h1 class="gi-title">Five forms of sea ice</h1>
		<p class="gi-lead">
			Smallest first. Open one, step through the rest, and come back with the browser's back button.
		</p>
	</header>

	<ol class="tiles">
		{#each STAGES as stage (stage.slug)}
			<li class="tile-slot">
				<a class="tile" href={hrefOf(`demo/${stage.slug}`)}>
					<span class="tile-art" data-gi-grow-tile={stage.slug}><IceArt kind={stage.kind} /></span>
					<span class="tile-text">
						<span class="tile-name">{stage.name}</span>
						<span class="tile-size">{stage.size}</span>
					</span>
				</a>
			</li>
		{/each}
	</ol>
</article>

<style>
	.field {
		container-type: inline-size;
		flex: 1;
		padding: 2rem var(--gi-edge) 1.5rem;
		background: var(--gi-ground);
	}

	/*
	 * Room below the tiles, 3.5rem, only while the field scrolls: a scroll timeline runs
	 * only while its scroller overflows, so a field that fits never scrolls for empty
	 * space. Where scroll timelines are missing, the room is 1.5rem.
	 */
	@supports (animation-timeline: scroll()) {
		.field {
			padding-bottom: 0;
			animation: room-below linear both;
			animation-timeline: scroll(nearest);
		}
	}

	@keyframes room-below {
		from,
		to {
			padding-bottom: 3.5rem;
		}
	}

	.field-head {
		max-width: 40rem;
	}

	.tiles {
		display: grid;
		gap: 0.75rem;
		margin-top: 1.75rem;
	}

	.tile {
		display: flex;
		flex-direction: column;
		height: 100%;
		background: var(--gi-deep);
		color: var(--gi-deep-ink);
		text-decoration: none;
		clip-path: var(--gi-facet);
	}

	.tile-art {
		display: block;
		overflow: hidden;
		aspect-ratio: 2 / 1;
	}

	.tile-art :global(.ice-art) {
		transition: scale 0.6s cubic-bezier(0.16, 1, 0.3, 1);
	}

	.tile-text {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.25rem 0.75rem;
		padding: 0.75rem 1rem 0.875rem;
	}

	.tile-name {
		color: #ffffff;
		font-size: 1.375rem;
		font-stretch: 125%;
		font-weight: 700;
		letter-spacing: -0.01em;
		line-height: 1.1;
	}

	.tile-size {
		color: var(--gi-deep-dim);
		font-family: var(--gi-mono);
		font-size: 0.75rem;
		font-stretch: 87.5%;
		white-space: nowrap;
	}

	.tile:hover .tile-art :global(.ice-art) {
		scale: 1.05;
	}

	.tile:hover .tile-size {
		color: var(--gi-deep-ink);
	}

	/* The tile is cut at its corner, so its ring goes inside it. */
	.tile:focus-visible {
		outline-color: var(--gi-glow);
		outline-offset: -0.3125rem;
	}

	/* Two across; the floe, the largest, takes the whole last row. */
	@container (min-width: 34rem) {
		.tiles {
			grid-template-columns: 1fr 1fr;
		}

		.tile-slot:last-child {
			grid-column: 1 / -1;
		}

		.tile-art {
			aspect-ratio: 4 / 3;
		}

		.tile-slot:last-child .tile-art {
			aspect-ratio: 8 / 3;
		}
	}

	/* In a row, standing on one line, each taller than the last. */
	@container (min-width: 50rem) {
		.tiles {
			grid-template-columns: repeat(5, minmax(0, 1fr));
			align-items: end;
		}

		.tile-slot:last-child {
			grid-column: auto;
		}

		.tile-art,
		.tile-slot:last-child .tile-art {
			aspect-ratio: auto;
			height: var(--art-height);
		}

		.tile-slot:nth-child(1) {
			--art-height: 7rem;
		}

		.tile-slot:nth-child(2) {
			--art-height: 8.5rem;
		}

		.tile-slot:nth-child(3) {
			--art-height: 10rem;
		}

		.tile-slot:nth-child(4) {
			--art-height: 11.5rem;
		}

		.tile-slot:nth-child(5) {
			--art-height: 13rem;
		}

		.tile-text {
			flex-direction: column;
			align-items: start;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tile-art :global(.ice-art) {
			transition: none;
		}
	}
</style>
