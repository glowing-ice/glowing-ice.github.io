<script>
	/*
	 * Scroll: why pages jump when a router scrolls between them, shown side by side, then how
	 * to let each page scroll on its own stage, and what changes when it does. The page is its own
	 * example: long, on a stage of its own, and its last link leaves from where it was read.
	 */
	import Code from '../Code.svelte';
	import { hrefOf } from '../place.js';
	import { SCROLL, SCROLL_LISTEN } from '../samples.js';
	import ScrollLab from './ScrollLab.svelte';
</script>

<article class="gi-page">
	<header class="gi-measure">
		<h1 class="gi-title">Scroll</h1>
		<p class="gi-lead">
			While two pages pass, they share the screen, and each has its own place on it: the page you
			leave goes from where you were, and the page you reach starts at its top.
		</p>
	</header>

	<div class="wide">
		<p class="lab-intro gi-measure">
			The same two pages and the same transition, without Glowing Ice and with it. Scroll both
			windows down, then open the entry.
		</p>
		<ScrollLab />
	</div>

	<div class="gi-measure gi-prose">
		<h2>Why pages jump</h2>
		<p>
			When the document scrolls, there is one scroll position for the whole screen, and both pages
			stand in it. After a navigation SvelteKit scrolls to the top, as a new page should start; but
			the old page is still on screen, fading out, and it jumps to its top too. Skip the scroll, and
			the new page arrives as far down as the old one was read.
		</p>
		<p>
			Neither is right, because the two pages want different places. So
			<code>PageTransitions</code> lets SvelteKit scroll, and moves the old page by as much the other
			way: it stays where it was on screen till it has gone. There is nothing to turn on.
		</p>

		<h2>A stage of its own</h2>
		<p>
			When the document scrolls, all of it does: a bar above the pages goes out of sight with them,
			and is back at once when the next page starts at its top. With <code>scroll</code>, each page
			scrolls on a stage of its own, and the layout around them stays still, as in an app.
		</p>
		<p>
			Add <code>scroll</code>, and give <code>PageTransitions</code> a height to fill: the layout around
			it is exactly as tall as the window, and the instance takes what is left. The document no longer
			scrolls; the page's stage does.
		</p>
		<Code file="src/routes/+layout.svelte" code={SCROLL} />
		<p>
			In a nested layout, the height has to get there. Every <code>PageTransitions</code> further
			out passes it on, and so must the elements of your own layouts in between:
			<code>height: 100%</code> on the nested layout's outermost element does it.
		</p>
		<p>
			Or leave <code>scroll</code> off the nested one. The whole nested layout then scrolls on the
			stage further out, its own bar and footer too. That stage goes to its top when a link changes
			the page in there, and back and forward return it to where it was. A link with
			<code>data-sveltekit-reset="false"</code> leaves it where it is.
		</p>

		<h2>Back and forward come back to where you were</h2>
		<p>
			Each stage remembers how far down its page was when you left it, for each step of the history:
			two visits to one page keep a place each, and so does a step to a
			<code>#heading</code> on the page. The record lasts as long as the tab, through a reload. Go back
			or forward, and the stage scrolls back to the same place before the page comes in, so a transition
			that measures the page sees it where it will stand. A link to a page you have seen before starts
			at the top, as a link should.
		</p>
		<p>
			Browsers without the Navigation API (Safari before 26.2, Firefox before 147) keep the places
			with SvelteKit's <code>snapshot</code> instead. Until SvelteKit takes two changes, that leaves
			two gaps there: a transition that measures the page coming back, as <code>gi_grow</code> does,
			sees it at its top (<a href="https://github.com/sveltejs/kit/pull/18068">#18068</a>), and a
			step back across a <code>#heading</code> doesn't return to its place (<a
				href="https://github.com/sveltejs/kit/pull/18046"
			>
				#18046
			</a>).
		</p>
		<p>
			Try it here: scroll a little way down this page, open the <a href={hrefOf('demo')}> demo </a>,
			then press the browser's back button.
		</p>

		<h2>What changes when the stage scrolls</h2>
		<ul>
			<li>
				The window no longer scrolls, so <code>window.scrollY</code> stays at 0 and the window's
				<code>scroll</code> event never fires. Listen on the page's stage instead:
				<Code code={SCROLL_LISTEN} />
			</li>
			<li>
				A <code>position: sticky</code> header sticks to the top of its stage, which is the top of the
				page's area: usually what you want.
			</li>
			<li>
				A link to <code>#a-heading</code> still scrolls the heading into view, inside the stage.
			</li>
			<li>
				Phone browsers hide their toolbars as the document scrolls. A stage that scrolls doesn't
				move them, so they stay on screen.
			</li>
			<li>
				Without <code>scroll</code>, Glowing Ice leaves scrolling to the document and to SvelteKit.
				It only holds the page that is leaving.
			</li>
		</ul>

		<h2>This page is the example</h2>
		<p>
			It stands on a stage of its own, inside the docs' <code>PageTransitions</code>, which has
			<code>scroll</code>. You have read it to the end; follow the link below, and it leaves from
			right here, while the next page starts at its top.
		</p>
		<p class="onward">
			<a class="onward-link" href={hrefOf('demo')}>
				On to the demo<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="M4 12H19M13 6L19 12L13 18" />
				</svg>
			</a>
		</p>
	</div>
</article>

<style>
	.wide {
		max-width: 60rem;
		margin-inline: auto;
	}

	.lab-intro {
		margin-top: 2rem;
		margin-bottom: -0.75rem;
		font-size: 1.0625rem;
		text-wrap: pretty;
	}

	.onward {
		margin-top: 1.5rem;
	}

	.gi-prose .onward-link {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 3rem;
		padding-inline: 1.25rem 1.125rem;
		background: var(--gi-deep);
		color: var(--gi-deep-ink);
		font-size: 1rem;
		font-stretch: 112.5%;
		font-weight: 650;
		line-height: 1;
		text-decoration: none;
		clip-path: polygon(0 0, calc(100% - 0.625rem) 0, 100% 0.625rem, 100% 100%, 0 100%);
		transition: background-color 0.15s ease-out;
	}

	.gi-prose .onward-link:hover {
		background: #0c3d4b;
	}

	/* On the deep panel the glow is the ring with contrast. */
	.gi-prose .onward-link:focus-visible {
		outline-color: var(--gi-glow);
		outline-offset: -0.3125rem;
	}

	.onward-link svg {
		width: 1.25rem;
		height: 1.25rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.25;
		stroke-linecap: square;
	}
</style>
