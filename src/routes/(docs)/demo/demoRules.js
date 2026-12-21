import { expoOut } from 'svelte/easing';
import { defineRules } from '#lib';
import { compose, gi_grow, gi_sink, raw_fade, raw_fly } from '#lib/transitions.js';
import {
	snap_gl_accretion_disk,
	snap_gl_big_pixels,
	snap_gl_circle_open,
	snap_gl_color_fields,
	snap_gl_cross_warp,
	snap_gl_cross_zoom,
	snap_gl_pixelize,
	snap_gl_simple_zoom,
	snap_gl_tunnel,
	snap_gl_viewfinder,
	snap_gl_wormhole
} from '#lib/snap-gl.js';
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

/** The spike's shaders (snap-gl.js), to play in place of the demo's own transitions. */
export const SHADERS = {
	BigPixels: { function: snap_gl_big_pixels, params: { duration: 900 } },
	'BigPixels, smooth': { function: snap_gl_big_pixels, params: { duration: 900, smoothly: true } },
	Viewfinder: { function: snap_gl_viewfinder, params: { duration: 1200 } },
	ColorFields: { function: snap_gl_color_fields, params: { duration: 1200 } },
	Tunnel: { function: snap_gl_tunnel, params: { duration: 1200 } },
	Wormhole: { function: snap_gl_wormhole, params: { duration: 1500 } },
	AccretionDisk: { function: snap_gl_accretion_disk, params: { duration: 1800 } },
	SimpleZoom: { function: snap_gl_simple_zoom, params: { duration: 900 } },
	CrossZoom: { function: snap_gl_cross_zoom, params: { duration: 900 } },
	CircleOpen: { function: snap_gl_circle_open, params: { duration: 900 } },
	CrossWarp: { function: snap_gl_cross_warp, params: { duration: 900 } },
	Pixelize: { function: snap_gl_pixelize, params: { duration: 900 } }
};

/**
 * The demo's rules, each with a shader for its transition.
 * @param {keyof typeof SHADERS} name
 * @param {boolean} slow
 */
export function shaded(name, slow) {
	const { function: shader, params } = SHADERS[name];
	return RULES.map((rule) =>
		observed({
			...rule,
			intro: undefined,
			outro: undefined,
			transition: {
				function: shader,
				params: { ...params, duration: params.duration * (slow ? 5 : 1) }
			}
		})
	);
}
