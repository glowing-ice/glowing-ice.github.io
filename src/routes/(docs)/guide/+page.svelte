<script>
	import Code from '../Code.svelte';
	import Fields from '../Fields.svelte';
	import { hrefOf } from '../place.js';
	import {
		BACK,
		BREAK_UP,
		CUSTOM,
		GROW,
		GROW_MARKS,
		INSTALL,
		LAYOUT,
		NESTED,
		RULES,
		TWO_BOXES
	} from '../samples.js';

	const PROPS = [
		{
			name: 'rules',
			type: 'Rule[]',
			about: 'The rules, in order. Without any, pages swap at once.'
		},
		{
			name: 'scope',
			type: 'string',
			about:
				"For an instance in a deeper layout: that layout's route id, checked against your app's.",
			href: hrefOf('scope')
		},
		{
			name: 'scroll',
			type: 'boolean',
			about:
				'Each page scrolls on its own stage, not with the document, and back and forward return to where it was. It needs a height to fill.',
			href: hrefOf('scroll')
		},
		{
			name: 'debug',
			type: 'boolean',
			about:
				'Logs each navigation, its route ids and the rule it matched. The logs are warnings, which Vite also prints in the terminal when a coding agent runs the dev server.'
		},
		{ name: 'children', type: 'Snippet', about: "The layout's children." }
	];

	const TRANSITIONS = [
		{
			name: 'thaw',
			type: '{ y?, amount? }',
			about:
				'A page comes in from a blur and a small drift, and leaves the same way. y is the drift in rem (0.75), amount the blur in px (6).'
		},
		{
			name: 'grow',
			type: '{ cut?, reveal? }',
			about:
				"A page grows out of the tile that leads to it, and shrinks back into it. cut is how much of the tile's top right corner is cut off, in rem (0). reveal scrolls the tile or picture on the arriving page into view first (false)."
		},
		{
			name: 'sink',
			type: '{ depth?, dim? }',
			about:
				'The page under a growing one sinks back and dims; on its way back in it only brightens. depth is how much smaller it gets (0.05), dim how much darker (0.5).'
		}
	];
</script>

