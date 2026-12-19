import { onMount } from 'svelte';
import { afterNavigate } from '$app/navigation';

/*
 * Counts visits to the site with GoatCounter.
 */

/** Where the numbers are. Other sites count there too, so a path starts with its host. */
const COUNTER = 'https://andriytyurnikov.goatcounter.com';

/** Where visits count: `paths.origin` in vite.config.js. Not in development, a preview or a test. */
const PUBLIC = 'https://glowing-ice.github.io';

/** Counts the page a visitor opens, and each one they go to from there. Call it in a layout. */
export function countVisits() {
	// GoatCounter's script counts the first page itself, once the visitor sees it.
	onMount(() => {
		if (location.origin !== PUBLIC) return;
		/** @type {any} */ (window).goatcounter = {
			path: (/** @type {string} */ path) => location.host + path
		};
		const script = document.createElement('script');
		script.dataset.goatcounter = `${COUNTER}/count`;
		script.src = 'https://gc.zgo.at/count.js';
		document.head.append(script);
	});

	// The rest load no document, so the script doesn't see them. It is missing where a visitor
	// blocks it.
	afterNavigate(({ type, from, to }) => {
		if (type === 'enter' || from?.url.pathname === to?.url.pathname) return;
		// The browser still names the site the visitor first came from. Only the first page is its.
		/** @type {any} */ (window).goatcounter?.count?.({ referrer: '' });
	});
}
