# Glowing Ice

Page transitions for SvelteKit, chosen by rules. The page you leave and the page you reach share
the screen for one transition, and your rules say which one plays.

Guide, rules by example and a demo: https://glowing-ice.github.io/

For coding agents, the guide is in Markdown too: in `node_modules/glowing-ice/dist/docs/`, as it was
for the installed version, and at https://glowing-ice.github.io/llms.txt, as it is now.

## Install

It needs SvelteKit 3 and Svelte 5. In some older browsers, `scroll` has two limits until SvelteKit takes
two changes (see [Known limits](#known-limits)).

```bash
npm install glowing-ice
```

It needs SvelteKit 3 and Svelte 5.

## Use

Put `PageTransitions` around a layout's children, and list your rules:

```svelte
<!-- src/routes/+layout.svelte -->
<script>
	import { PageTransitions } from 'glowing-ice';
	import rules from './transitionRules.js';

	let { children } = $props();
</script>

<PageTransitions {rules}>
	{@render children()}
</PageTransitions>
```

```js
// src/routes/transitionRules.js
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

- **Rules** match a navigation by type, direction, the route ids it leaves and reaches, or any
  test of your own (`when`), and play any Svelte transition.
- **`defineRules`** returns the list as it is, and checks it as you write: route ids against your
  app's own, and a transition's `params` against its function.
- **`scope`** lets a nested layout run its own rules: each navigation is played once, by the
  deepest instance whose layout holds both pages.
- **Shallow navigations** (`goto` with `shallow: true`) play nothing, as the page stays. Back to a page
  with a shallow address over it plays the rule for that page.
- **Pages stand in your layout** as they would without Glowing Ice. A footer after `PageTransitions` is
  below the page, in nested layouts too. You can
  [style the elements around a page](https://glowing-ice.github.io/guide#wrappers).
- **The page you leave keeps its place** while it goes, however far down it was, and the next one
  starts at its top.
- **A page can leave before it has arrived.** It leaves from where it is on screen and ends where its
  rule says. This works with any Svelte transition.
- **`scroll`** gives each page a stage of its own to scroll on, so the layout around them stays still,
  and back and forward return to where you were. It needs a height to fill: a layout as tall as the
  window.
- **`raw_fly`, `raw_scale`, `raw_fade` and `raw_blur`** replace Svelte's `fly`, `scale`, `fade` and
  `blur`. Don't use those for page transitions: they change the opacity you ask for, and they can't be
  combined. The raw ones use your values exactly, and `compose` makes one transition out of several
  ([compare them](https://glowing-ice.github.io/transitions)).
- **`glowing-ice/transitions`** has three more: `gi_thaw`, `gi_grow` (a page grows out of the tile that
  leads to it) and `gi_sink`. `gi_grow` finds its two ends by `data-gi-grow-tile` on the tile and
  `data-gi-grow-stage` on the page's picture, with the same name in both.
- Under `prefers-reduced-motion: reduce`, and after a swipe the browser animated itself, pages
  swap at once.

## Known limits

In browsers without the Navigation API (Safari before 26.2, Firefox before 147), `scroll` keeps
places with SvelteKit's `snapshot`. Until SvelteKit takes
[#18068](https://github.com/sveltejs/kit/pull/18068) and
[#18046](https://github.com/sveltejs/kit/pull/18046), `gi_grow` can't find a tile that was scrolled to
when going back there, and a step back across a `#heading` link doesn't return to its place.

## Develop

```bash
bun install
bun run dev        # the docs and the demo
bun run lint
bun run check
bun run test:unit
bun run test:e2e   # builds the site, then Chromium, WebKit and Firefox
bun run prepack    # dist/, as npm gets it
```

The library is in `src/lib`, the site in `src/routes`. A push to `main` publishes the site once the
tests pass.

The `package` branch holds the built package, for apps that install it from GitHub rather than npm.
To refresh it from a committed change:

```bash
scripts/package-branch.sh
git push origin package
```

### Release

Set the version in `package.json`, date its section in `CHANGELOG.md` (`## 0.4.0 (2027-01-31)`), and
commit both to `main`. Then push the version's tag:

```bash
git tag v0.4.0
git push origin v0.4.0
```

GitHub then tests and builds the package. It should publish it too, but npm refuses for now, and the
`publish` step fails with a 404. That is [a bug in npm](https://github.com/npm/cli/issues/9969).

Until it's fixed, publish the package GitHub built yourself. npm asks you to confirm in the browser.

```bash
gh run list --workflow release.yml --limit 1 # shows the run's id
gh run download <id> -n release -D /tmp/glowing-ice-0.4.0
cd /tmp/glowing-ice-0.4.0
npm publish ./glowing-ice-0.4.0.tgz
gh release create v0.4.0 ./glowing-ice-0.4.0.tgz --title v0.4.0 --notes-file notes.md \
	--verify-tag --repo glowing-ice/glowing-ice.github.io
```

For a prerelease, such as `0.4.0-next.0`, add `--tag next` to `npm publish` and `--prerelease` to
`gh release create`. Otherwise everyone who installs Glowing Ice gets the prerelease.

## Licence

MIT. The site's typefaces, Archivo and Martian Mono, are under the SIL Open Font License, beside
the font files in `src/routes/(docs)/fonts`.
