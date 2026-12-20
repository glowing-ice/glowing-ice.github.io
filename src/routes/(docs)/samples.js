/* Code samples for the Glowing Ice docs, kept out of the pages so they read as written. */

/* The guide */

export const INSTALL = `npm install glowing-ice`;

export const BREAK_UP = `{
	fromRouteId: '/',
	outro: { function: breakUp }
}`;

export const LAYOUT = `<script>
	import { PageTransitions } from 'glowing-ice';
	import rules from './transitionRules.js';

	let { children } = $props();
</script>

<PageTransitions {rules}>
	{@render children()}
</PageTransitions>`;

export const RULES = `import { defineRules } from 'glowing-ice';
import { compose, raw_fade, raw_fly } from 'glowing-ice/transitions';

export default defineRules([
	// Tried in order: the first rule that matches wins.
	{
		toRouteId: '/blog/[slug]',
		intro: { function: compose([raw_fly, { y: 24 }], raw_fade) }
	},
	// No conditions, so it matches anything: a fallback, last.
	{ transition: { function: raw_fade, params: { duration: 200 } } }
]);`;

export const NESTED = `<!-- src/routes/docs/+layout.svelte -->
<PageTransitions rules={docsRules} scope="/docs" scroll>
	{@render children()}
</PageTransitions>`;

export const PAPER = `<PageTransitions {rules}>
	<div class="paper">{@render children()}</div>
</PageTransitions>

<style>
	.paper {
		/* As tall as the stage, if the page is shorter. */
		flex: auto;
		background: ivory;
	}
</style>`;

export const WRAPPERS = `<main>
	<PageTransitions {rules} scroll>
		{@render children()}
	</PageTransitions>
</main>

<style>
	/* Needs viewport-fit=cover in app.html. */
	main > :global(.glowing-ice > .glowing-ice-page > .glowing-ice-stage) {
		padding-bottom: env(safe-area-inset-bottom);
	}
</style>`;

export const BACK = `import { defineRules } from 'glowing-ice';
import { compose, raw_fade, raw_fly } from 'glowing-ice/transitions';

export default defineRules([
	// The browser's back button: the page comes from the left.
	{ direction: 'back', transition: { function: compose([raw_fly, { x: -40 }], raw_fade) } },
	// Links, goto and the forward button: from the right.
	{ transition: { function: compose([raw_fly, { x: 40 }], raw_fade) } }
]);`;

export const CUSTOM = `import { expoOut } from 'svelte/easing';

export function thaw(node, { duration = 420, y = 0.75, amount = 6 } = {}) {
	return {
		duration,
		easing: expoOut,
		css: (t, u) =>
			\`opacity: \${t}; transform: translateY(\${u * y}rem); filter: blur(\${u * amount}px)\`
	};
}`;

export const GROW = `import { defineRules } from 'glowing-ice';
import { gi_grow, gi_sink } from 'glowing-ice/transitions';

export default defineRules([
	{
		fromRouteId: '/photos',
		toRouteId: '/photos/[id]',
		intro: { function: gi_grow },
		outro: { function: gi_sink }
	},
	{
		fromRouteId: '/photos/[id]',
		toRouteId: '/photos',
		intro: { function: gi_sink },
		outro: { function: gi_grow }
	}
]);`;

export const GROW_MARKS = `<!-- src/routes/photos/+page.svelte -->
<a href="/photos/{photo.id}">
	<span data-gi-grow-tile={photo.id}><img src={photo.src} alt={photo.alt} /></span>
</a>

<!-- src/routes/photos/[id]/+page.svelte -->
<div data-gi-grow-stage={photo.id}><img src={photo.src} alt={photo.alt} /></div>`;

/* Rules: the photo journal, a piece at a time */

export const ROUTES = `{
	name: 'Open a photo',
	fromRouteId: '/photos',
	toRouteId: '/photos/[id]',
	intro: { function: compose([raw_scale, { start: 0.85 }], raw_fade) },
	outro: { function: raw_fade }
}`;

export const ROUTE_IDS = `// As page.route.id writes them: groups stay in, params stay [named].
toRouteId: '/(app)/photos/[id]'
// A list matches any of its ids.
fromRouteId: ['/photos', '/albums/[slug]']`;

export const TYPES = `{ name: 'Forms swap', withType: 'form' }

// Or a list: links and goto, but not the browser's buttons.
withType: ['link', 'goto']`;

export const CHECKED = `export default defineRules([
	{
		// Did you mean '/photos/[id]'?
		toRouteId: '/photo/[id]',
		intro: {
			function: raw_fade,
			// Did you mean to write 'duration'?
			params: { dration: 400 }
		}
	}
]);`;

