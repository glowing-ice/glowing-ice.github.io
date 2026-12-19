<script>
	/*
	 * The site around the docs: the head, a frame as tall as the window, which the docs need to
	 * scroll their pages on stages, and a PageTransitions for the way from the landing page into the
	 * docs and back. The docs' own, deeper in, plays the rest. And the site's sounds, unless a
	 * visitor mutes them, and the count of its visits.
	 */
	import { InteractionSounds } from 'cuelume-svelte';
	import { page } from '$app/state';
	import { PageTransitions } from '#lib';
	import { MARKDOWN, METADATA } from './(docs)/metadata.js';
	import { DOCS, hrefOf } from './(docs)/place.js';
	import { cueOf, soundBy } from './(docs)/sounds.svelte.js';
	import siteRules from './siteRules.js';
	import { countVisits } from './visits.js';
	import './app.css';

	let { children } = $props();

	$effect(() => soundBy(siteRules));
	countVisits();

	const LOST = { title: 'Glowing Ice — Page Not Found', description: METADATA['/'].description };
	const meta = $derived(
		page.error ? LOST : (METADATA[page.route.id?.replace(DOCS, '') ?? '/'] ?? METADATA['/'])
	);
	const address = $derived(page.url.origin + page.url.pathname);
	const markdown = $derived(MARKDOWN.find((name) => page.route.id === `${DOCS}/${name}`));
</script>

<svelte:head>
	<title>{meta.title}</title>
	<meta name="description" content={meta.description} />
	{#if !page.error}<link rel="canonical" href={address} />{/if}
	{#if markdown}
		<link rel="alternate" type="text/markdown" href={hrefOf(`${markdown}.md`)} />
	{/if}
	<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Glowing Ice" />
	<meta property="og:title" content={meta.title} />
	<meta property="og:description" content={meta.description} />
	<meta property="og:url" content={address} />
	<meta name="twitter:card" content="summary" />
</svelte:head>

<InteractionSounds volume={0.5} navigate={cueOf} />

<div class="window">
	<PageTransitions rules={siteRules}>
		{@render children()}
	</PageTransitions>
</div>

<style>
	.window {
		display: flex;
		flex-direction: column;
		height: 100dvh;
	}
</style>
