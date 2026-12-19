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
			Svelte's <code>fly</code>, <code>scale</code> and <code>fade</code> change the values you give
			them, and they can't be combined. <code>raw_fly</code>, <code>raw_scale</code> and
			<code>raw_fade</code> use your values exactly, and <code>compose</code> puts them together.
			Play the four examples to compare them, or see
			<a href="{hrefOf('guide')}#transitions">all the transitions</a> that come with Glowing Ice.
		</p>
	</header>

	<div class="wide"><CompareLab /></div>

	<div class="gi-measure gi-prose">
		<h2>Two jobs, two kinds of transition</h2>
		<p>
			Svelte's transitions are made for using on your own elements. You write
			<code>transition:fade</code>, and it adapts to your CSS. If the element's normal opacity is
			0.35, you don't have to say so. For that job, this is the right choice.
		</p>
		<p>
			A library has a different job. It plays transitions on elements it has never seen, with values
			that someone else wrote. The same values have to give the same result every time. If the
			transition adapts to the element, they don't.
		</p>
		<p>
			One function can't do both jobs well. Svelte already has two versions of its state for a
			similar reason: <code>$state</code> is the convenient one, and <code>$state.raw</code> leaves your
			data as it is. Transitions could have the same. That is why ours are called raw.
		</p>

		<h2>Svelte changes the opacity you ask for</h2>
		<p>
			Svelte multiplies your <code>opacity</code> by the opacity the element already has. If an element
			has opacity 0.35 and you ask for 0.8, it ends at 0.28. It gets fainter, although you asked for the
			opposite.
		</p>
		<p>
			Svelte <a href="https://github.com/sveltejs/svelte/issues/15701">does this on purpose</a>. It
			helps when an element that is 0.35 in your CSS should simply fade in, because it stops at 0.35
			by itself. It doesn't help when you need an exact value.
		</p>
		<p><code>raw_fade</code> uses the number you give it.</p>

		<h2>Svelte can end in the wrong place</h2>
		<p>
			This happens when an element has separate <code>in:</code> and <code>out:</code> transitions, and
			has to leave while it is still arriving. Svelte measures where the element is at that moment, and
			treats that as its normal place. In the example, the card is halfway in when it leaves, so it ends
			about half its width too far to the right.
		</p>
		<p>
			The raw functions also start from where the element is, so it doesn't jump. But it always ends
			where you told it to.
		</p>
		<p>
			A single <code>transition:</code> doesn't have this problem, because Svelte plays the same animation
			backwards.
		</p>

		<h2>Svelte's functions can't be combined</h2>
		<p>
			<code>fly</code> and <code>scale</code> both set the CSS <code>transform</code> property. If
			you use both on one element, the second replaces the first. In the example, the card shrinks
			but doesn't move. Both also fade the element, unless you add <code>opacity: 1</code>.
		</p>
		<p>
			Each raw function does one thing and sets one property. <code>raw_fly</code> sets
			<code>translate</code>, <code>raw_scale</code> sets <code>scale</code>,
			<code>raw_fade</code> sets <code>opacity</code>, and <code>raw_blur</code> sets
			<code>filter</code>. So <code>compose</code> can make one transition out of several:
		</p>
		<Code code={COMPOSE} />
		<p>
			The duration here goes to both parts. A part can also have its own <code>delay</code>,
			<code>duration</code> and <code>easing</code>. Your own transitions can be parts too, as long
			as no two parts set the same property.
		</p>

		<h2>Two fades let the background show through</h2>
		<p>
			When one page fades out while another fades in, both are half transparent in the middle, and
			about a quarter of the background shows through. Svelte has had
			<a href="https://github.com/sveltejs/svelte/issues/6668">an open issue</a> about this since 2021.
		</p>
		<p>
			Use <code>raw_fade</code> with <code>opacity: 1</code> on the old page. It then stays fully visible
			while the new one fades in on top. This works when the new page covers the old one. As a Glowing
			Ice rule:
		</p>
		<Code code={RAW_OVER} />

		<h2>Fix the wrong place with Svelte's functions</h2>
		<p>
			You can keep Svelte's functions and still end in the right place. Use two elements, one inside
			the other, with
			<code>out:</code> on the outer one and <code>in:</code> on the inner one. The outer element doesn't
			move while the inner one arrives, so Svelte measures it correctly:
		</p>
		<Code code={TWO_BOXES} />
		<p>
			<code>PageTransitions</code> does this for
			<a href="{hrefOf('guide')}#left-early">every page</a>, so your rules can use any transition.
		</p>

		<h2>If Svelte adds this</h2>
		<p>
			The raw functions are built on Svelte's <code>in:</code> and <code>out:</code>, and those work
			well. They keep an element on screen until its transition has finished. We would like Svelte
			to have functions like these too. If it gets them, you won't need ours.
		</p>
		<p>
			Until then, ours work on any element, not only on pages. They are under the MIT licence:
			<a
				href="https://github.com/glowing-ice/glowing-ice.github.io/blob/main/src/lib/transitions.js"
			>
				read the code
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
