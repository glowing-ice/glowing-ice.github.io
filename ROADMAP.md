# Roadmap

What comes next, in order. What would be awkward to change once people depend on it comes before
0.1.0.

## Before 0.1.0

0.1.0 itself waits for a SvelteKit release with
[#18046](https://github.com/sveltejs/kit/pull/18046) and
[#18049](https://github.com/sveltejs/kit/pull/18049).

1. **A landing page.** Fullscreen, at `/`, with the guide moved to `/guide`: the way from one to the
   other shows what the library does. Before 0.1.0, so the guide's address changes only once.
2. **A page of transitions.** Each one live, with its params. It takes over that section of the
   guide, and gives new transitions a place to go.
3. **A comparison page.** Glowing Ice beside the other ways to do this in SvelteKit, the browser's
   View Transitions first, and when each is the better choice. Every alternative is tried before it
   is written about, and the page says when it was last checked.

## After 0.1.0

4. **A checker for rules.** `verifyRules(rules)`, a plain function to call in a test, which `debug`
   also runs. It finds rules that can never match, such as any after a rule with no conditions, and a
   `transition` that `intro` and `outro` both override.
5. **More transitions.** One or two at a time, as each is public for good. First, the slide to the
   left or right that the demo builds by hand from `fly`.
6. **Rules that compose.** Lists already do: `[...docsRules, ...rules]`. What is missing is one
   condition shared by several rules, and a passage and its way back made together. Both make plain
   rules, so the matcher and the checker need not know of them.

## Decided against

- **Loading transitions as they are needed.** SvelteKit holds a navigation until the promise
  `onNavigate` returns is settled, so a slow download would look like a link that doesn't work. There
  is little to win: the three transitions are about 5 kB together, gzipped.
- **An ESLint plugin for rules.** Typed route ids and `verifyRules` find most of what it would.
