# Changelog

## 0.1.0 (unreleased)

The first release: `GlowingIce`, which plays a transition for each navigation, chosen by rules, with
nested scopes, pages that scroll on stages of their own, and places kept for back and forward. The
rule matcher (`matchRule`, `checkRule`, `passageOf`, `within`) comes from `glowing-ice`, and the
transitions `thaw`, `grow` and `sink` from `glowing-ice/transitions`.

Rules are typed against the app they are in: `defineRules` checks a list's route ids, its
transitions' `params` and what `when` reads, and `scope` takes the route id of a layout.
