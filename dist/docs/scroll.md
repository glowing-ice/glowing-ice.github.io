# Glowing Ice — Scroll: Pages That Keep Their Place

While two pages pass, they share the screen, and each has its own place on it: the page you leave goes from where you were, and the page you reach starts at its top.

The same two pages and the same transition, without Glowing Ice and with it. Scroll both windows down, then open the entry.

[Try it live](https://glowing-ice.github.io/scroll)

## Why pages jump

When the document scrolls, there is one scroll position for the whole screen, and both pages stand in it. After a navigation SvelteKit scrolls to the top, as a new page should start; but the old page is still on screen, fading out, and it jumps to its top too. Skip the scroll, and the new page arrives as far down as the old one was read.

Neither is right, because the two pages want different places. So `PageTransitions` lets SvelteKit scroll, and moves the old page by as much the other way: it stays where it was on screen till it has gone. There is nothing to turn on.

## A stage of its own

When the document scrolls, all of it does: a bar above the pages goes out of sight with them, and is back at once when the next page starts at its top. With `scroll`, each page scrolls on a stage of its own, and the layout around them stays still, as in an app.

Add `scroll`, and give `PageTransitions` a height to fill: the layout around it is exactly as tall as the window, and the instance takes what is left. The document no longer scrolls; the page's stage does.

```svelte
<!-- src/routes/+layout.svelte -->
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
</style>
```

In a nested layout, the height has to get there. Every `PageTransitions` further out passes it on, and so must the elements of your own layouts in between: `height: 100%` on the nested layout's outermost element does it.

Or leave `scroll` off the nested one. The whole nested layout then scrolls on the stage further out, its own bar and footer too. That stage goes to its top when a link changes the page in there, and back and forward return it to where it was. A link with `data-sveltekit-reset="false"` leaves it where it is.

## Back and forward come back to where you were

Each stage remembers how far down its page was when you left it, for each step of the history: two visits to one page keep a place each, and so does a step to a `#heading` on the page. The record lasts as long as the tab, through a reload. Go back or forward, and the stage scrolls back to the same place before the page comes in, so a transition that measures the page sees it where it will stand. A link to a page you have seen before starts at the top, as a link should.

Browsers without the Navigation API (Safari before 26.2, Firefox before 147) keep the places with SvelteKit's `snapshot` instead. Until SvelteKit takes two changes, that leaves two gaps there: a transition that measures the page coming back, as `gi_grow` does, sees it at its top ([#18068](https://github.com/sveltejs/kit/pull/18068)), and a step back across a `#heading` doesn't return to its place ([#18046](https://github.com/sveltejs/kit/pull/18046)).

Try it here: scroll a little way down this page, open the [demo](https://glowing-ice.github.io/demo), then press the browser's back button.

## What changes when the stage scrolls

- The window no longer scrolls, so `window.scrollY` stays at 0 and the window's `scroll` event never fires. Listen on the page's stage instead:

  ```js
  // The document no longer scrolls; the page's stage does.
  const stage = node.closest('.glowing-ice-stage');
  stage.addEventListener('scroll', onScroll, { passive: true });
  ```
- A `position: sticky` header sticks to the top of its stage, which is the top of the page's area: usually what you want.
- A link to `#a-heading` still scrolls the heading into view, inside the stage.
- Phone browsers hide their toolbars as the document scrolls. A stage that scrolls doesn't move them, so they stay on screen.
- Without `scroll`, Glowing Ice leaves scrolling to the document and to SvelteKit. It only holds the page that is leaving.

## This page is the example

It stands on a stage of its own, inside the docs' `PageTransitions`, which has `scroll`. You have read it to the end; follow the link below, and it leaves from right here, while the next page starts at its top.

[On to the demo](https://glowing-ice.github.io/demo)
