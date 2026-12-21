# Glowing Ice, for agents

Page transitions for SvelteKit 3 and Svelte 5, chosen by rules. One repository holds the npm package
(`src/lib`) and its site (`src/routes`), which is the guide, the demo and what the e2e tests run on.
`README.md` says how it is used.

## Commands

Bun runs everything; its version is in `.bun-version`.

```bash
bun run dev
bun run lint                                      # prettier and eslint; `bun run format` fixes
bun run check                                     # types: JSDoc, strict
bun run test:unit -- --run                        # without --run it watches
bun run test:unit -- --run src/lib/rules.spec.js  # one file
bun run test:e2e                                  # builds the site, then three browsers
bun run test:e2e grow --project=chromium          # one file, one browser
bun run prepack                                   # dist/, as npm gets it; builds the site for its docs
```

Before a change is done: lint, check, unit and e2e. `check` covers `src` only, not `e2e`.

## The library

- `PageTransitions.svelte` picks a rule in `onNavigate`, then swaps the stage. SvelteKit has already moved
  to the new history entry by then, so the place of the page being left is noted earlier, on the
  Navigation API's `navigate` event.
- When the document scrolls, SvelteKit scrolls it after the pages have swapped. `hold` then moves the
  leaving page by as much the other way, and `inPlace` lets a transition measure as if it had
  already. `e2e/document.spec.ts` runs the site that way.
- The page on show is in the layout's flow. `leave` takes a page out of it, at the size `onNavigate`
  noted while that page was still alone. What the elements hold may be a nested layout, so each has to
  pass a fixed height on to the stages that scroll in there: that is what `min-height: 0` is for.
  `e2e/wrappers.spec.ts` gives the site footers at two levels to test this.
- `.glowing-ice-page` must not be a stacking context while its page is on show: no `z-index`,
  `isolation` or the like. The arriving stage's `z-index: 1` would then no longer count against the
  leaving page's `0`, and the page would come in underneath it.
- When a nested layout leaves as a whole, its instance must not `hold` its pages: the one around it
  moves them all.
- Each page has two elements. The outer one, `.glowing-ice-page`, plays the way out. The inner one,
  `.glowing-ice-stage`, plays the way in. With only one, a page that leaves while it is still arriving
  would jump or end in the wrong place, because Svelte's transitions measure the element when they
  start. `e2e/interrupted.spec.ts` tests this. It also tests that Svelte keeps playing the way in
  while the page leaves, which Svelte doesn't document.
- Rendering a page changes nothing about the one on show, and decides nothing: with SvelteKit's
  `forkPreloads` a page is rendered when its link is hovered, and may never open. A page has its rule from
  `decide`, and is the one on show from `stand`, which runs once it is in the document.
- A transition function may have a `prepare`, for a page whose link is only hovered (`getReady`). Rules are
  asked about such a page only if one of them has it, as `when` may not expect that.
- Back and forward to a page with a shallow address over it give `onNavigate` that address as `to`. Which
  page comes shows only when it is there, so `decide` waits for it then.
- `rules.js` is pure. Conditions are asked in order, `when` last, and only if the rest hold.
- `define.js` is `defineRules`, which does nothing but carry types. `bun run check` tests them, on
  the `@ts-expect-error` lines in `define.spec.js`, so a change there needs both `check` and a look
  at the built package in TypeScript 6 and 7, which infer differently.
- `props.d.ts` is written by hand, so that the package's types don't name this site's routes.
  `bun run prepack` fails if they do.
- `positions.js` keeps places by history entry. Without the Navigation API, SvelteKit's `snapshot`
  does it instead: two ways to keep in step, and the e2e tests run both.
- `transitions.js` is an entry of its own, `glowing-ice/transitions`. The component must not import
  it, so an app that brings its own transitions doesn't load it.
- A transition's name starts with `raw_` if it replaces one of Svelte's, and with `gi_` if it is our own.
- Use the `raw_` functions and `compose` for transitions, not the functions from `svelte/transition`. The
  Transitions page explains why. There are two exceptions: the Transitions page itself,
  which compares them, and the `TWO_BOXES` sample, which is for people who use Svelte's functions.
- With `scroll` on an outer instance only, its stage scrolls when a deeper one changes the page. The
  deeper one measures against that: `settle` has the outer ones scroll first, and `ahead` lets
  `inPlace` try it out. `letDocsScroll` in `e2e/app.ts` makes the site's demo such a layout.
