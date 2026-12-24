import { linear, sineInOut } from 'svelte/easing';
import { BigPixels } from './big-pixels.js';
import { AccretionDisk } from './gl-transitions/AccretionDisk.js';
import { CircleOpen } from './gl-transitions/CircleOpen.js';
import { ColorFields } from './gl-transitions/ColorFields.js';
import { CrossWarp } from './gl-transitions/CrossWarp.js';
import { CrossZoom } from './gl-transitions/CrossZoom.js';
import { Pixelize } from './gl-transitions/Pixelize.js';
import { SimpleZoom } from './gl-transitions/SimpleZoom.js';
import { Tunnel } from './gl-transitions/Tunnel.js';
import { Viewfinder } from './gl-transitions/Viewfinder.js';
import { Wormhole } from './gl-transitions/Wormhole.js';
import { painter } from './painter.js';
import { pictureOf } from './pictures.js';
import { density, onScreen, preSnap, takenBefore } from './pre-snap.js';

/*
 * A spike: shaders from https://gl-transitions.com, played on pictures of the two pages.
 *
 * `snap_gl` makes a page transition of a shader. `pictures.js` takes a picture of the page that
 * leaves and of the one that arrives, and `painter.js` plays the shader between them, on a canvas
 * over both. Till the pictures are there the old page stays on show, and once the shader has played
 * the new one takes its place. With SvelteKit's `forkPreloads`, `pre-snap.js` has both pictures ready by
 * the click, if the link was hovered first.
 */

/**
 * @typedef {{ delay?: number, duration?: number, easing?: (t: number) => number }} Timing
 * @typedef {(canvas: HTMLCanvasElement, from: HTMLCanvasElement, to: HTMLCanvasElement) => ReturnType<typeof painter>} Paint
 */

/** The passage whose two pages are being told to leave and to arrive. @type {Show | null} */
let next = null;

/** The show that decides whether a page is seen, by the box around the page. @type {WeakMap<HTMLElement, Show>} */
const shownBy = new WeakMap();

const drawn = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** One passage from a page to another. Its pages are the `.glowing-ice-page` elements. */
class Show {
	/** @type {HTMLElement | null} */
	from = null;
	/** @type {HTMLElement | null} */
	to = null;
	/** @type {'waiting' | 'playing' | 'over'} */
	state = 'waiting';
	/** What Svelte plays meanwhile, held at its start, and how fast it was going. @type {Map<Animation, number>} */
	held = new Map();
	/** @type {HTMLCanvasElement | undefined} */
	canvas;
	/** @type {ReturnType<typeof painter> | undefined} */
	painter;

	/** @param {Paint} paint */
	constructor(paint) {
		this.paint = paint;
		// By then both pages are in, and SvelteKit has scrolled.
		requestAnimationFrame(() => {
			if (next === this) next = null;
			this.begin().catch((error) => {
				console.warn('[snap_gl] no pictures, so the pages swap at once:', error);
				this.skip();
			});
		});
	}

	/** @param {HTMLElement} page @param {boolean} seen */
	see(page, seen) {
		shownBy.set(page, this);
		page.style.opacity = seen ? '' : '0';
	}

	async begin() {
		const { from, to } = this;
		const box = to?.closest('.glowing-ice');
		if (!from || !to || !box) {
			throw new Error("both pages of a PageTransitions have to play it, as a rule's `transition`");
		}

		const frame = onScreen(box.getBoundingClientRect());
		if (!frame) throw new Error('the pages are out of sight');
		const { left, top, width, height } = frame;
		const dpr = density();
		const stageOf = (/** @type {HTMLElement} */ page) =>
			/** @type {HTMLElement} */ (page.querySelector('.glowing-ice-stage'));

		const start = performance.now();
		const [oldReady, newReady] = await Promise.all([
			takenBefore(stageOf(from), frame),
			takenBefore(stageOf(to), frame)
		]);
		const old = oldReady ?? (await pictureOf(stageOf(from), frame, dpr));
		const between = performance.now();
		const fresh = newReady ?? (await pictureOf(stageOf(to), frame, dpr));
		const end = performance.now();
		if (this.state !== 'waiting') return;

		const canvas = document.createElement('canvas');
		canvas.width = Math.round(width * dpr);
		canvas.height = Math.round(height * dpr);
		canvas.ariaHidden = 'true';
		canvas.dataset.snapGl = '';
		Object.assign(canvas.style, {
			position: 'fixed',
			zIndex: '2147483647',
			left: `${left}px`,
			top: `${top}px`,
			width: `${width}px`,
			height: `${height}px`,
			pointerEvents: 'none'
		});
		this.painter = this.paint(canvas, old, fresh);
		this.painter.draw(0);
		document.body.append(canvas);
		this.canvas = canvas;
		// The first drawing takes a while, and an animation's clock wouldn't wait for it.
		await drawn();
		await drawn();
		if (this.state !== 'waiting') return;
		this.state = 'playing';
		this.see(from, false);
		this.see(to, false);
		this.release();

		const all = performance.now() - start;
		const ready = { old: Boolean(oldReady), new: Boolean(newReady) };
		const took = { old: between - start, new: end - between, all, ready };
		dispatchEvent(new CustomEvent('snap-gl', { detail: took }));
	}

