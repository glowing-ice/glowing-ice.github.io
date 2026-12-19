<script>
	/*
	 * Compares Svelte's fly, fade and scale with the raw ones, live, and explains the differences. It
	 * is written for anyone who uses Svelte, including people who don't use Glowing Ice.
	 */
	import Code from '../Code.svelte';
	import { hrefOf } from '../place.js';
	import { COMPOSE, RAW_OVER, TWO_BOXES } from '../samples.js';
	import CompareLab from './CompareLab.svelte';
</script>

<article class="gi-page">
	<header class="gi-measure">
		<h1 class="gi-title">Transitions</h1>
		<p class="gi-lead">
			Svelte's <code>fade</code>, <code>fly</code> and <code>scale</code> don't always do what you
			ask, and you can't combine them. <code>raw_fade</code>, <code>raw_fly</code> and
			<code>raw_scale</code>
			do exactly what you ask, and <code>compose</code> combines them. Try the four examples, or see
			<a href="{hrefOf('guide')}#transitions">all the transitions</a> that come with Glowing Ice.
		</p>
	</header>

	<div class="wide"><CompareLab /></div>

	<div class="gi-measure gi-prose">
		<h2>When to use which</h2>
		<p>
			Say your card has opacity 0.35 in your CSS. You add <code>transition:fade</code>, and it fades
			in to 0.35. You didn't have to tell Svelte. That's nice.
		</p>
		<p>
			Now say you write a carousel that other people install, and it fades the old slide to 0.8.
			That works until someone's slide has opacity 0.35. It ends at 0.28, and you get a bug report.
		</p>
		<p>
			So for your own card, use Svelte's. For something other people will use, use the raw ones.
			Svelte has the same choice for state: <code>$state</code> and <code>$state.raw</code>.
		</p>

		<h2>Why 0.8 ends at 0.28</h2>
		<p>
			Svelte multiplies your opacity by the one the card already has: 0.8 × 0.35 is 0.28. You wanted
			the card to get stronger, and it gets fainter.
			<a href="https://github.com/sveltejs/svelte/issues/15701">That's on purpose</a>. It's also why
			<code>transition:fade</code> knows to stop at 0.35.
		</p>
		<p>With <code>raw_fade</code>, 0.8 is 0.8.</p>

		<h2>Why the card ends in the wrong place</h2>
		<p>
			Click a link while a page is still sliding in, and the page has to turn around halfway. Svelte
			looks at where the page is right now and thinks that's where it belongs. So it ends in the
			wrong place. In the example, the card ends about half a card too far to the right.
		</p>
		<p>
			<code>raw_fly</code> also starts from where the card is, so nothing jumps. But it ends where you
			told it to.
		</p>
		<p>
			You only get this problem with a separate <code>in:</code> and <code>out:</code>. With a
			single
			<code>transition:</code>, Svelte plays the same animation backwards, and that works.
		</p>

		<h2>Why you can't combine fly and scale</h2>
		<p>
			Both write to the same CSS property, <code>transform</code>. Use both, and the second one
			wins: the card shrinks but never moves. They also fade the card, unless you add
			<code>opacity: 1</code>.
		</p>
		<p>
			Each raw function has a property to itself: <code>translate</code>, <code>scale</code>,
			<code>opacity</code> or <code>filter</code>. So <code>compose</code> can put them together:
		</p>
		<Code code={COMPOSE} />
		<p>
			Here both take 400 ms. You can also give each one its own <code>delay</code>,
			<code>duration</code> and <code>easing</code>, and add transitions you wrote yourself. Just
			don't combine two that write to the same property.
		</p>

		<h2>Why the background shows through</h2>
		<p>
			One page fades out while the next fades in. Halfway through, you can see through both of them,
			and about a quarter of the background shows. Svelte has had
			<a href="https://github.com/sveltejs/svelte/issues/6668">an open issue</a> about this since 2021.
		</p>
		<p>
			To avoid it, don't fade the old page. Keep it visible and fade the new one in on top. The new
			page has to cover the old one for this to work. As a Glowing Ice rule:
		</p>
		<Code code={RAW_OVER} />

		<h2>If you want to keep Svelte's functions</h2>
		<p>
			You can still make the card end in the right place. Use two elements, one inside the other.
			Put
			<code>out:</code> on the outer one and <code>in:</code> on the inner one. The outer one doesn't
			move while the inner one slides in, so Svelte measures the right place:
		</p>
		<Code code={TWO_BOXES} />
		<p>
			Glowing Ice does this for <a href="{hrefOf('guide')}#left-early">every page</a>, so you can
			use any transition in your rules.
		</p>

		<h2>We'd love to see this in Svelte</h2>
		<p>
			Then you won't need ours. Until then, they work on any element, not just on pages, and they're
			MIT licensed. <a
				href="https://github.com/glowing-ice/glowing-ice.github.io/blob/main/src/lib/transitions.js"
			>
				Read the code
			</a>.
		</p>
	</div>
</article>

<style>
	.wide {
		max-width: 60rem;
		margin-inline: auto;
	}
</style>
