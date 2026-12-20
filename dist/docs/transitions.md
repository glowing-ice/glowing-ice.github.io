# Glowing Ice — Transitions: Exact Values You Can Combine

Svelte's `fade`, `fly` and `scale` don't always do what you ask, and you can't combine them. `raw_fade`, `raw_fly` and `raw_scale` do exactly what you ask, and `compose` combines them. Try the four examples, or see [all the transitions](guide.md#transitions) that come with Glowing Ice.

[Try it live](https://glowing-ice.github.io/transitions)

## When to use which

Say your card has opacity 0.35 in your CSS. You add `transition:fade`, and it fades in to 0.35. You didn't have to tell Svelte. That's nice.

Now say you write a carousel that other people install, and it fades the old slide to 0.8. That works until someone's slide has opacity 0.35. It ends at 0.28, and you get a bug report.

So for your own card, use Svelte's. For something other people will use, use the raw ones. Svelte has the same choice for state: `$state` and `$state.raw`.

## Why 0.8 ends at 0.28

Svelte multiplies your opacity by the one the card already has: 0.8 × 0.35 is 0.28. You wanted the card to get stronger, and it gets fainter. [That's on purpose](https://github.com/sveltejs/svelte/issues/15701). It's also why `transition:fade` knows to stop at 0.35.

With `raw_fade`, 0.8 is 0.8.

## Why the card ends in the wrong place

Click a link while a page is still sliding in, and the page has to turn around halfway. Svelte looks at where the page is right now and thinks that's where it belongs. So it ends in the wrong place. In the example, the card ends about half a card too far to the right.

`raw_fly` also starts from where the card is, so nothing jumps. But it ends where you told it to.

You only get this problem with a separate `in:` and `out:`. With a single `transition:`, Svelte plays the same animation backwards, and that works.

## Why you can't combine fly and scale

Both write to the same CSS property, `transform`. Use both, and the second one wins: the card shrinks but never moves. They also fade the card, unless you add `opacity: 1`.

Each raw function has a property to itself: `translate`, `scale`, `opacity` or `filter`. So `compose` can put them together:

```svelte
<script>
	import { compose, raw_fly, raw_scale } from 'glowing-ice/transitions';

	const leave = compose([raw_fly, { x: '-30%' }], [raw_scale, { start: 0.7 }]);
</script>

<div out:leave={{ duration: 400 }}>…</div>
```

Here both take 400 ms. You can also give each one its own `delay`, `duration` and `easing`, and add transitions you wrote yourself. Just don't combine two that write to the same property.

## Why the background shows through

One page fades out while the next fades in. Halfway through, you can see through both of them, and about a quarter of the background shows. Svelte has had [an open issue](https://github.com/sveltejs/svelte/issues/6668) about this since 2021.

To avoid it, don't fade the old page. Keep it visible and fade the new one in on top. The new page has to cover the old one for this to work. As a Glowing Ice rule:

```js
{
	intro: { function: raw_fade },
	outro: { function: raw_fade, params: { opacity: 1 } }
}
```

## If you want to keep Svelte's functions

You can still make the card end in the right place. Use two elements, one inside the other. Put `out:` on the outer one and `in:` on the inner one. The outer one doesn't move while the inner one slides in, so Svelte measures the right place:

```svelte
{#key view}
	<!-- Plays the way out. It doesn't move while the page arrives. -->
	<div out:fly={{ x: '-30%', opacity: 0.5 }}>
		<!-- Plays the way in. -->
		<div in:fade>…</div>
	</div>
{/key}
```

Glowing Ice does this for [every page](guide.md#left-early), so you can use any transition in your rules.

## We'd love to see this in Svelte

Then you won't need ours. Until then, they work on any element, not just on pages, and they're MIT licensed. [Read the code](https://github.com/glowing-ice/glowing-ice.github.io/blob/main/src/lib/transitions.js).
