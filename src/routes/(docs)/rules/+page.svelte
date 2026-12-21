<script>
	/*
	 * Rules, by example: one small photo journal's rules, tried live in the matcher, then
	 * taken apart a condition at a time, each with the navigations it decides. A reference
	 * list closes the page.
	 */
	import Code from '../Code.svelte';
	import Fields from '../Fields.svelte';
	import { hrefOf } from '../place.js';
	import {
		CHECKED,
		DIRECTION,
		HOOKS,
		ORDER,
		OWN,
		ROUTE_IDS,
		ROUTES,
		SIDES,
		TYPES,
		WHEN
	} from '../samples.js';
	import Examples from './Examples.svelte';
	import Matcher from './Matcher.svelte';

	const PASSAGE = [
		{ name: 'type', type: 'NavigationType', about: "'link', 'goto', 'popstate' or 'form'." },
		{ name: 'direction', type: "'forward' | 'back'", about: "'back' only for the back button." },
		{
			name: 'delta',
			type: 'number | undefined',
			about: 'For popstate: history entries moved; -1 is one back.'
		},
		{
			name: 'from, to',
			type: 'NavigationTarget | null',
			about:
				"SvelteKit's own: url, params and route.id. from is null on the first page, and to is always the page that arrives."
		}
	];

	const REFERENCE = [
		{ name: 'withType', type: 'NavigationType | NavigationType[]', about: 'How it started.' },
		{ name: 'direction', type: "'forward' | 'back'", about: 'Which way through history.' },
		{ name: 'fromRouteId', type: 'RouteId | RouteId[]', about: 'Route ids it leaves.' },
		{ name: 'toRouteId', type: 'RouteId | RouteId[]', about: 'Route ids it reaches.' },
		{ name: 'when', type: '(passage) => boolean', about: 'Any other test, asked last.' },
		{
			name: 'transition',
			type: '{ function, params? }',
			about: 'A Svelte transition, played both ways.'
		},
		{ name: 'intro', type: '{ function, params? }', about: "The new page's way in." },
		{ name: 'outro', type: '{ function, params? }', about: "The old page's way out." },
		{
			name: 'onintrostart, onintroend',
			type: '(event) => void',
			about: 'As the new page starts and finishes coming in.'
		},
		{
			name: 'onoutrostart, onoutroend',
			type: '(event) => void',
			about: 'As the old page starts and finishes going out.'
		}
	];
</script>

