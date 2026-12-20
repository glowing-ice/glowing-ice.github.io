# Glowing Ice — Rules, by Example

A rule says which navigations it is for, and what plays. One example runs through this page: the rules of a small photo journal. Pick a navigation and watch it matched.

[Try it live](https://glowing-ice.github.io/rules)

`src/routes/transitionRules.js`:

```js
import { compose, raw_fade, raw_fly, raw_scale } from 'glowing-ice/transitions';

export default [
  {
    name: 'Forms swap',
    withType: 'form'
  },
  {
    name: 'Open a photo',
    fromRouteId: '/photos',
    toRouteId: '/photos/[id]',
    intro: { function: compose([raw_scale, { start: 0.85 }], raw_fade) },
    outro: { function: raw_fade }
  },
  {
    name: 'Next photo',
    fromRouteId: '/photos/[id]',
    toRouteId: '/photos/[id]',
    when: ({ from, to }) => +to.params.id > +from.params.id,
    intro: { function: raw_fly, params: { x: '100%' } },
    outro: { function: compose([raw_fly, { x: '-30%' }], raw_fade) }
  },
  {
    name: 'Previous photo',
    fromRouteId: '/photos/[id]',
    toRouteId: '/photos/[id]',
    when: ({ from, to }) => +to.params.id < +from.params.id,
    intro: { function: raw_fly, params: { x: '-100%' } },
    outro: { function: compose([raw_fly, { x: '30%' }], raw_fade) }
  },
  {
    name: 'Back',
    direction: 'back',
    transition: { function: compose([raw_fly, { x: -48 }], raw_fade) }
  },
  {
    name: 'Everything else',
    transition: { function: raw_fade }
  },
];
```

## Where it leaves, where it arrives

`fromRouteId` and `toRouteId` name routes the way SvelteKit's `page.route.id` does. Opening a photo is a navigation from the grid to a photo, and only that:

```js
{
	name: 'Open a photo',
	fromRouteId: '/photos',
	toRouteId: '/photos/[id]',
	intro: { function: compose([raw_scale, { start: 0.85 }], raw_fade) },
	outro: { function: raw_fade }
}
```

| Navigation | Plays |
| --- | --- |
| Open photo 3 from the grid (Link) | **Open a photo** |
| From photo 3 back to the grid (Back button) | **Back** (Not Open a photo: it leaves a photo, and arrives at the grid.) |

A route id keeps its groups and its params' names. A list matches any of its ids, and a rule that leaves one out matches any route.

```js
// As page.route.id writes them: groups stay in, params stay [named].
toRouteId: '/(app)/photos/[id]'
// A list matches any of its ids.
fromRouteId: ['/photos', '/albums/[slug]']
```

## How it started

`withType` is the navigation's type: `'link'`, `'goto'`, `'popstate'` for the browser's buttons, or `'form'`. A rule without a transition plays nothing, so the journal's first rule lets a form's answer replace the page at once:

```js
{ name: 'Forms swap', withType: 'form' }

// Or a list: links and goto, but not the browser's buttons.
withType: ['link', 'goto']
```

| Navigation | Plays |
| --- | --- |
| Sign in, and land on the grid (Form) | **Forms swap** |

## Back or forward

`direction` is `'back'` for the back button and `'forward'` for everything else: links, `goto`, forms and the forward button. The journal's pages come from the left whenever the reader goes back:

```js
{
	name: 'Back',
	direction: 'back',
	transition: { function: compose([raw_fly, { x: -48 }], raw_fade) }
}
```

| Navigation | Plays |
| --- | --- |
| From photo 3 back to the grid (Back button) | **Back** |
| From the grid to About (Link) | **Everything else** (A link goes forward, so Back doesn't match; the fallback plays.) |

## Anything else: when

When routes, types and direction can't tell two navigations apart, `when` can. It is asked last, with the navigation itself. Photo 3 to photo 4 and photo 4 to photo 3 share their routes; their params differ:

```js
{
	name: 'Next photo',
	fromRouteId: '/photos/[id]',
	toRouteId: '/photos/[id]',
	when: ({ from, to }) => +to.params.id > +from.params.id,
	intro: { function: raw_fly, params: { x: '100%' } },
	outro: { function: compose([raw_fly, { x: '-30%' }], raw_fade) }
}
```

| Navigation | Plays |
| --- | --- |
| From photo 3 to photo 4 (Link) | **Next photo** |
| From photo 4 back to photo 3 (Back button) | **Previous photo** (The mirror rule, with < in place of >.) |

Here is what `when` receives:

- `type` (`NavigationType`): 'link', 'goto', 'popstate' or 'form'.
- `direction` (`'forward' | 'back'`): 'back' only for the back button.
- `delta` (`number | undefined`): For popstate: history entries moved; -1 is one back.
- `from, to` (`NavigationTarget | null`): SvelteKit's own: url, params and route.id. from is null on the first page.

## The first match wins

Rules are asked in order, and the first whose conditions all hold plays; the rest are never asked. So put the narrowest first and let them broaden, and end with a rule of no conditions, which matches anything.

```js
export default defineRules([
	{ name: 'Forms swap', /* … */ },      // the narrowest first
	{ name: 'Open a photo', /* … */ },
	{ name: 'Next photo', /* … */ },
	{ name: 'Previous photo', /* … */ },
	{ name: 'Back', /* … */ },            // broader
	{ name: 'Everything else', /* … */ }  // matches anything: last
]);
```

| Navigation | Plays |
| --- | --- |
| From photo 4 back to photo 3 (Back button) | **Previous photo** (Back matches too, but Previous photo comes first.) |

## In and out

`transition` plays both ways: the new page in, the old page out. `intro` and `outro` give each side its own, and take the place of `transition` on theirs.

```js
// Both ways: the new page fades in, the old one fades out.
{ transition: { function: raw_fade } }

// Each way its own: the photo grows in while the grid fades.
{
	intro: { function: compose([raw_scale, { start: 0.85 }], raw_fade) },
	outro: { function: raw_fade }
}
```

A side with no transition is instant: an old page with no way out leaves at once, so the new page should cover it, or the reader sees it vanish. The arriving page stands above the leaving one. Any Svelte transition works, with its own `params`, and so does one [of your own](guide.md#your-own).

## Hooks

A rule can hook into its passage. Each hook gets the transition event; its `currentTarget` is the page's `.glowing-ice-stage` when it comes in, and the `.glowing-ice-page` around that when it goes out. Here the home page uses one to land on top of the page it covers:

```js
{
	toRouteId: '/',
	intro: { function: raw_fly, params: { y: '-100%' } },
	// Stack the arriving home page above the page it covers.
	onintrostart: (event) => (event.currentTarget.style.zIndex = '100')
}
```

The [demo](https://glowing-ice.github.io/demo)'s rules use two more, to tell the strip above it when they start and stop playing.

## Fields of your own

Glowing Ice ignores fields it doesn't know, so a rule can carry your own: the journal's have names, and that is how the matcher above says which one plays.

```js
{
	name: 'Next photo',              // Glowing Ice leaves it alone…
	how: 'In from the right',        // …and this too
	/* … */
}

// …so your code can read them: a debug panel, analytics, tests.
const rule = matchRule(rules, passageOf(navigation));
console.log(rule?.name);
```

## Checked as you write <a id="checked"></a>

Write the list with `defineRules`, and your editor checks it: the route ids against the types SvelteKit generates for your app, and each transition's `params` against its function. It completes them too. Here it finds two mistakes:

```js
export default defineRules([
	{
		// Did you mean '/photos/[id]'?
		toRouteId: '/photo/[id]',
		intro: {
			function: raw_fade,
			// Did you mean to write 'duration'?
			params: { dration: 400 }
		}
	}
]);
```

`when` is asked only once a rule's routes have matched, so it gets the params of the routes the rule names. An end the rule doesn't name can be missing, and the types say so.

One mistake gets past it: a misspelled field looks like one of your own. A rule with `toRouteID` has no condition on where it arrives, so it matches more than you meant.

In JavaScript, mistakes show when `checkJs` is on. Rules for another app's routes, as in a package or a test, are `AnyRule`.

## Reference

Every field is optional.

- `withType` (`NavigationType | NavigationType[]`): How it started.
- `direction` (`'forward' | 'back'`): Which way through history.
- `fromRouteId` (`RouteId | RouteId[]`): Route ids it leaves.
- `toRouteId` (`RouteId | RouteId[]`): Route ids it reaches.
- `when` (`(passage) => boolean`): Any other test, asked last.
- `transition` (`{ function, params? }`): A Svelte transition, played both ways.
- `intro` (`{ function, params? }`): The new page's way in.
- `outro` (`{ function, params? }`): The old page's way out.
- `onintrostart, onintroend` (`(event) => void`): As the new page starts and finishes coming in.
- `onoutrostart, onoutroend` (`(event) => void`): As the old page starts and finishes going out.
