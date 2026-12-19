import { expoOut } from 'svelte/easing';
import { defineRules } from '#lib';
import { compose, gi_grow, gi_sink, raw_fade, raw_fly } from '#lib/transitions.js';
import { DOCS } from '../place.js';
import { observed, slowed } from './live.svelte.js';
import { stageIndex } from './stages.js';

/*
 * The demo's own rules, for the PageTransitions in demo/+layout.svelte. Every navigation inside
 * the demo is one of four: into a form of ice from the field, back out to the field, or on
 * to a larger or smaller form. Each rule carries a `name` and a `how` of its own, and hooks
 * that tell the strip above the demo when it plays. Its `cue` is how it sounds (sounds.svelte.js):
 * stepping back to a smaller form falls, though it is a link like the others.
 */

export const DEMO = `${DOCS}/demo`;
export const STAGE = `${DEMO}/[stage]`;

/** @param {{ params: { stage: string } }} target */
const order = (target) => stageIndex(target.params.stage);

const SLIDE = { duration: 520, easing: expoOut };
/** The tiles' cut corner, in rem: `--gi-cut`, in the docs' layout. */
const CUT = 0.875;

const RULES = defineRules([
	{
		name: 'Dive in',
		cue: { direction: 'forward', emphasis: 'strong' },
		how: 'The form grows out of its tile; the field sinks back and dims.',
		fromRouteId: DEMO,
		toRouteId: STAGE,
		intro: { function: gi_grow, params: { duration: 620, cut: CUT } },
		outro: { function: gi_sink, params: { duration: 620 } }
	},
	{
		name: 'Surface',
		cue: { direction: 'back', emphasis: 'strong' },
		how: 'The form shrinks back into its tile; the field brightens under it.',
		fromRouteId: STAGE,
		toRouteId: DEMO,
		intro: { function: gi_sink, params: { duration: 520 } },
		outro: { function: gi_grow, params: { duration: 520, cut: CUT } }
	},
	{
		name: 'Onward',
		cue: { direction: 'forward' },
		how: 'A larger form slides in from the right, over the one before.',
		fromRouteId: STAGE,
		toRouteId: STAGE,
		when: ({ from, to }) => order(to) > order(from),
		intro: { function: raw_fly, params: { ...SLIDE, x: '100%' } },
		outro: {
			function: compose([raw_fly, { x: '-30%' }], [raw_fade, { opacity: 0.5 }]),
			params: SLIDE
		}
	},
	{
		name: 'Backward',
		cue: { direction: 'back' },
		how: 'A smaller form slides in from the left, over the one after.',
		fromRouteId: STAGE,
		toRouteId: STAGE,
		when: ({ from, to }) => order(to) < order(from),
		intro: { function: raw_fly, params: { ...SLIDE, x: '-100%' } },
		outro: {
			function: compose([raw_fly, { x: '30%' }], [raw_fade, { opacity: 0.5 }]),
			params: SLIDE
		}
	}
]);

export default RULES.map(observed);

/** The same rules, five times slower, for the strip's slow-motion switch. */
export const SLOW = RULES.map((rule) => observed(slowed(rule, 5)));
