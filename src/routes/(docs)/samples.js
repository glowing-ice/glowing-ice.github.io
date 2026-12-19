/* Code samples for the Glowing Ice docs, kept out of the pages so they read as written. */

/* The guide */

export const INSTALL = `npm install glowing-ice@next`;

export const BREAK_UP = `{
	fromRouteId: '/',
	intro: { function: scale, params: { start: 0.94, opacity: 1 } },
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
import { fade, fly } from 'svelte/transition';

export default defineRules([
	// Tried in order: the first rule that matches wins.
	{
		toRouteId: '/blog/[slug]',
		intro: { function: fly, params: { y: 24, duration: 300 } }
	},
	// No conditions, so it matches anything: a fallback, last.
	{ transition: { function: fade, params: { duration: 200 } } }
]);`;

export const NESTED = `<!-- src/routes/docs/+layout.svelte -->
<PageTransitions rules={docsRules} scope="/docs" scroll>
	{@render children()}
</PageTransitions>`;

export const BACK = `import { defineRules } from 'glowing-ice';
import { fly } from 'svelte/transition';

export default defineRules([
	// The browser's back button: the page comes from the left.
	{ direction: 'back', transition: { function: fly, params: { x: -40 } } },
	// Links, goto and the forward button: from the right.
	{ transition: { function: fly, params: { x: 40 } } }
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
import { grow, sink } from 'glowing-ice/transitions';

export default defineRules([
	{
		fromRouteId: '/photos',
		toRouteId: '/photos/[id]',
		intro: { function: grow },
		outro: { function: sink }
	},
	{
		fromRouteId: '/photos/[id]',
		toRouteId: '/photos',
		intro: { function: sink },
		outro: { function: grow }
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
	intro: { function: scale, params: { start: 0.85, duration: 400 } },
	outro: { function: fade, params: { duration: 400 } }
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
			function: fade,
			// Did you mean to write 'duration'?
			params: { dration: 400 }
		}
	}
]);`;

export const DIRECTION = `{
	name: 'Back',
	direction: 'back',
	transition: { function: fly, params: { x: -48 } }
}`;

export const WHEN = `{
	name: 'Next photo',
	fromRouteId: '/photos/[id]',
	toRouteId: '/photos/[id]',
	when: ({ from, to }) => +to.params.id > +from.params.id,
	intro: { function: fly, params: { x: '100%', opacity: 1 } },
	outro: { function: fly, params: { x: '-30%' } }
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
{ transition: { function: fade } }

// Each way its own: the photo grows in while the grid fades.
{
	intro: { function: scale, params: { start: 0.85, duration: 400 } },
	outro: { function: fade, params: { duration: 400 } }
}`;

export const HOOKS = `{
	toRouteId: '/',
	intro: { function: fly, params: { y: '-100%', opacity: 1 } },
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

export const TWO_BOXES = `{#key view}
	<!-- Leaves by this box, which is at rest whatever the one inside it does… -->
	<div out:fly={{ x: '-30%', opacity: 0.5 }}>
		<!-- …and arrives on this one. -->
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

export const SCOPE_RULE = `import { fade } from 'svelte/transition';
import { defineRules, within } from 'glowing-ice';

const DOCS = '/(app)/docs';

export default defineRules([
	// Into or out of the docs: they play inside; out here, just a fade.
	{
		when: ({ from, to }) => within(from?.route.id, DOCS) || within(to?.route.id, DOCS),
		transition: { function: fade, params: { duration: 250 } }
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
