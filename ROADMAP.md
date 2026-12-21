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
7. **Prepare the next page before it is opened.** To explore, not decided. The `snap_gl_` transitions
   play shaders on pictures of the two pages, and the pictures are taken after the click: a wait of
   0.1 to 0.4 seconds on a fast Mac, longest in WebKit. On hover SvelteKit already loads a page's
   code and data. Could its picture be taken then too, a pre-snap?
   - It can, with SvelteKit's experimental `forkPreloads`, which renders the page on hover, outside the
     document. In a trial a copy of it, laid out in an invisible box, gave the same picture as the page
     after the click, in all three browsers. Without the flag there is no page to take a picture of.
   - The picture has to match what opens: the same size of window, scroll position, theme and data.
     When it doesn't, it is taken again after the click, as now.
   - Most links hovered are never clicked, so the work must not slow the page being read: taking the
     picture held up drawing for 45 to 72 ms. The new page's script runs on hover too, though its
     `$effect` and `onMount` wait for the click.
   - Simpler steps to measure first: a picture of the page being left, taken on hover, and pictures
     kept of pages already visited, for the way back.
   - A picture is one case. A transition could prepare anything else it needs, such as a shader, so
     the question is also whether a transition gets a step of its own before the navigation.

## Decided against

- **Loading transitions as they are needed.** SvelteKit holds a navigation until the promise
  `onNavigate` returns is settled, so a slow download would look like a link that doesn't work. There
  is little to win: the transitions are about 3 kB together, gzipped.
- **An ESLint plugin for rules.** Typed route ids and `verifyRules` find most of what it would.