<article class="gi-page">
	<header class="gi-measure">
		<a class="home" href={hrefOf()}>Glowing Ice</a>
		<h1 class="gi-title">Guide</h1>
		<p class="gi-lead">
			Put <code>PageTransitions</code> around a layout and list your rules. The page you leave and the
			page you reach share the screen for one transition, and your rules say which one plays.
		</p>
	</header>

	<div class="gi-measure gi-prose">
		<p class="came">
			If you came from the landing page, you saw it break up over this one. That is a single rule,
			with <a href="#your-own">a transition of this site's own</a>:
		</p>
		<Code file="src/routes/siteRules.js" code={BREAK_UP} />

		<h2>Install</h2>
		<p>
			Glowing Ice is a prerelease until SvelteKit takes two changes that <code>scroll</code> needs
			in browsers without the Navigation API (<a href={hrefOf('scroll')}>what they fix</a>). Until
			then, install its <code>next</code> version:
		</p>
		<Code code={INSTALL} />

		<h2>Wrap a layout</h2>
		<p>
			Put <code>PageTransitions</code> around a layout's children. Whenever a navigation changes the page
			under that layout, the old page and the new one pass on a shared stage.
		</p>
		<Code file="src/routes/+layout.svelte" code={LAYOUT} />
		<p>
			Then list your rules. A rule names the navigations it is for and the transition to play. They
			are tried in order and the first that matches wins; a rule with no conditions matches
			anything, so it goes last, as a fallback. A navigation no rule matches swaps the page at once.
		</p>
		<Code file="src/routes/transitionRules.js" code={RULES} />
		<p>
			<code>defineRules</code> returns the list as it is. It is there for your editor, which can
			then offer your app's route ids and each transition's params, and
			<a href="{hrefOf('rules')}#checked">find a mistake in them</a>.
		</p>
		<p>
			<a href={hrefOf('rules')}>Rules</a> takes one app's rules apart, a condition at a time, with a matcher
			to try them on.
		</p>

		<h2>Nested layouts</h2>
		<p>
			A layout further down can run a <code>PageTransitions</code> of its own, with its own rules.
			Give it
			<code>scope</code>, the route id of its layout, and the instances above leave every navigation
			inside that layout to it, so the layout's own chrome stays put while its pages pass.
		</p>
		<Code file="src/routes/docs/+layout.svelte" code={NESTED} />
		<p>
			<a href={hrefOf('scope')}>Scope</a> maps an app that nests four, and shows which one plays which
			navigation.
		</p>

		<h2>Pages that scroll</h2>
		<p>
			While two pages pass, they share the screen, but not their places: the old one leaves from
			where you were, and the new one starts at its top. When the document scrolls, that needs
			nothing from you. With <code>scroll</code>, each page scrolls on a stage of its own instead,
			so the layout around it stays still, and back and forward return each to where it was. The
			stage needs a height to fill, so the layout around it is as tall as the window.
			<a href={hrefOf('scroll')}>Scroll</a> shows why it matters, side by side.
		</p>

		<h2>Back and forward</h2>
		<p>
			The browser's back and forward buttons are <code>'popstate'</code> navigations, and a rule can
			ask for one by <code>direction</code>: <code>'back'</code> for the back button,
			<code>'forward'</code> for everything else. A pair of rules plays a passage one way going forward
			and the other way coming back.
		</p>
		<Code code={BACK} />
		<p>
			A swipe back or forward on a phone or a trackpad is often animated by the browser itself,
			which slides the pages for you. Glowing Ice doesn't play the move a second time: after such a
			swipe the page swaps at once, as it does for less motion, and the rules' hooks still run.
		</p>
		<p>
			When route ids are not enough, a rule can test the navigation itself with <code>when</code>:
			the demo's five forms of ice share one route, and slide left or right by comparing their
			order.
		</p>

		<h2>Transitions it comes with</h2>
		<p>
			Three come from <code>glowing-ice/transitions</code>, apart from the component, so an app that
			doesn't use them doesn't load them. Each also takes <code>delay</code>,
			<code>duration</code> and <code>easing</code>.
		</p>
		<Fields fields={TRANSITIONS} />
		<p>
			<code>grow</code> and <code>sink</code> make a pair: one page opens out of a tile while the other
			sinks under it, and the way back is the same, reversed.
		</p>
		<Code file="src/routes/transitionRules.js" code={GROW} />
		<p>
			<code>grow</code> finds its two ends by name: <code>data-gi-grow-tile</code> on the tile,
			<code>data-gi-grow-stage</code> around the page's own picture.
		</p>
		<Code code={GROW_MARKS} />

		<h2 id="your-own">Bring your own transition</h2>
		<p>
			A rule plays any Svelte transition: <code>fade</code>, <code>fly</code>, <code>scale</code>,
			<code>blur</code>, <code>slide</code>, or one of your own. These pages thaw in with this one:
		</p>
		<Code file="transitions.js" code={CUSTOM} />
		<p>
			A transition may also return a function, which Svelte calls a moment later, once both pages
			are on the stage. The demo's forms of ice grow out of their tiles that way: the function finds
			the tile in the page being left, and starts from it. The landing page's transition does
			without <code>css</code>: it lays copies of the page over it, each cut to a shard, and moves
			them from <code>tick</code>.
		</p>
		<p>
			Coming in, a transition gets the page's stage as its node; going out, the box around that
			stage. <a href="#left-early">Why there are two</a> is below.
		</p>
		<p>
			Measure what is on screen, not only where it is. A tile scrolled off the field, or a plate the
			page was read past, is still in the layout, but there is nothing to see there to grow from. <code>
				grow
			</code>
			grows from a tile while any of it is in sight, and lands on what shows of it; the plate needs half,
			as what is in sight of it is what shrinks. Otherwise it thaws. Asked to with
			<code>reveal: true</code>, it scrolls the page coming in to its end first; never the page
			going out, which is on screen.
		</p>
		<p>
			Then match what is drawn, not only the boxes. A plate that runs the length of a long page is
			mostly out of sight, so it is what is in sight of it that shrinks onto the tile. And a picture
			that covers its box is framed by that box: a tall plate shows its drawing larger than a wide
			tile shows the same one. <code>grow</code> reframes the plate's picture as the tile's at the
			small end, in <code>tick</code>, which Svelte calls from the same animation as
			<code>css</code>, so the drawing lands where the tile's is and doesn't jump. It also holds the
			tile still till the page has landed. A transition measures once, and a hover can move the tile
			after that: going back, the field returns under a pointer that rested where the tile is, and
			the tile's zoom would play under the shrinking page.
		</p>

		<h2 id="left-early">A page left before it has arrived</h2>
		<p>
			Svelte's <code>fade</code>, <code>fly</code>, <code>scale</code> and <code>blur</code> take an
			element as they find it for how it looks at rest, and work from there: <code>fly</code> to an
			<code>opacity</code> of 0.5 ends at half of what the element has. That is
			<a href="https://github.com/sveltejs/svelte/issues/15701">by design</a>, and it suits an
			element that is at rest. One your CSS draws at 0.8 fades from 0.8, and you needn't say so.
		</p>
		<p>
			A page that is told to leave while it still arrives is not at rest. Half faded in, it would
			end at 0.25 by that <code>fly</code>; half slid in, it would end half a screen off. A
			transition that doesn't look at the element, as the one above doesn't, ends right but jumps as
			it starts.
		</p>
		<p>
			So <code>PageTransitions</code> gives each page two boxes. It arrives on the inner one, its stage,
			and leaves by the outer one, which is always at rest. What the two do adds up: the page goes on
			from where you see it to where its rule says, whichever transitions play.
		</p>
		<p>
			It takes nothing from Svelte but <code>in:</code> and <code>out:</code>, so it works without
			Glowing Ice too, wherever one thing replaces another and comes and goes in different ways:
		</p>
		<Code code={TWO_BOXES} />

		<h2>Props</h2>
		<Fields fields={PROPS} />

		<h2>Accessibility</h2>
		<ul>
			<li>
				When the visitor asks for less motion (<code>prefers-reduced-motion: reduce</code>), pages
				swap at once. The rules' hooks still run.
			</li>
			<li>
				The page on its way out is inert while it goes, so it can't be clicked or focused by
				mistake.
			</li>
			<li>
				Focus and announcements stay SvelteKit's: after a navigation, focus returns to the top of
				the document and the new title is announced.
			</li>
		</ul>

		<h2>Status</h2>
		<p>
			An early release, for SvelteKit 3 and Svelte 5: the names may still change. It does not use
			the View Transitions API yet.
		</p>
		<p>
			By <a href="https://andriytyurnikov.me">Andriy Tyurnikov</a>, under the MIT licence. The
			source is
			<a href="https://github.com/glowing-ice/glowing-ice.github.io">on GitHub</a>.
		</p>
	</div>
</article>

<style>
	.came {
		margin-top: 1.75rem;
	}

	/* The way back to the landing page where the bar has no mark: on an upright screen. */
	.home {
		display: none;
		margin-bottom: 0.75rem;
		font-size: 1.125rem;
		font-stretch: 125%;
		font-weight: 700;
		letter-spacing: -0.01em;
		line-height: 2.75rem;
		text-decoration: none;
	}

	@media (orientation: portrait) {
		.home {
			display: inline-block;
		}
	}
</style>
