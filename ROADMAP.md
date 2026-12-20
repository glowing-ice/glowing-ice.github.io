# Roadmap

What comes next, in order. What would be awkward to change once people depend on it comes before
1.0.

## Before 1.0

1.0 itself waits for a SvelteKit release with
[#18046](https://github.com/sveltejs/kit/pull/18046) and
[#18068](https://github.com/sveltejs/kit/pull/18068).

1. **A checker for rules.** `verifyRules(rules)`, a plain function to call in a test, which `debug`
   also runs. It finds what the types can't: rules that can never match, such as any after a rule
   with no conditions, a `transition` that `intro` and `outro` both override, and a misspelled field.
   It comes early because a coding agent can't watch a transition play, so a test is how it finds
   out.
2. **Every transition on the Transitions page.** It compares the `raw_` functions with
   Svelte's. It should show each transition live, with its params. It takes over that section of the
   guide, and gives new transitions a place to go.
3. **A comparison page.** Glowing Ice beside the other ways to do this in SvelteKit, the browser's
   View Transitions first, and when each is the better choice. Every alternative is tried before it
   is written about, and the page says when it was last checked.

## After 1.0

4. **Set up by one command.** `npx sv add glowing-ice` installs it, writes a first list of rules and
   puts `PageTransitions` in the root layout. The Svelte CLI takes an add-on from a
   package's own `./sv` entry. The package must then name `sv` as a peer dependency, but an optional
   one will do, so no app has to install it: `cuelume-svelte` does it this way.
5. **More transitions.** One or two at a time, as each is public for good, and built on the
   `raw_` functions where they will do.
6. **Rules that compose.** Lists already do: `[...docsRules, ...rules]`. What is missing is one
   condition shared by several rules, and a passage and its way back made together. Both make plain
   rules, so the matcher and the checker need not know of them.

## Decided against

- **Loading transitions as they are needed.** SvelteKit holds a navigation until the promise
  `onNavigate` returns is settled, so a slow download would look like a link that doesn't work. There
  is little to win: the transitions are about 3 kB together, gzipped.
- **An ESLint plugin for rules.** Typed route ids and `verifyRules` find most of what it would.
