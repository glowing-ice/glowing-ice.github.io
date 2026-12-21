<script>
	// The smallest app with an instance around its pages and one in a nested layout, for navigations
	// that the site has none of. The outer one scrolls.
	import { goto } from '$app/navigation';
	import { PageTransitions } from '#lib';
	import { raw_fade } from '#lib/transitions.js';
	import { log } from '../log.js';

	let { children } = $props();

	const PAGES = ['/', '/a', '/b', '/n/one', '/n/two'];
	const fade = { function: raw_fade, params: { duration: 100 } };

	const rules = PAGES.map((id) => ({
		toRouteId: id,
		when: () => Boolean(log.push(`asks about ${id}`)),
		transition: fade,
		onintrostart: () => log.push(`plays ${id}`),
		onoutrostart: () => log.push(`leaves for ${id}`)
	}));
</script>

<nav>
	{#each PAGES as href (href)}
		<a {href}>{href}</a>
		<button onclick={() => goto(href, { shallow: true })}>{href} over this page</button>
	{/each}
</nav>

<main>
	<PageTransitions {rules} scroll>{@render children()}</PageTransitions>
</main>

<style>
	main {
		display: flex;
		height: 400px;
	}
</style>
