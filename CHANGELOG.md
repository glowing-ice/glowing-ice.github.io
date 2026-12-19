# Changelog

## 0.1.0 (unreleased)

The first release: `PageTransitions`, which plays a transition for each navigation, chosen by rules, with
nested scopes, pages that scroll on stages of their own, and places kept for back and forward. The
rule matcher (`matchRule`, `checkRule`, `passageOf`, `within`) comes from `glowing-ice`, and the
transitions `thaw`, `grow` and `sink` from `glowing-ice/transitions`.

When the document scrolls, the page being left keeps its place on screen while it goes, where it used
to jump to its top, and `grow` finds its tile however far down it is.

A page told to leave while it still arrives goes on from where it is seen to where its rule says,
where it used to jump, or to end off its mark. For that, each page stands in two boxes: its stage, and
a `.glowing-ice-page` around it. A transition gets the outer one when the page leaves, and
`onoutrostart` and `onoutroend` have it as their `currentTarget`.

In the prereleases the component was called `GlowingIce`. It still answers to that name.

Rules are typed against the app they are in: `defineRules` checks a list's route ids, its
transitions' `params` and what `when` reads, and `scope` takes the route id of a layout.

For coding agents, the guide comes in Markdown: with the package, in `dist/docs`, and on the site, from
`llms.txt`. `debug` logs warnings, which Vite passes on to an agent's terminal.
