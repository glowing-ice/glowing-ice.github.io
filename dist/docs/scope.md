# Glowing Ice — Scope: Nested Layouts, One Animation

Layouts nest, and so can `PageTransitions`. Give a nested one a `scope`, and each navigation is still played once: by the deepest instance whose layout holds both pages, while everything outside it stays put.

Here is an app that runs four, one inside the other. Pick a navigation to see which one plays it.

[Try it live](https://glowing-ice.github.io/scope)

## Without it, everything moves

Every `PageTransitions` watches the address. Nest one without a scope, and a navigation inside its layout is seen by both: the outer one swaps its whole stage, the inner layout and its navigation with it, while the inner one swaps the page as well. The bar you meant to keep slides away with the page, and the page moves twice.

With a scope, the inner instance tells the ones above it which layout it animates inside. When a navigation leaves and reaches pages inside that layout, they step aside: their stage holds still, and the page changes inside it, played by the inner instance's rules.

## Setting it

`scope` is the route id of the layout the instance sits in, as SvelteKit's `page.route.id` writes it.

```svelte
<!-- src/routes/(app)/docs/+layout.svelte -->
<script>
	import { PageTransitions } from 'glowing-ice';
	import docsRules from './docsRules.js';

	let { children } = $props();
</script>

<nav><!-- stays put: it is outside the stage --></nav>

<PageTransitions rules={docsRules} scope="/(app)/docs">
	{@render children()}
</PageTransitions>
```

A layout's route id is its folder under `src/routes`, groups and params included:

| Layout | Its scope |
| --- | --- |
| `src/routes/+layout.svelte` | `none needed: it is the outermost` |
| `src/routes/docs/+layout.svelte` | `'/docs'` |
| `src/routes/(app)/settings/+layout.svelte` | `'/(app)/settings'` |
| `src/routes/blog/[slug]/+layout.svelte` | `'/blog/[slug]'` |

Not sure? Turn on `debug`: each instance logs every navigation with the route ids at both ends, and whether it played it or left it to a deeper one.

## What counts as inside

A route is inside a scope when it is the scope's own route, or any route beneath it. Matching is by route id, never by the letters of a path:

| Route | Inside `'/docs'`? |
| --- | --- |
| `/docs` | Yes |
| `/docs/rules` | Yes |
| `/docs/api/[name]` | Yes |
| `/docsearch` | No |
| `/` | No |

Route ids are patterns, so a scope with a param holds every value of it. Scope an instance to `'/blog/[slug]'`, and moving from one post to the next stays inside it: the inner instance plays it, and the layout around it keeps still. If the whole post should move, put the instance a layout higher.

## Rules that look past their scope

The same test is yours to use: `within(routeId, scope)` comes with the rules. The outer instance still plays the way into and out of a scoped layout, so its rules can treat those passages on their own. An app shell can, to fade the docs in and out:

```js
import { defineRules, within } from 'glowing-ice';
import { raw_fade } from 'glowing-ice/transitions';

const DOCS = '/(app)/docs';

export default defineRules([
	// Into or out of the docs: they play inside; out here, just a fade.
	{
		when: ({ from, to }) => within(from?.route.id, DOCS) || within(to?.route.id, DOCS),
		transition: { function: raw_fade, params: { duration: 250 } }
	},
	/* … */
]);
```

## One rule of thumb

Put an instance in every layout whose chrome should stay put while its pages change, and give each one below the top its own route id as scope. This site nests three. The outermost plays the way from the [landing page](https://glowing-ice.github.io/) into the docs, and back. Inside it, open the [demo](https://glowing-ice.github.io/demo): the docs' bar and the demo's strip each hold still at their own level while the ice moves beneath them.
