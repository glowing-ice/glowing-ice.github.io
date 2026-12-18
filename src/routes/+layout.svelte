<script>
	/*
	 * The site around the docs: the head, and a frame as tall as the window, which the docs
	 * need to scroll their pages on stages.
	 */
	import { page } from '$app/state';
	import { METADATA } from './(docs)/metadata.js';
	import { DOCS } from './(docs)/place.js';
	import './app.css';

	let { children } = $props();

	const LOST = { title: 'Glowing Ice — Page Not Found', description: METADATA[''].description };
	const meta = $derived(
		page.error ? LOST : (METADATA[page.route.id?.slice(DOCS.length) ?? ''] ?? METADATA[''])
	);
	const address = $derived(page.url.origin + page.url.pathname);
</script>

<svelte:head>
	<title>{meta.title}</title>
	<meta name="description" content={meta.description} />
	{#if !page.error}<link rel="canonical" href={address} />{/if}
	<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Glowing Ice" />
	<meta property="og:title" content={meta.title} />
	<meta property="og:description" content={meta.description} />
	<meta property="og:url" content={address} />
	<meta name="twitter:card" content="summary" />
</svelte:head>

<div class="window">
	{@render children()}
</div>

<style>
	.window {
		display: flex;
		flex-direction: column;
		height: 100dvh;
	}
</style>
