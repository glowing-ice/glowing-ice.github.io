<script>
	/*
	 * Scope: how nested PageTransitions share the work, shown on an app that nests four,
	 * then how to set it, what counts as inside, and what happens without it.
	 */
	import Code from '../Code.svelte';
	import { hrefOf } from '../place.js';
	import { SCOPE, SCOPE_RULE } from '../samples.js';
	import ScopeMap from './ScopeMap.svelte';

	const IDS = [
		{ file: 'src/routes/+layout.svelte', id: 'none needed: it is the outermost' },
		{ file: 'src/routes/docs/+layout.svelte', id: "'/docs'" },
		{ file: 'src/routes/(app)/settings/+layout.svelte', id: "'/(app)/settings'" },
		{ file: 'src/routes/blog/[slug]/+layout.svelte', id: "'/blog/[slug]'" }
	];

	const INSIDE = [
		{ route: '/docs', inside: true },
		{ route: '/docs/rules', inside: true },
		{ route: '/docs/api/[name]', inside: true },
		{ route: '/docsearch', inside: false },
		{ route: '/', inside: false }
	];
</script>

<article class="gi-page">
	<header class="gi-measure">
		<h1 class="gi-title">Scope</h1>
		<p class="gi-lead">
			Layouts nest, and so can <code>PageTransitions</code>. Give a nested one a <code>scope</code>,
			and each navigation is still played once: by the deepest instance whose layout holds both
			pages, while everything outside it stays put.
		</p>
	</header>

	<div class="wide">
		<p class="map-intro gi-measure">
			Here is an app that runs four, one inside the other. Pick a navigation to see which one plays
			it.
		</p>
		<ScopeMap />
	</div>

	<div class="gi-measure gi-prose">
		<h2>Without it, everything moves</h2>
		<p>
			Every <code>PageTransitions</code> watches the address. Nest one without a scope, and a navigation
			inside its layout is seen by both: the outer one swaps its whole stage, the inner layout and its
			navigation with it, while the inner one swaps the page as well. The bar you meant to keep slides
			away with the page, and the page moves twice.
		</p>
		<p>
			With a scope, the inner instance tells the ones above it which layout it animates inside. When
			a navigation leaves and reaches pages inside that layout, they step aside: their stage holds
			still, and the page changes inside it, played by the inner instance's rules.
		</p>

		<h2>Setting it</h2>
		<p>
			<code>scope</code> is the route id of the layout the instance sits in, as SvelteKit's
			<code>page.route.id</code> writes it.
		</p>
		<Code file="src/routes/(app)/docs/+layout.svelte" code={SCOPE} />
		<p>
			A layout's route id is its folder under <code>src/routes</code>, groups and params included:
		</p>
		<table class="table">
			<thead>
				<tr><th scope="col">Layout</th><th scope="col">Its scope</th></tr>
			</thead>
			<tbody>
				{#each IDS as row (row.file)}
					<tr><td><code>{row.file}</code></td><td><code>{row.id}</code></td></tr>
				{/each}
			</tbody>
		</table>
		<p>
			Not sure? Turn on <code>debug</code>: each instance logs every navigation with the route ids
			at both ends, and whether it played it or left it to a deeper one.
		</p>

		<h2>What counts as inside</h2>
		<p>
			A route is inside a scope when it is the scope's own route, or any route beneath it. Matching
			is by route id, never by the letters of a path:
		</p>
		<table class="table">
			<thead>
				<tr><th scope="col">Route</th><th scope="col">Inside <code>'/docs'</code>?</th></tr>
			</thead>
			<tbody>
				{#each INSIDE as row (row.route)}
					<tr><td><code>{row.route}</code></td><td>{row.inside ? 'Yes' : 'No'}</td></tr>
				{/each}
			</tbody>
		</table>
		<p>
			Route ids are patterns, so a scope with a param holds every value of it. Scope an instance to
			<code>'/blog/[slug]'</code>, and moving from one post to the next stays inside it: the inner
			instance plays it, and the layout around it keeps still. If the whole post should move, put
			the instance a layout higher.
		</p>

		<h2>Rules that look past their scope</h2>
		<p>
			The same test is yours to use: <code>within(routeId, scope)</code> comes with the rules. The outer
			instance still plays the way into and out of a scoped layout, so its rules can treat those passages
			on their own. An app shell can, to fade the docs in and out:
		</p>
		<Code code={SCOPE_RULE} />

		<h2>One rule of thumb</h2>
		<p>
			Put an instance in every layout whose chrome should stay put while its pages change, and give
			each one below the top its own route id as scope. This site nests three. The outermost plays
			the way from the <a href={hrefOf()}>landing page</a> into the docs, and back. Inside it, open
			the
			<a href={hrefOf('demo')}>demo</a>: the docs' bar and the demo's strip each hold still at their
			own level while the ice moves beneath them.
		</p>
	</div>
</article>

<style>
	.wide {
		max-width: 60rem;
		margin-inline: auto;
	}

	.map-intro {
		margin-top: 2rem;
		margin-bottom: -0.75rem;
		font-size: 1.0625rem;
		text-wrap: pretty;
	}

	.table {
		width: 100%;
		margin-block: 1rem 1.25rem;
		border-collapse: collapse;
		font-size: 0.9375rem;
	}

	.table th {
		padding-bottom: 0.375rem;
		color: var(--gi-ink-2);
		font-size: 0.8125rem;
		font-stretch: 112.5%;
		font-weight: 650;
		text-align: left;
	}

	.table td {
		padding: 0.5rem 1rem 0.5rem 0;
		border-top: 0.0625rem solid var(--gi-line);
		vertical-align: top;
		overflow-wrap: anywhere;
	}

	.table code {
		overflow-wrap: anywhere;
	}

	.table tbody tr:last-child td {
		border-bottom: 0.0625rem solid var(--gi-line);
	}
</style>
