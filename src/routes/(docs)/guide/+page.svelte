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
		PAPER,
		RAW,
		RULES,
		TWO_BOXES,
		WRAPPERS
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
			name: 'raw_fly',
			type: '{ x?, y? }',
			about:
				"Moves a page. Going out, it ends at the values you give. Coming in, it starts from them. x and y are in px, or a string with a unit. '100%' is the page's own width or height, which for a long page is several screens. '120dvh' takes it just off the screen, also on an iPhone, where the page shows behind Safari's toolbar too."
		},
		{
			name: 'raw_scale',
			type: '{ start? }',
			about:
				'Resizes a page, to or from start (0). 1 is its full size. It shrinks towards the middle of what is on screen of the page.'
		},
		{
			name: 'raw_fade',
			type: '{ opacity? }',
			about:
				'Fades a page, to or from opacity (0). With opacity: 1, a page going out stays fully visible while another comes in on top.'
		},
		{
			name: 'raw_blur',
			type: '{ amount? }',
			about: 'Blurs a page, to or from amount, in px (5).'
		},
		{
			name: 'gi_thaw',
			type: '{ y?, amount? }',
			about:
				'A page comes in from a blur and a small drift, and leaves the same way. y is the drift in rem (0.75), amount the blur in px (6).'
		},
		{
			name: 'gi_grow',
			type: '{ cut?, reveal? }',
			about:
				"A page grows out of the tile that leads to it, and shrinks back into it. cut is how much of the tile's top right corner is cut off, in rem (0). reveal scrolls the tile or picture on the arriving page into view first (false)."
		},
		{
			name: 'gi_sink',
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
			It needs SvelteKit 3 and Svelte 5. In some older browsers, <code>scroll</code> has
			<a href={hrefOf('scroll')}>two limits</a> until SvelteKit takes two changes.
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

		<h2 id="layout">What it adds to your layout</h2>
		<p>
			Say your layout has a footer after <code>PageTransitions</code>. It stands right below the
			page, however long the page is, as it would without Glowing Ice. When you follow a link, the
			footer moves at once to where the new page ends, and the old page goes out over it, at the
			size it had. A nested layout can have a footer of its own, and that works the same way.
		</p>
		<p>
			Each <code>PageTransitions</code> adds three elements: <code>.glowing-ice</code>, in it a
			<code>.glowing-ice-page</code> for each page, and in that a
			<code>.glowing-ice-stage</code>. The stage holds what your layout renders: a page, or a nested
			layout. A few things are different in there:
		</p>
		<ul>
			<li>
				<strong>Auto margins make a page narrow.</strong> The stage is a flex column. If a page's
				outermost element has <code>max-width: 40rem; margin: 0 auto</code>, it gets only as wide as
				its text. Add <code>width: 100%</code>.
			</li>
			<li>
				<strong>Margins add up.</strong> If a page starts with two paragraphs, each with a margin of 20px,
				they stand 40px apart, not 20. Inside an element of the page's own, margins collapse as usual.
			</li>
			<li>
				<strong>A fixed height holds the page too.</strong> In a layout with
				<code>height: 100dvh</code>, a long page runs on over the footer, and an element in it can
				come out shorter than the height you gave it. Use
				<code>min-height: 100dvh</code>, or let each page
				<a href={hrefOf('scroll')}>scroll on its own stage</a>.
			</li>
			<li>
				<strong>A fixed bar can jump.</strong> Say a page has a bar with
				<code>position: fixed; bottom: 0</code>. While a transition moves or blurs the page, the
				browser puts the bar at the bottom of the page, not of the screen. Put such a bar in your
				layout, outside <code>PageTransitions</code>.
			</li>
		</ul>
		<p>
			Say the background is on <code>&lt;body&gt;</code>. There is only one of it, behind both
			pages, so while they pass, the text of one shows through the other. Put the background on an
			element of your own inside <code>PageTransitions</code>, and each page brings its own:
		</p>
		<Code file="src/routes/+layout.svelte" code={PAPER} />
		<p>
			Don't put it on <code>.glowing-ice-page</code>. That element stands still while its page comes
			in, so the background would be there before the page.
		</p>

		<h2 id="wrappers">Style what it adds</h2>
		<p>
			You can style the three elements in your own CSS. Say each page scrolls on its stage, and on
			an iPhone the last line ends up under the bar at the bottom of the screen. Give the stage some
			room there:
		</p>
		<Code file="src/routes/+layout.svelte" code={WRAPPERS} />
		<p>
			Every <code>PageTransitions</code> has the same classes, in nested layouts too. A rule for
			<code>.glowing-ice-stage</code> alone styles all of them, so the padding would be there once
			for each layout, one inside the other. The rule above starts at this layout's own
			<code>main</code> and goes down one element at a time, so it is for this one only.
		</p>
		<p>There are two more names to style by:</p>
		<ul>
			<li>
				<code>.glowing-ice-page--leaving</code> is on a <code>.glowing-ice-page</code> while its page
				goes out.
			</li>
			<li>
				<code>--gi-middle</code> is how far down a page the middle of what's on screen is. A page
				scales about that point. To turn pages like a door, set
				<code>transform-origin: left var(--gi-middle)</code> on both
				<code>.glowing-ice-page</code> and <code>.glowing-ice-stage</code>.
			</li>
		</ul>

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

		<h2 id="transitions">Transitions it comes with</h2>
		<p>
			Seven come from <code>glowing-ice/transitions</code>, apart from the component, so an app that
			doesn't use them doesn't load them. Each also takes <code>delay</code>,
			<code>duration</code> and <code>easing</code>.
		</p>
		<Fields fields={TRANSITIONS} />
		<p>
			<code>gi_grow</code> and <code>gi_sink</code> make a pair: one page opens out of a tile while the
			other sinks under it, and the way back is the same, reversed.
		</p>
		<Code file="src/routes/transitionRules.js" code={GROW} />
		<p>
			<code>gi_grow</code> finds its two ends by name: <code>data-gi-grow-tile</code> on the tile,
			<code>data-gi-grow-stage</code> around the page's own picture.
		</p>
		<Code code={GROW_MARKS} />

		<h2 id="raw">Don't use Svelte's fly, fade and scale for page transitions</h2>
		<p>Use the <code>raw_</code> functions instead. Svelte's have four problems:</p>
		<ul>
			<li>
				<strong>They change the opacity you ask for.</strong> Svelte multiplies it by the opacity
				the element already has. If that is 0.35 and you ask for 0.8, you get 0.28. Svelte
				<a href="https://github.com/sveltejs/svelte/issues/15701">does this on purpose</a>.
			</li>
			<li>
				<strong>They can end in the wrong place.</strong> This happens when an element leaves while
				it is still arriving. Glowing Ice <a href="#left-early">prevents it for pages</a>, but not
				for other elements.
			</li>
			<li>
				<strong>They fade when you didn't ask.</strong> <code>fly</code>, <code>scale</code> and
				<code>blur</code> also fade the page, unless you add <code>opacity: 1</code>.
			</li>
			<li>
				<strong>They can't be combined.</strong> <code>fly</code> and <code>scale</code> both set
				<code>transform</code>, so one replaces the other.
			</li>
		</ul>
		<p>
			The <code>raw_</code> functions use your values exactly, and each does one thing.
			<code>compose</code> makes one transition out of several:
		</p>
		<Code code={RAW} />
		<p>
			Params next to <code>compose</code>, such as <code>duration</code>, go to every part. All of
			this works on any element, not only on pages. The
			<a href={hrefOf('transitions')}>Transitions page</a> plays Svelte's functions and the raw ones side
			by side.
		</p>

		<h2 id="your-own">Bring your own transition</h2>
		<p>
			A rule can use any Svelte transition: the ones above, one from
			<code>svelte/transition</code>, or your own. Here is a simple version of
			<code>gi_thaw</code>, which these pages use:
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
			<code>node</code> is a different element each way. When a page comes in, it is the page's
			<code>.glowing-ice-stage</code>. When a page goes out, it is the
			<code>.glowing-ice-page</code> around that. The reason is
			<a href="#left-early">explained below</a>.
		</p>
		<p>
			Measure what is on screen, not only where it is. A tile scrolled off the field, or a plate the
			page was read past, is still in the layout, but there is nothing to see there to grow from. <code>
				gi_grow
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
			tile shows the same one. <code>gi_grow</code> reframes the plate's picture as the tile's at
			the small end, in <code>tick</code>, which Svelte calls from the same animation as
			<code>css</code>, so the drawing lands where the tile's is and doesn't jump. It also keeps the
			tile from moving until the page has landed. A tile that moves or zooms on hover would no
			longer be where the transition measured it.
		</p>

		<h2 id="left-early">When a page leaves before it has arrived</h2>
		<p>
			A visitor can follow a link while a page is still coming in. Most transitions don't expect
			that. Svelte's <code>fly</code> ends in the wrong place, and a simple transition like the one above
			jumps as it starts.
		</p>
		<p>
			<code>PageTransitions</code> prevents both, with any transition. It puts each page in two
			elements. The inner one, <code>.glowing-ice-stage</code>, plays the way in. The outer one,
			<code>.glowing-ice-page</code>, plays the way out, and doesn't move while the page arrives. So
			the page leaves from where it is on screen, and ends where your rule says.
		</p>
		<p>You can do the same without Glowing Ice, wherever one element replaces another:</p>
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
				mistake. It still hears keys through <code>&lt;svelte:window onkeydown&gt;</code>, though,
				and hears them before the new page does. If your pages have such keys, begin the handler
				with a check that its page is still the current one, such as
				<code>if (page.params.slug !== data.slug) return</code>, with <code>page</code> from
				<code>$app/state</code>.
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
