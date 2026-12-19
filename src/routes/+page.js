import { browser } from '$app/env';
import ice from './ice.webp';

/**
 * Fetches the landing page's ice ahead of it: SvelteKit loads a page as its link is pointed
 * at, so the picture is there by the time the page freezes out of its shards. Nothing waits for
 * it: until it comes, the page is the colour of the ice.
 */
export function load() {
	if (browser) new Image().src = ice;
}
