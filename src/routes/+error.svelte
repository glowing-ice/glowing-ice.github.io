<script>
	/*
	 * An address with no page: the docs' own frame, so the bar is there to leave by.
	 */
	import { page } from '$app/state';
	import Docs from './(docs)/+layout.svelte';
	import { hrefOf } from './(docs)/place.js';
</script>

<Docs>
	<article class="gi-page">
		<div class="gi-measure gi-prose">
			{#if page.status === 404}
				<h1 class="gi-title">No page here</h1>
				<p class="gi-lead">
					Nothing is at <code>{page.url.pathname}</code>.
					<a href={hrefOf('guide')}>Open the guide</a>.
				</p>
			{:else}
				<h1 class="gi-title">This page didn’t load</h1>
				<p class="gi-lead">{page.error?.message}. <a href={hrefOf('guide')}>Open the guide</a>.</p>
			{/if}
		</div>
	</article>
</Docs>
