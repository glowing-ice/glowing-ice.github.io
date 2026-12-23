# Changelog

## 0.3.1 (2026-12-24)

Shallow navigations, which change the address and leave the page (`goto` with `shallow: true`), no longer
get in the way:

- Back or forward to a page that has a shallow address over it now plays a transition. It used to swap
  the pages at once. The rule is chosen for the page that arrives, and `when` receives that page as `to`,
  where SvelteKit's own `to` is the shallow address.
- A shallow navigation no longer scrolls the page to its top. That happened in a nested layout, when
  the `PageTransitions` further out has `scroll`.

With SvelteKit's experimental `forkPreloads`, a link that was hovered first now plays its transition. It
used to swap the pages at once.

## 0.3.0 (2026-12-20)

The page on show now stands in its layout like any other element. It used to be `position: absolute`,
so in a layout without a fixed height `PageTransitions` was 0 px tall, and a footer after it landed on
top of the page. Now the footer is below the page, in nested layouts too. Only the page that leaves
is absolute, at the size it had.

This is a breaking change:

- Without a fixed height, what comes after `PageTransitions` moves down, below the page. A
  transition's `node` is then as tall as the whole page, so `raw_fly` with `y: '100%'`, which didn't
  move the page at all, moves it by its whole height. `y: '120dvh'` takes it just off the screen.
- With a fixed height, `PageTransitions` now leaves room for what stands beside it in a flex layout,
  such as a header or a sidebar. It used to be as large as the layout itself, and ran out of it.

Pages scale and turn about the middle of what is on screen of them, with any transition that doesn't
set a `transform-origin` of its own. On a long page that used to be a point far out of sight.

You can style the elements around a page: `.glowing-ice`, `.glowing-ice-page` and
`.glowing-ice-stage`. A page that goes out also has `.glowing-ice-page--leaving`, and `--gi-middle` is
the point a page scales about. A rule of yours wins over the component's own, except for the place and
size of a page that goes out.

With `scroll`, an element of a page keeps the height you give it. One with `height: 3000px` and a line of
text in it used to be as short as the stage.

A nested `PageTransitions` can now do without `scroll` when one further out has it. The stage further
out goes to its top when a link changes the page in the nested layout, and back to its place with back
and forward. It used to stay where it was.

When you left a nested layout while one of its pages was still on its way out, that page jumped by as
far as the document scrolled. It now stays where it was.

## 0.2.0 (2026-12-19)

The first release: `PageTransitions`, which plays a transition for each navigation, chosen by rules, with
nested scopes, pages that scroll on stages of their own, and places kept for back and forward. The
rule matcher (`matchRule`, `checkRule`, `passageOf`, `within`) comes from `glowing-ice`, and the
transitions `raw_fly`, `raw_scale`, `raw_fade`, `raw_blur`, `gi_thaw`, `gi_grow` and `gi_sink`, and
`compose`, from `glowing-ice/transitions`.

When the document scrolls, the page being left keeps its place on screen while it goes, where it used
to jump to its top, and `gi_grow` finds its tile however far down it is.

The `raw_` functions replace Svelte's `fly`, `scale`, `fade` and `blur`, which change the opacity you
ask for and can't be combined. Going out, the page ends at exactly the values you give. Coming in, it
starts from them. Each function does one thing, and `compose` makes one transition out of several.

A page that leaves while it is still arriving no longer jumps or ends in the wrong place. For this,
each page has a new element, `.glowing-ice-page`, around its `.glowing-ice-stage`. When a page leaves,
its transition gets the new element as `node`, and `onoutrostart` and `onoutroend` get it as
`currentTarget`. With `scroll`, `.glowing-ice-stage` is the element that scrolls.

In the prereleases the component was called `GlowingIce`. It still answers to that name. `gi_thaw`,
`gi_grow` and `gi_sink` were called `thaw`, `grow` and `sink`. Those names no longer work.

Rules are typed against the app they are in: `defineRules` checks a list's route ids, its
transitions' `params` and what `when` reads, and `scope` takes the route id of a layout.

For coding agents, the guide comes in Markdown: with the package, in `dist/docs`, and on the site, from
`llms.txt`. `debug` logs warnings, which Vite passes on to an agent's terminal.
