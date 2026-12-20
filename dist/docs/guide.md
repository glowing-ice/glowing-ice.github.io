# Glowing Ice — Guide: Set Up Page Transitions in SvelteKit

Put `PageTransitions` around a layout and list your rules. The page you leave and the page you reach share the screen for one transition, and your rules say which one plays.

If you came from the landing page, you saw it break up over this one. That is a single rule, with [a transition of this site's own](#your-own):

`src/routes/siteRules.js`:

```js
{
	fromRouteId: '/',
	outro: { function: breakUp }
}
```

## Install

It needs SvelteKit 3 and Svelte 5. In some older browsers, `scroll` has [two limits](scroll.md) until SvelteKit takes two changes.

```bash
npm install glowing-ice
```

## Wrap a layout

Put `PageTransitions` around a layout's children. Whenever a navigation changes the page under that layout, the old page and the new one pass on a shared stage.

`src/routes/+layout.svelte`:

```svelte
<script>
	import { PageTransitions } from 'glowing-ice';
	import rules from './transitionRules.js';

	let { children } = $props();
</script>

<PageTransitions {rules}>
	{@render children()}
</PageTransitions>
```

Then list your rules. A rule names the navigations it is for and the transition to play. They are tried in order and the first that matches wins; a rule with no conditions matches anything, so it goes last, as a fallback. A navigation no rule matches swaps the page at once.

`src/routes/transitionRules.js`:

```js
import { defineRules } from 'glowing-ice';
import { compose, raw_fade, raw_fly } from 'glowing-ice/transitions';

export default defineRules([
	// Tried in order: the first rule that matches wins.
	{
		toRouteId: '/blog/[slug]',
		intro: { function: compose([raw_fly, { y: 24 }], raw_fade) }
	},
	// No conditions, so it matches anything: a fallback, last.
	{ transition: { function: raw_fade, params: { duration: 200 } } }
]);
```

`defineRules` returns the list as it is. It is there for your editor, which can then offer your app's route ids and each transition's params, and [find a mistake in them](rules.md#checked).

[Rules](rules.md) takes one app's rules apart, a condition at a time, with a matcher to try them on.

## Nested layouts

A layout further down can run a `PageTransitions` of its own, with its own rules. Give it `scope`, the route id of its layout, and the instances above leave every navigation inside that layout to it, so the layout's own chrome stays put while its pages pass.

```svelte
<!-- src/routes/docs/+layout.svelte -->
<PageTransitions rules={docsRules} scope="/docs" scroll>
	{@render children()}
</PageTransitions>
```

[Scope](scope.md) maps an app that nests four, and shows which one plays which navigation.

## What it adds to your layout <a id="layout"></a>

Say your layout has a footer after `PageTransitions`. It stands right below the page, however long the page is, as it would without Glowing Ice. When you follow a link, the footer moves at once to where the new page ends, and the old page goes out over it, at the size it had. A nested layout can have a footer of its own, and that works the same way.

Each `PageTransitions` adds three elements: `.glowing-ice`, in it a `.glowing-ice-page` for each page, and in that a `.glowing-ice-stage`. The stage holds what your layout renders: a page, or a nested layout. A few things are different in there:

- **Auto margins make a page narrow.** The stage is a flex column. If a page's outermost element has `max-width: 40rem; margin: 0 auto`, it gets only as wide as its text. Add `width: 100%`.
- **Margins add up.** If a page starts with two paragraphs, each with a margin of 20px, they stand 40px apart, not 20. Inside an element of the page's own, margins collapse as usual.
- **A fixed height holds the page too.** In a layout with `height: 100dvh`, a long page runs on over the footer, and an element in it can come out shorter than the height you gave it. Use `min-height: 100dvh`, or let each page [scroll on its own stage](scroll.md).
- **A fixed bar can jump.** Say a page has a bar with `position: fixed; bottom: 0`. While a transition moves or blurs the page, the browser puts the bar at the bottom of the page, not of the screen. Put such a bar in your layout, outside `PageTransitions`.

Say the background is on `<body>`. There is only one of it, behind both pages, so while they pass, the text of one shows through the other. Put the background on an element of your own inside `PageTransitions`, and each page brings its own:

`src/routes/+layout.svelte`:

```svelte
<PageTransitions {rules}>
	<div class="paper">{@render children()}</div>
</PageTransitions>

<style>
	.paper {
		/* As tall as the stage, if the page is shorter. */
		flex: auto;
		background: ivory;
	}
</style>
```

Don't put it on `.glowing-ice-page`. That element stands still while its page comes in, so the background would be there before the page.

## Style what it adds <a id="wrappers"></a>

You can style the three elements in your own CSS. Say each page scrolls on its stage, and on an iPhone the last line ends up under the bar at the bottom of the screen. Give the stage some room there:

`src/routes/+layout.svelte`:

```svelte
<main>
	<PageTransitions {rules} scroll>
		{@render children()}
	</PageTransitions>
</main>

<style>
	/* Needs viewport-fit=cover in app.html. */
	main > :global(.glowing-ice > .glowing-ice-page > .glowing-ice-stage) {
		padding-bottom: env(safe-area-inset-bottom);
	}
</style>
```

Every `PageTransitions` has the same classes, in nested layouts too. A rule for `.glowing-ice-stage` alone styles all of them, so the padding would be there once for each layout, one inside the other. The rule above starts at this layout's own `main` and goes down one element at a time, so it is for this one only.

There are two more names to style by:

- `.glowing-ice-page--leaving` is on a `.glowing-ice-page` while its page goes out.
- `--gi-middle` is how far down a page the middle of what's on screen is. A page scales about that point. To turn pages like a door, set `transform-origin: left var(--gi-middle)` on both `.glowing-ice-page` and `.glowing-ice-stage`.

## Pages that scroll

While two pages pass, they share the screen, but not their places: the old one leaves from where you were, and the new one starts at its top. When the document scrolls, that needs nothing from you. With `scroll`, each page scrolls on a stage of its own instead, so the layout around it stays still, and back and forward return each to where it was. The stage needs a height to fill, so the layout around it is as tall as the window. [Scroll](scroll.md) shows why it matters, side by side.

## Back and forward

The browser's back and forward buttons are `'popstate'` navigations, and a rule can ask for one by `direction`: `'back'` for the back button, `'forward'` for everything else. A pair of rules plays a passage one way going forward and the other way coming back.

```js
import { defineRules } from 'glowing-ice';
import { compose, raw_fade, raw_fly } from 'glowing-ice/transitions';

export default defineRules([
	// The browser's back button: the page comes from the left.
	{ direction: 'back', transition: { function: compose([raw_fly, { x: -40 }], raw_fade) } },
	// Links, goto and the forward button: from the right.
	{ transition: { function: compose([raw_fly, { x: 40 }], raw_fade) } }
]);
```

A swipe back or forward on a phone or a trackpad is often animated by the browser itself, which slides the pages for you. Glowing Ice doesn't play the move a second time: after such a swipe the page swaps at once, as it does for less motion, and the rules' hooks still run.

When route ids are not enough, a rule can test the navigation itself with `when`: the demo's five forms of ice share one route, and slide left or right by comparing their order.

## Transitions it comes with <a id="transitions"></a>

Seven come from `glowing-ice/transitions`, apart from the component, so an app that doesn't use them doesn't load them. Each also takes `delay`, `duration` and `easing`.

- `raw_fly` (`{ x?, y? }`): Moves a page. Going out, it ends at the values you give. Coming in, it starts from them. x and y are in px, or a string with a unit. '100%' is the page's own width or height, which for a long page is several screens. '120dvh' takes it just off the screen, also on an iPhone, where the page shows behind Safari's toolbar too.
- `raw_scale` (`{ start? }`): Resizes a page, to or from start (0). 1 is its full size. It shrinks towards the middle of what is on screen of the page.
- `raw_fade` (`{ opacity? }`): Fades a page, to or from opacity (0). With opacity: 1, a page going out stays fully visible while another comes in on top.
- `raw_blur` (`{ amount? }`): Blurs a page, to or from amount, in px (5).
- `gi_thaw` (`{ y?, amount? }`): A page comes in from a blur and a small drift, and leaves the same way. y is the drift in rem (0.75), amount the blur in px (6).
- `gi_grow` (`{ cut?, reveal? }`): A page grows out of the tile that leads to it, and shrinks back into it. cut is how much of the tile's top right corner is cut off, in rem (0). reveal scrolls the tile or picture on the arriving page into view first (false).
- `gi_sink` (`{ depth?, dim? }`): The page under a growing one sinks back and dims; on its way back in it only brightens. depth is how much smaller it gets (0.05), dim how much darker (0.5).

`gi_grow` and `gi_sink` make a pair: one page opens out of a tile while the other sinks under it, and the way back is the same, reversed.

`src/routes/transitionRules.js`:

```js
import { defineRules } from 'glowing-ice';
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
]);
```

`gi_grow` finds its two ends by name: `data-gi-grow-tile` on the tile, `data-gi-grow-stage` around the page's own picture.

```svelte
<!-- src/routes/photos/+page.svelte -->
<a href="/photos/{photo.id}">
	<span data-gi-grow-tile={photo.id}><img src={photo.src} alt={photo.alt} /></span>
</a>

<!-- src/routes/photos/[id]/+page.svelte -->
<div data-gi-grow-stage={photo.id}><img src={photo.src} alt={photo.alt} /></div>
```

## Don't use Svelte's fly, fade and scale for page transitions <a id="raw"></a>

Use the `raw_` functions instead. Svelte's have four problems:

- **They change the opacity you ask for.** Svelte multiplies it by the opacity the element already has. If that is 0.35 and you ask for 0.8, you get 0.28. Svelte [does this on purpose](https://github.com/sveltejs/svelte/issues/15701).
- **They can end in the wrong place.** This happens when an element leaves while it is still arriving. Glowing Ice [prevents it for pages](#left-early), but not for other elements.
- **They fade when you didn't ask.** `fly`, `scale` and `blur` also fade the page, unless you add `opacity: 1`.
- **They can't be combined.** `fly` and `scale` both set `transform`, so one replaces the other.

The `raw_` functions use your values exactly, and each does one thing. `compose` makes one transition out of several:

```js
// The new page slides in over the old one, which moves aside and dims.
{
	intro: { function: raw_fly, params: { x: '100%' } },
	outro: { function: compose([raw_fly, { x: '-30%' }], [raw_fade, { opacity: 0.5 }]) }
}

// The new page fades in on top, and the old one stays fully visible.
{
	intro: { function: raw_fade },
	outro: { function: raw_fade, params: { opacity: 1 } }
}
```

Params next to `compose`, such as `duration`, go to every part. All of this works on any element, not only on pages. The [Transitions page](transitions.md) plays Svelte's functions and the raw ones side by side.

## Bring your own transition <a id="your-own"></a>

A rule can use any Svelte transition: the ones above, one from `svelte/transition`, or your own. Here is a simple version of `gi_thaw`, which these pages use:

`transitions.js`:

```js
import { expoOut } from 'svelte/easing';

export function thaw(node, { duration = 420, y = 0.75, amount = 6 } = {}) {
	return {
		duration,
		easing: expoOut,
		css: (t, u) =>
			`opacity: ${t}; transform: translateY(${u * y}rem); filter: blur(${u * amount}px)`
	};
}
```

A transition may also return a function, which Svelte calls a moment later, once both pages are on the stage. The demo's forms of ice grow out of their tiles that way: the function finds the tile in the page being left, and starts from it. The landing page's transition does without `css`: it lays copies of the page over it, each cut to a shard, and moves them from `tick`.

`node` is a different element each way. When a page comes in, it is the page's `.glowing-ice-stage`. When a page goes out, it is the `.glowing-ice-page` around that. The reason is [explained below](#left-early).

Measure what is on screen, not only where it is. A tile scrolled off the field, or a plate the page was read past, is still in the layout, but there is nothing to see there to grow from. `gi_grow` grows from a tile while any of it is in sight, and lands on what shows of it; the plate needs half, as what is in sight of it is what shrinks. Otherwise it thaws. Asked to with `reveal: true`, it scrolls the page coming in to its end first; never the page going out, which is on screen.

Then match what is drawn, not only the boxes. A plate that runs the length of a long page is mostly out of sight, so it is what is in sight of it that shrinks onto the tile. And a picture that covers its box is framed by that box: a tall plate shows its drawing larger than a wide tile shows the same one. `gi_grow` reframes the plate's picture as the tile's at the small end, in `tick`, which Svelte calls from the same animation as `css`, so the drawing lands where the tile's is and doesn't jump. It also keeps the tile from moving until the page has landed. A tile that moves or zooms on hover would no longer be where the transition measured it.

## When a page leaves before it has arrived <a id="left-early"></a>

A visitor can follow a link while a page is still coming in. Most transitions don't expect that. Svelte's `fly` ends in the wrong place, and a simple transition like the one above jumps as it starts.

`PageTransitions` prevents both, with any transition. It puts each page in two elements. The inner one, `.glowing-ice-stage`, plays the way in. The outer one, `.glowing-ice-page`, plays the way out, and doesn't move while the page arrives. So the page leaves from where it is on screen, and ends where your rule says.

You can do the same without Glowing Ice, wherever one element replaces another:

```svelte
{#key view}
	<!-- Plays the way out. It doesn't move while the page arrives. -->
	<div out:fly={{ x: '-30%', opacity: 0.5 }}>
		<!-- Plays the way in. -->
		<div in:fade>…</div>
	</div>
{/key}
```

## Props

- `rules` (`Rule[]`): The rules, in order. Without any, pages swap at once.
- `scope` (`string`): For an instance in a deeper layout: that layout's route id, checked against your app's. [More on scope](scope.md)
- `scroll` (`boolean`): Each page scrolls on its own stage, not with the document, and back and forward return to where it was. It needs a height to fill. [More on scroll](scroll.md)
- `debug` (`boolean`): Logs each navigation, its route ids and the rule it matched. The logs are warnings, which Vite also prints in the terminal when a coding agent runs the dev server.
- `children` (`Snippet`): The layout's children.

## Accessibility

- When the visitor asks for less motion (`prefers-reduced-motion: reduce`), pages swap at once. The rules' hooks still run.
- The page on its way out is inert while it goes, so it can't be clicked or focused by mistake.
- Focus and announcements stay SvelteKit's: after a navigation, focus returns to the top of the document and the new title is announced.

## Status

An early release, for SvelteKit 3 and Svelte 5: the names may still change. It does not use the View Transitions API yet.

By [Andriy Tyurnikov](https://andriytyurnikov.me/), under the MIT licence. The source is [on GitHub](https://github.com/glowing-ice/glowing-ice.github.io).