export const DIRECTION = `{
	name: 'Back',
	direction: 'back',
	transition: { function: compose([raw_fly, { x: -48 }], raw_fade) }
}`;

export const WHEN = `{
	name: 'Next photo',
	fromRouteId: '/photos/[id]',
	toRouteId: '/photos/[id]',
	when: ({ from, to }) => +to.params.id > +from.params.id,
	intro: { function: raw_fly, params: { x: '100%' } },
	outro: { function: compose([raw_fly, { x: '-30%' }], raw_fade) }
}`;

export const ORDER = `export default defineRules([
	{ name: 'Forms swap', /* … */ },      // the narrowest first
	{ name: 'Open a photo', /* … */ },
	{ name: 'Next photo', /* … */ },
	{ name: 'Previous photo', /* … */ },
	{ name: 'Back', /* … */ },            // broader
	{ name: 'Everything else', /* … */ }  // matches anything: last
]);`;

export const SIDES = `// Both ways: the new page fades in, the old one fades out.
{ transition: { function: raw_fade } }

// Each way its own: the photo grows in while the grid fades.
{
	intro: { function: compose([raw_scale, { start: 0.85 }], raw_fade) },
	outro: { function: raw_fade }
}`;

export const HOOKS = `{
	toRouteId: '/',
	intro: { function: raw_fly, params: { y: '-100%' } },
	// Stack the arriving home page above the page it covers.
	onintrostart: (event) => (event.currentTarget.style.zIndex = '100')
}`;

export const OWN = `{
	name: 'Next photo',              // Glowing Ice leaves it alone…
	how: 'In from the right',        // …and this too
	/* … */
}

// …so your code can read them: a debug panel, analytics, tests.
const rule = matchRule(rules, passageOf(navigation));
console.log(rule?.name);`;

export const RAW = `// The new page slides in over the old one, which moves aside and dims.
{
	intro: { function: raw_fly, params: { x: '100%' } },
	outro: { function: compose([raw_fly, { x: '-30%' }], [raw_fade, { opacity: 0.5 }]) }
}

// The new page fades in on top, and the old one stays fully visible.
{
	intro: { function: raw_fade },
	outro: { function: raw_fade, params: { opacity: 1 } }
}`;

export const RAW_OVER = `{
	intro: { function: raw_fade },
	outro: { function: raw_fade, params: { opacity: 1 } }
}`;

export const COMPOSE = `<script>
	import { compose, raw_fly, raw_scale } from 'glowing-ice/transitions';

	const leave = compose([raw_fly, { x: '-30%' }], [raw_scale, { start: 0.7 }]);
</script>

<div out:leave={{ duration: 400 }}>…</div>`;

export const TWO_BOXES = `{#key view}
	<!-- Plays the way out. It doesn't move while the page arrives. -->
	<div out:fly={{ x: '-30%', opacity: 0.5 }}>
		<!-- Plays the way in. -->
		<div in:fade>…</div>
	</div>
{/key}`;

/* Scope */

export const SCOPE = `<!-- src/routes/(app)/docs/+layout.svelte -->
<script>
	import { PageTransitions } from 'glowing-ice';
	import docsRules from './docsRules.js';

	let { children } = $props();
</script>

<nav><!-- stays put: it is outside the stage --></nav>

<PageTransitions rules={docsRules} scope="/(app)/docs">
	{@render children()}
</PageTransitions>`;

export const SCOPE_RULE = `import { defineRules, within } from 'glowing-ice';
import { raw_fade } from 'glowing-ice/transitions';

const DOCS = '/(app)/docs';

export default defineRules([
	// Into or out of the docs: they play inside; out here, just a fade.
	{
		when: ({ from, to }) => within(from?.route.id, DOCS) || within(to?.route.id, DOCS),
		transition: { function: raw_fade, params: { duration: 250 } }
	},
	/* … */
]);`;

/* Scroll */

export const SCROLL = `<!-- src/routes/+layout.svelte -->
<div class="app">
	<nav>…</nav>
	<main>
		<PageTransitions {rules} scroll>
			{@render children()}
		</PageTransitions>
	</main>
</div>

<style>
	/* The app is exactly the window's height; main takes what the nav leaves. */
	.app {
		display: flex;
		flex-direction: column;
		height: 100dvh;
	}

	main {
		position: relative;
		flex: 1;
		min-height: 0;
	}
</style>`;

export const SCROLL_LISTEN = `// The document no longer scrolls; the page's stage does.
const stage = node.closest('.glowing-ice-stage');
stage.addEventListener('scroll', onScroll, { passive: true });`;