<article class="gi-page rules">
	<header class="gi-measure">
		<h1 class="gi-title">Rules</h1>
		<p class="gi-lead">
			A rule says which navigations it is for, and what plays. One example runs through this page:
			the rules of a small photo journal. Pick a navigation and watch it matched.
		</p>
	</header>

	<div class="wide"><Matcher /></div>

	<div class="gi-measure gi-prose">
		<h2>Where it leaves, where it arrives</h2>
		<p>
			<code>fromRouteId</code> and <code>toRouteId</code> name routes the way SvelteKit's
			<code>page.route.id</code> does. Opening a photo is a navigation from the grid to a photo, and only
			that:
		</p>
		<Code code={ROUTES} />
		<Examples
			cases={[
				{ id: 'open' },
				{
					id: 'back-grid',
					why: 'Not Open a photo: it leaves a photo, and arrives at the grid.'
				}
			]}
		/>
		<p>
			A route id keeps its groups and its params' names. A list matches any of its ids, and a rule
			that leaves one out matches any route.
		</p>
		<Code code={ROUTE_IDS} />
		<p>
			Rules go by the page, not by the address. A shallow navigation, <code>goto</code> with
			<code>shallow: true</code>, changes the address and leaves the page, so no rule is asked. When
			Back returns to a page with such an address over it, <code>toRouteId</code> is that page's.
		</p>

		<h2>How it started</h2>
		<p>
			<code>withType</code> is the navigation's type: <code>'link'</code>, <code>'goto'</code>,
			<code>'popstate'</code> for the browser's buttons, or <code>'form'</code>. A rule without a
			transition plays nothing, so the journal's first rule lets a form's answer replace the page at
			once:
		</p>
		<Code code={TYPES} />
		<Examples cases={[{ id: 'sign-in' }]} />

		<h2>Back or forward</h2>
		<p>
			<code>direction</code> is <code>'back'</code> for the back button and <code>'forward'</code>
			for everything else: links, <code>goto</code>, forms and the forward button. The journal's
			pages come from the left whenever the reader goes back:
		</p>
		<Code code={DIRECTION} />
		<Examples
			cases={[
				{ id: 'back-grid' },
				{ id: 'about', why: "A link goes forward, so Back doesn't match; the fallback plays." }
			]}
		/>

		<h2>Anything else: when</h2>
		<p>
			When routes, types and direction can't tell two navigations apart, <code>when</code> can. It is
			asked last, with the navigation itself. Photo 3 to photo 4 and photo 4 to photo 3 share their routes;
			their params differ:
		</p>
		<Code code={WHEN} />
		<Examples
			cases={[{ id: 'next' }, { id: 'back-photo', why: 'The mirror rule, with < in place of >.' }]}
		/>
		<p>Here is what <code>when</code> receives:</p>
		<Fields fields={PASSAGE} />

		<h2>The first match wins</h2>
		<p>
			Rules are asked in order, and the first whose conditions all hold plays; the rest are never
			asked. So put the narrowest first and let them broaden, and end with a rule of no conditions,
			which matches anything.
		</p>
		<Code code={ORDER} />
		<Examples
			cases={[
				{
					id: 'back-photo',
					why: 'Back matches too, but Previous photo comes first.'
				}
			]}
		/>

		<h2>In and out</h2>
		<p>
			<code>transition</code> plays both ways: the new page in, the old page out. <code>intro</code>
			and <code>outro</code> give each side its own, and take the place of <code>transition</code> on
			theirs.
		</p>
		<Code code={SIDES} />
		<p>
			A side with no transition is instant: an old page with no way out leaves at once, so the new
			page should cover it, or the reader sees it vanish. The arriving page stands above the leaving
			one. Any Svelte transition works, with its own <code>params</code>, and so does one
			<a href="{hrefOf('guide')}#your-own">of your own</a>.
		</p>

		<h2>Hooks</h2>
		<p>
			A rule can hook into its passage. Each hook gets the transition event; its
			<code>currentTarget</code> is the page's <code>.glowing-ice-stage</code> when it comes in, and
			the
			<code>.glowing-ice-page</code> around that when it goes out. Here the home page uses one to land
			on top of the page it covers:
		</p>
		<Code code={HOOKS} />
		<p>
			The <a href={hrefOf('demo')}>demo</a>'s rules use two more, to tell the strip above it when
			they start and stop playing.
		</p>

		<h2>Fields of your own</h2>
		<p>
			Glowing Ice ignores fields it doesn't know, so a rule can carry your own: the journal's have
			names, and that is how the matcher above says which one plays.
		</p>
		<Code code={OWN} />

		<h2 id="checked">Checked as you write</h2>
		<p>
			Write the list with <code>defineRules</code>, and your editor checks it: the route ids against
			the types SvelteKit generates for your app, and each transition's <code>params</code> against its
			function. It completes them too. Here it finds two mistakes:
		</p>
		<Code code={CHECKED} />
		<p>
			<code>when</code> is asked only once a rule's routes have matched, so it gets the params of the
			routes the rule names. An end the rule doesn't name can be missing, and the types say so.
		</p>
		<p>
			One mistake gets past it: a misspelled field looks like one of your own. A rule with
			<code>toRouteID</code> has no condition on where it arrives, so it matches more than you meant.
		</p>
		<p>
			In JavaScript, mistakes show when <code>checkJs</code> is on. Rules for another app's routes,
			as in a package or a test, are <code>AnyRule</code>.
		</p>

		<h2>Reference</h2>
		<p>Every field is optional.</p>
		<Fields fields={REFERENCE} />
	</div>
</article>

<style>
	.wide {
		max-width: 60rem;
		margin-inline: auto;
	}

	.rules :global(.examples + p) {
		margin-top: 0;
	}
</style>
