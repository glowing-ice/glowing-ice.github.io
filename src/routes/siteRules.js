import { scale } from 'svelte/transition';
import { defineRules } from '#lib';
import { breakUp } from './break-up.js';

/*
 * The rules around the whole site (the instance in this folder's +layout.svelte). The docs
 * nest a PageTransitions of their own, which plays every navigation inside them, so these only
 * play the way from the landing page into the docs, and back. Their `cue` is how that sounds
 * (sounds.svelte.js): the mark in the bar is a link, but it leads back.
 */

/** The page under the ice: it comes a little nearer as the ice goes. */
const under = { function: scale, params: { start: 0.94, opacity: 1, duration: 1100 } };

export default defineRules([
	{
		name: 'Break-up',
		cue: { direction: 'forward', emphasis: 'strong' },
		fromRouteId: '/',
		intro: under,
		outro: { function: breakUp, params: { duration: 1100 } }
	},
	{
		name: 'Freeze-up',
		cue: { direction: 'back', emphasis: 'strong' },
		toRouteId: '/',
		intro: { function: breakUp, params: { duration: 1100 } },
		outro: under
	}
]);