- Every instance has the same elements and classes, so a rule for a class reaches the instances in
  nested layouts too, and what one sets on its elements is inherited there. That is why `--gi-middle`
  starts anew on each. The component's own CSS is in `:where`, so that an app's rule wins.
- What is public is what `index.js` and `transitions.js` export, the component's props, the
  `data-gi-grow-tile` and `data-gi-grow-stage` attributes, the classes `.glowing-ice`,
  `.glowing-ice-page`, `.glowing-ice-page--leaving` and `.glowing-ice-stage`, and `--gi-middle`.

It is JavaScript with JSDoc types, not TypeScript. The types on npm are made from those comments, so
they are documentation for users too.

## Tests

- What needs no page goes in a `*.spec.js` beside its file. What measures or draws one goes in `e2e`:
  `grow.spec.ts` on pages of its own, `small-app.spec.ts` on a small app, the rest on the site.
- `e2e/small-app` is for navigations the site has none of. It is built twice, with and without
  `forkPreloads`, and imports the library as `#lib`, like the site.
- Open pages with `open()` from `e2e/app.ts`, never a bare `page.goto`. The site is static, so a link
  can be clicked before the app has started; the next page then loads whole, with no transition.
- Read what a transition plays from its animation's keyframes, as `demo.spec.ts` does, not from a
  moment of how it looks.
- To look at a transition as it plays, start it `slowly` (`e2e/app.ts`), then let it go on `atSpeed` or
  `end` it. On a busy machine half a second can pass between two frames, and a test that waits for a
  moment in between would wait for good.
- Tests share nothing, so they run side by side: on GitHub one for each core, and each browser on a
  machine of its own (`ci.yml`).
- See a new test fail before trusting it: break the line it is for.
- Two tests are expected to fail (`test.fail`) without the Navigation API, until SvelteKit takes
  [#18046](https://github.com/sveltejs/kit/pull/18046) and
  [#18068](https://github.com/sveltejs/kit/pull/18068). With #18046 its test starts to pass, and the run
  fails until you remove the marker. #18068 needs a change here: read the place from
  `snapshot(...).current`, which can then replace `positions.js` and the Navigation API listeners in
  every browser. Once both are in, remove the limits described in the README and on the Scroll page,
  and raise the SvelteKit peer version to the release that has both.

## The site

- Every page is rendered at build time (`adapter-static`), so nothing may need a server.
- The landing page, `src/routes/+page.svelte`, stands outside the docs. A `PageTransitions` in the root
  layout plays the way from it into them and back (`siteRules.js`, `break-up.js`), and the docs' own
  plays the rest.
- Its sounds are by `cuelume-svelte`, and on until a visitor mutes them. A rule's `cue` says how its
  passage sounds (`(docs)/sounds.svelte.js`). The library has no sound, and no need to know of it.
- GoatCounter counts its visits (`visits.js`), at the public address only, so a preview or a test
  doesn't count.
- It imports the library as `#lib`. Code it shows to readers is in `samples.js` and imports
  `glowing-ice`, as theirs would.
- What the library does is described in the README, the guide (`src/routes/(docs)/guide/+page.svelte`), its
  Rules, Scope, Scroll and Transitions pages, and the JSDoc. Change them together.
- A new page needs an entry in `metadata.js`, in the layout's `sections`, and in `PAGES` in
  `e2e/site.spec.ts`.
- The pages in `MARKDOWN` (`metadata.js`) are in Markdown too, for agents that use the library: at
  `/guide.md` and so on, listed in `/llms.txt`, and in the package's `dist/docs`. `markdown.js` makes
  them from the built pages, so never write them by hand. It fails the build on an element it
  doesn't know: teach it the element, or mark a live figure `data-live`.

## Style

- Comments, docs and commit messages are plain, full sentences that say why. Match the ones around
  them.
- Commit subjects are a short imperative sentence with no prefix, such as
  `Publish the site only once the tests pass`.

## What reaches the public

Ask before any of these.

- A push to `main` publishes the site once the tests pass.
- A pushed `v*` tag publishes to npm, for good (README, Release). A published version can't be
  replaced.
- The `package` branch is built by `scripts/package-branch.sh`, for installs from GitHub. Never edit
  it by hand.
