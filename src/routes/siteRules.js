import { defineRules } from '#lib';
import { raw_fade } from '#lib/transitions.js';
import { breakUp } from './break-up.js';

/*
 * The rules around the whole site (the instance in this folder's +layout.svelte). The docs
 * nest a PageTransitions of their own, which plays every navigation inside them, so these only
 * play the way from the landing page into the docs, and back. Their `cue` is how that sounds
 * (sounds.svelte.js): the mark in the bar is a link, but it leads back.
 *
 * Only the ice moves. The page under it holds still, so it can be read as soon as it is seen.
 */

/** Long enough to see the ice break, and not to wait for it. */
const duration = 650;

export default defineRules([
	{
		name: 'Break-up',
		cue: { direction: 'forward', emphasis: 'strong' },
		fromRouteId: '/',
		outro: { function: breakUp, params: { duration } }
	},
	{
		name: 'Freeze-up',
		cue: { direction: 'back', emphasis: 'strong' },
		toRouteId: '/',
		intro: { function: breakUp, params: { duration } },
		// The docs stay fully visible until the ice covers them.
		outro: { function: raw_fade, params: { duration, opacity: 1 } }
	}
]);