	/** Holds a page's animation at its start. @param {HTMLElement} node */
	hold(node) {
		for (const animation of node.getAnimations()) {
			if (animation.playState !== 'running' || this.held.has(animation)) continue;
			this.held.set(animation, animation.playbackRate);
			animation.playbackRate = 0;
			animation.currentTime = 0;
		}
	}

	release() {
		for (const [animation, rate] of this.held) animation.playbackRate = rate;
		this.held.clear();
	}

	/** Ends it now: Svelte then takes the old page away. */
	skip() {
		const held = [...this.held.keys()];
		this.release();
		this.over();
		for (const animation of held) animation.finish();
	}

	over() {
		if (this.state === 'over') return;
		this.state = 'over';
		// The next passage may have begun on the page this one brought in.
		if (this.to && shownBy.get(this.to) === this) this.see(this.to, true);
		this.canvas?.remove();
		this.painter?.end();
	}
}

/**
 * Makes a page transition of a shader: one of `gl-transitions/`, one from the package of that name,
 * or your own. Its params are the shader's settings, by their names in the shader, and `delay`,
 * `duration` and `easing`.
 *
 * Both pages have to play it, so it can only be a rule's `transition`. The time the pictures take
 * comes before its `duration`.
 * @template {import('./painter.js').Params} P
 * @param {import('./painter.js').Shader<P>} shader
 * @param {(t: number) => number} [pace] Its easing, unless a rule gives one.
 */
// @__NO_SIDE_EFFECTS__
export function snap_gl(shader, pace = sineInOut) {
	/**
	 * @param {HTMLElement} node
	 * @param {Timing & import('./painter.js').Settings<P>} [params]
	 * @param {{ direction?: 'in' | 'out' | 'both' }} [options]
	 */
	const play = (
		node,
		params = /** @type {Timing & import('./painter.js').Settings<P>} */ ({}),
		{ direction = 'in' } = {}
	) => {
		const { delay = 0, duration = 900, easing = pace } = params;
		// Svelte calls it a moment later, for both pages at once.
		return () => {
			const show = (next ??= new Show((canvas, from, to) =>
				painter(canvas, shader, params, from, to)
			));
			const page = /** @type {HTMLElement | null} */ (node.closest('.glowing-ice-page'));
			if (direction === 'out') show.from = page;
			else {
				show.to = page;
				if (page) show.see(page, false);
			}
			const landing = direction === 'out' ? 0 : 1;
			return {
				delay,
				duration,
				easing,
				tick: (/** @type {number} */ t) => {
					if (t === landing && show.state !== 'waiting') {
						if (direction !== 'out') show.over();
					} else if (show.state === 'waiting') show.hold(node);
					else if (direction !== 'out') show.painter?.draw(t);
				}
			};
		};
	};
	return Object.assign(play, { bothPages: /** @type {const} */ (true), prepare: preSnap });
}

/** A soft-edged circle opens from the middle, on the new page. */
export const snap_gl_circle_open = snap_gl(CircleOpen);

/** The old page zooms in while the new one zooms out into place, from right to left. */
export const snap_gl_cross_warp = snap_gl(CrossWarp);

/** We zoom into the old page, and the new one fades in. */
export const snap_gl_simple_zoom = snap_gl(SimpleZoom);

/** The pages fade into each other through a strong zoom blur. */
export const snap_gl_cross_zoom = snap_gl(CrossZoom);

/** Both pages break into small squares and fade into each other, then the new one sharpens. */
export const snap_gl_pixelize = snap_gl(Pixelize);

/**
 * The marks of a camera's viewfinder come up, the split circle in its middle slides out of line, and
 * snaps into focus on the new page.
 */
export const snap_gl_viewfinder = snap_gl(Viewfinder);

/** The page is drawn into large, drifting fields of flat colour, which turn to the new page's. */
export const snap_gl_color_fields = snap_gl(ColorFields);

/** We fly down a tunnel lined with the old page, towards the new one at its end. */
export const snap_gl_tunnel = snap_gl(Tunnel);

/** A glass-like sphere opens with the new page inside, and we fall through it. */
export const snap_gl_wormhole = snap_gl(Wormhole);

/**
 * A black hole shears the old page into a glowing disk of its own colours, in front of the new page,
 * then swallows it.
 */
export const snap_gl_accretion_disk = snap_gl(AccretionDisk);

/** The page's pixels grow until a few fill the screen, and shrink back into the new page. */
export const snap_gl_big_pixels = snap_gl(BigPixels, linear);
