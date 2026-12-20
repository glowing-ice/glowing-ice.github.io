import { expoOut } from 'svelte/easing';

/*
 * The transitions Glowing Ice comes with, for a rule to play: ordinary Svelte transitions, as
 * an app's own would be, with nothing here the component needs.
 */

/*
 * The `raw_` functions do what Svelte's `fly`, `scale`, `fade` and `blur` do, with two differences.
 * The element ends at exactly the value you give, or starts from it when it comes in. And each
 * function sets one CSS property of its own, so `compose` can put them together.
 *
 * They start from what is on screen, even in the middle of another transition.
 */

/**
 * Moves an element. It doesn't fade it, as Svelte's `fly` does: add `raw_fade` for that.
 * @param {Element} node
 * @param {{ delay?: number, duration?: number, easing?: (t: number) => number, x?: number | string, y?: number | string }} [params]
 *   `x` and `y` are in px, or a string with a unit: `'100%'` is the element's own width or height,
 *   which for a long page is several screens. `'120dvh'` takes it just off the screen.
 */
export function raw_fly(node, { delay = 0, duration = 420, easing = expoOut, x, y } = {}) {
	const { translate } = getComputedStyle(node);
	// One length or two. Each may have spaces in it: `calc(50% + 8px) 0px`.
	const [left = '0px', top = '0px'] =
		translate === 'none' ? [] : (translate.match(/(?:[^\s(]|\([^)]*\))+/g) ?? []);
	const [across, down] = [along(left, x), along(top, y)];
	return {
		delay,
		duration,
		easing,
		css: (/** @type {number} */ t, /** @type {number} */ u) =>
			`translate: ${across(t, u)} ${down(t, u)}`
	};
}

/**
 * Resizes an element. It doesn't fade it, as Svelte's `scale` does: add `raw_fade` for that.
 * @param {Element} node
 * @param {{ delay?: number, duration?: number, easing?: (t: number) => number, start?: number }} [params]
 *   `start` is the size it comes in from, or goes out to: 1 is its full size.
 */
export function raw_scale(node, { delay = 0, duration = 420, easing = expoOut, start = 0 } = {}) {
	const { scale } = getComputedStyle(node);
	const [wide, high = wide] = scale === 'none' ? [1] : scale.split(' ').map(Number);
	return {
		delay,
		duration,
		easing,
		css: (/** @type {number} */ t, /** @type {number} */ u) =>
			`scale: ${wide * t + start * u} ${high * t + start * u}`
	};
}

/**
 * Fades an element. With `opacity: 1`, a page going out stays fully visible until the transition
 * ends, so that another can come in on top of it.
 * @param {Element} node
 * @param {{ delay?: number, duration?: number, easing?: (t: number) => number, opacity?: number }} [params]
 *   `opacity` is the opacity it comes in from, or goes out to.
 */
export function raw_fade(node, { delay = 0, duration = 420, easing = expoOut, opacity = 0 } = {}) {
	const shown = Number(getComputedStyle(node).opacity);
	return {
		delay,
		duration,
		easing,
		css: (/** @type {number} */ t, /** @type {number} */ u) => `opacity: ${shown * t + opacity * u}`
	};
}

/**
 * Blurs an element. It doesn't fade it, as Svelte's `blur` does: add `raw_fade` for that.
 * @param {Element} node
 * @param {{ delay?: number, duration?: number, easing?: (t: number) => number, amount?: number }} [params]
 *   `amount` is the blur it comes in from, or goes out to, in px.
 */
export function raw_blur(node, { delay = 0, duration = 420, easing = expoOut, amount = 5 } = {}) {
	const { filter } = getComputedStyle(node);
	const own = /blur\(([-\d.e]+)px\)/;
	const blurred = Number(own.exec(filter)?.[1] ?? 0);
	// The element keeps its other filters.
	const others = filter === 'none' ? '' : filter.replace(own, '').trim();
	return {
		delay,
		duration,
		easing,
		css: (/** @type {number} */ t, /** @type {number} */ u) =>
			`filter: ${others} blur(${blurred * t + amount * u}px)`
	};
}

/**
 * A Svelte transition, or any function that works like one.
 * @template P
 * @typedef {(node: any, params?: P, options?: { direction: 'in' | 'out' | 'both' }) => import('svelte/transition').TransitionConfig | ((options?: any) => import('svelte/transition').TransitionConfig)} Transition
 */

/**
 * One part of a `compose`: a transition, or a transition and its params.
 * @template P
 * @typedef {Transition<P> | [transition: Transition<P>, params: NoInfer<P>]} Part
 */

/**
 * Makes one transition out of several, which play together:
 * `compose([raw_fly, { x: '-30%' }], raw_fade)`.
 *
 * Params given to the result, such as `duration`, go to every part. A part's own params come first,
 * so each can have a `delay`, a `duration` and an `easing` of its own. The whole takes as long as the
 * part that ends last.
 *
 * Any transition can be a part. If two parts set the same CSS property, only the last one shows.
 * Svelte's `fly` and `scale` do that: both set `transform`.
 * @template {any[]} P
 * @param {{ [I in keyof P]: Part<P[I]> }} parts
 */
export function compose(...parts) {
	/**
	 * @param {Element} node
	 * @param {{ delay?: number, duration?: number, easing?: (t: number) => number }} [params]
	 * @param {{ direction: 'in' | 'out' | 'both' }} [options]
	 */
	return (node, params = {}, options = { direction: 'in' }) => {
		const played = parts.map((part) => {
			const [transition, own] = Array.isArray(part) ? part : [part, {}];
			return transition(node, { ...params, ...own }, options);
		});
		if (!played.some((each) => typeof each === 'function')) {
			return together(/** @type {any[]} */ (played), options.direction);
		}
		// Svelte calls such a function a moment later, when both pages are there to measure.
		return (way = options) =>
			together(
				played.map((each) => (typeof each === 'function' ? each(way) : each)),
				way.direction
			);
	};
}

/**
 * Plays several transitions as one. Svelte gives the whole its progress, and each part gets its own
 * from that, by its own delay, duration and easing.
 * @param {import('svelte/transition').TransitionConfig[]} parts
 * @param {'in' | 'out' | 'both'} direction
 * @returns {import('svelte/transition').TransitionConfig}
 */
function together(parts, direction) {
	const duration = Math.max(0, ...parts.map((part) => (part.delay ?? 0) + (part.duration ?? 0)));

	/** How far each part is. `t` goes evenly from 0 to 1 on the way in, and back on the way out. */
	const progress = (/** @type {number} */ t) => {
		const gone = direction === 'out' ? 1 - t : t;
		return parts.map(({ delay = 0, duration: own = 0, easing = (x) => x }) => {
			const past = gone * duration - delay;
			const done = easing(gone === 1 || past >= own ? 1 : Math.max(0, past / own));
			return direction === 'out' ? 1 - done : done;
		});
	};

	return {
		duration,
		css: parts.some((part) => part.css)
			? (/** @type {number} */ t) =>
					progress(t)
						// Svelte stops reading at an empty declaration, so there must be none between two.
						.map((own, i) => parts[i].css?.(own, 1 - own).replace(/[;\s]+$/, ''))
						.filter(Boolean)
						.join('; ')
			: undefined,
		tick: parts.some((part) => part.tick)
			? (/** @type {number} */ t) => progress(t).forEach((own, i) => parts[i].tick?.(own, 1 - own))
			: undefined
	};
}

/**
 * A length on its way to another, or staying, without one.
 * @param {string} from
 * @param {number | string} [to] In px, if it has no unit.
 * @returns {(t: number, u: number) => string}
 */
function along(from, to = from) {
	const end = typeof to === 'number' ? `${to}px` : to;
	return (t, u) => `calc(${from} * ${t} + ${end} * ${u})`;
}

/**
 * A page thaws into view: from a blur and a small drift to sharp and in place, and freezes
 * the same way on its way out.
 * @param {Element} _node
 * @param {{ delay?: number, duration?: number, easing?: (t: number) => number, y?: number, amount?: number }} [params]
 *   `y` is the drift in rem (negative drifts up), `amount` the blur in px.
 */
export function gi_thaw(
	_node,
	{ delay = 0, duration = 420, easing = expoOut, y = 0.75, amount = 6 } = {}
) {
	return {
		delay,
		duration,
		easing,
		css: (/** @type {number} */ t, /** @type {number} */ u) =>
			`opacity: ${t}; transform: translateY(${u * y}rem); filter: blur(${u * amount}px)`
	};
}

/**
 * A page grows out of the tile that leads to it, and going out shrinks back into it. At the
 * small end, what is in sight of the page's plate (`[data-gi-grow-stage="name"]`) lies exactly
 * over the tile of the same name (`[data-gi-grow-tile="name"]`), cropped to the tile; at
 * the large end the page fills its stage. A plate can run on below its stage, as it does beside
 * a long page.
 *
 * A picture that covers its box from the middle (an svg's `xMidYMid slice`, an img's
 * `object-fit: cover`) is framed by that box: a tall plate shows its drawing larger than a
 * wide tile shows the same one. When both ends hold one, the plate's picture is framed as the
 * tile's at the small end and as its own at the large end, so the drawing doesn't jump.
 *
 * Both ends have to be in sight. Any of the tile will do: the page lands on what shows of it,
 * and the edge of the screen cuts the rest, so each tile of a row the fold runs through grows.
 * The plate needs half, or half of as much as the screen can show: what is in sight of it is
 * what shrinks, and a sliver, cropped to the tile's shape, would bring the page around it. A
 * tile scrolled off the field, or a plate the page was read past, leaves nothing to grow from,
 * so the page thaws instead, as it does without a tile. With `reveal`, the page coming
 * in first scrolls its end into view: the field to the tile, going out; the page to its
 * plate, coming in. That is off unless asked for, because it moves the page from where it
 * would start (its top after a link, where it was left after back or forward). The page going
 * out is on screen, so it is never scrolled.
 *
 * It returns a function, which Svelte calls a moment later, once both pages are on the
 * stage, so it can find the tile in whichever page holds it. Going out, it lifts its page
 * above the arriving one, to be seen going.
 * @param {HTMLElement} node
 * @param {{ delay?: number, duration?: number, easing?: (t: number) => number, cut?: number, reveal?: boolean }} [params]
 *   `cut` is how much of the tile's top right corner is cut off, in rem, for the page to land
 *   on a tile of that shape.
 * @param {{ direction?: 'in' | 'out' | 'both' }} [options]
 */
export function gi_grow(
	node,
	{ delay = 0, duration = 620, easing = expoOut, cut = 0, reveal = false } = {},
	{ direction = 'in' } = {}
) {
	return () => {
		if (direction === 'out') node.style.zIndex = '2';
		const plate = node.querySelector('[data-gi-grow-stage]');
		const name = plate?.getAttribute('data-gi-grow-stage');
		const tile = name ? document.querySelector(`[data-gi-grow-tile="${CSS.escape(name)}"]`) : null;
		if (!plate || !tile) return gi_thaw(node, { delay, duration, easing });

		// The plate is on this page and the tile on the other: coming in, the plate is the end
		// on the arriving page; going out, the tile is.
		const arrivingIsTile = direction === 'out';
		let ends = measure(node, plate, tile);
		const tileInSight = () => seen(ends.t, tile) > 0;
		const plateInSight = () => seen(ends.p, plate) >= IN_SIGHT;
		const inSight = () => tileInSight() && plateInSight();

		if (!inSight() && reveal) {
			const [end, rect, other] = arrivingIsTile ? [tile, ends.t, plate] : [plate, ends.p, tile];
			// Only the arriving end is scrolled to, and only when the leaving one is in sight.
			const leavingInSight = arrivingIsTile ? plateInSight() : tileInSight();
			if (leavingInSight && bringIntoView(end, rect, other)) {
				ends = measure(node, plate, tile);
			}
		}
		if (!inSight()) return gi_thaw(node, { delay, duration, easing });

		// The tile holds still, as it is drawn now, till the page has landed. A hover could move
		// it meanwhile (as a tile's picture that zooms), under a page that measured it once: the field
		// comes back under a pointer that rested where the tile is.
		const held = [tile, tile.querySelector('svg[viewBox], img')].filter((el) => el !== null);
		held.forEach(hold);

		const { box, t, s, crop } = ends;
		const ccx = crop.left - box.left + crop.width / 2;
		const ccy = crop.top - box.top + crop.height / 2;
		const tcx = t.left - box.left + t.width / 2;
		const tcy = t.top - box.top + t.height / 2;
		const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);

		// At the small end, the plate's drawing moves and scales, within the plate, to where the
		// tile's is once the page has scaled down onto the tile. Its box would scale with it, so
		// meanwhile it draws past that box, out to the plate's own edge.
		const own = asItWas(plate.querySelector('svg[viewBox], img'), () => drawingOf(plate));
		const tiles = drawingOf(tile);
		const art = own &&
			tiles && {
				el: own.el,
				x: (tiles.x - (t.left + t.width / 2)) / s + (crop.left + crop.width / 2) - own.x,
				y: (tiles.y - (t.top + t.height / 2)) / s + (crop.top + crop.height / 2) - own.y,
				k: tiles.k / (own.k * s)
			};

		if (art) take(art.el, ['transform', 'overflow']);
		// A page told to leave while it still grows does both at once. Its picture is then as far from
		// its own frame as the further of the two, so it goes on from where it is.
		const way = direction === 'out' ? 'out' : 'in';
		const moved = (art && reframed.get(art.el)) ?? { in: 0, out: 0 };
		if (art) reframed.set(art.el, moved);
		// Landed: coming in, at the large end; going out, at the small end, as the page leaves.
		const landing = direction === 'out' ? 0 : 1;

		return {
			delay,
			duration,
			easing,
			// Svelte calls it from the page's own animation, each frame, and once at each end.
			tick: (/** @type {number} */ t, /** @type {number} */ u) => {
				moved[way] = u;
				if (art) {
					const style = styleOf(art.el);
					const by = Math.max(moved.in, moved.out);
					style.transform = `translate(${art.x * by}px, ${art.y * by}px) scale(${1 + (art.k - 1) * by})`;
					style.overflow = 'visible';
				}
				if (t === landing) giveBack(direction === 'out' ? held : [...held, art?.el]);
			},
			css: (/** @type {number} */ _t, /** @type {number} */ u) => {
				const left = (crop.left - box.left) * u;
				const top = (crop.top - box.top) * u;
				const right = box.width - (box.right - crop.right) * u;
				const bottom = box.height - (box.bottom - crop.bottom) * u;
				const corner = ((cut * rem) / s) * u;
				return [
					'transform-origin: 0 0',
					`transform: translate(${(tcx - ccx * s) * u}px, ${(tcy - ccy * s) * u}px) scale(${1 + (s - 1) * u})`,
					`clip-path: polygon(${left}px ${top}px, ${right - corner}px ${top}px, ${right}px ${top + corner}px, ${right}px ${bottom}px, ${left}px ${bottom}px)`
				].join('; ');
			}
		};
	};
}

/**
 * The page a tile opened from sinks back and dims while the new page grows over it; coming
 * back, it only brightens again, in place, so the tile stays where the page shrinks into it.
 * @param {Element} _node
 * @param {{ delay?: number, duration?: number, easing?: (t: number) => number, depth?: number, dim?: number }} [params]
 * @param {{ direction?: 'in' | 'out' | 'both' }} [options]
 */
export function gi_sink(
	_node,
	{ delay = 0, duration = 620, easing = expoOut, depth = 0.05, dim = 0.5 } = {},
	{ direction = 'out' } = {}
) {
	const scale = direction === 'in' ? 0 : depth;
	return {
		delay,
		duration,
		easing,
		css: (/** @type {number} */ _t, /** @type {number} */ u) =>
			`transform: scale(${1 - u * scale}); filter: brightness(${1 - u * dim})`
	};
}

/** How much of a plate must be on screen for its page to grow from it; any of a tile will do. */
const IN_SIGHT = 0.5;

/**
 * Where the two ends of a grow are, on screen: the page's stage, the plate, the tile, the
 * scale that makes what is in sight of the plate cover the tile, and the part of it that
 * covers it (the crop), all in viewport pixels.
 * @param {HTMLElement} node
 * @param {Element} plate
 * @param {Element} tile
 */
function measure(node, plate, tile) {
	const box = node.getBoundingClientRect();
	const p = plate.getBoundingClientRect();
	const t = tile.getBoundingClientRect();
	// A plate taller than its stage runs on out of sight: only what is in sight can shrink.
	const shown = overlap(overlap(p, box), viewOf(scrollerOf(plate)));
	// That covers the tile, as an image covers its box, cropped about its middle.
	const s = Math.max(t.width / shown.width, t.height / shown.height);
	const x = shown.left + shown.width / 2;
	const y = shown.top + shown.height / 2;
	const w = t.width / 2 / s;
	const h = t.height / 2 / s;
	const crop = new DOMRect(x - w, y - h, 2 * w, 2 * h);
	return { box, p, t, s, crop };
}

/**
 * The nearest box that scrolls an element: the first ancestor that can scroll further, or
 * the document.
 * @param {Element} el
 */
function scrollerOf(el) {
	for (let up = el.parentElement; up; up = up.parentElement) {
		const { overflowY } = getComputedStyle(up);
		if ((overflowY === 'auto' || overflowY === 'scroll') && up.scrollHeight > up.clientHeight) {
			return up;
		}
	}
	return document.scrollingElement ?? document.documentElement;
}

/**
 * The part of the screen a box that scrolls shows.
 * @param {Element} scroller
 */
function viewOf(scroller) {
	const screen = new DOMRect(0, 0, innerWidth, innerHeight);
	if (scroller === document.scrollingElement) return screen;
	return overlap(scroller.getBoundingClientRect(), screen);
}

/**
 * How much of a rectangle on an element's page is on screen, from 0 to 1, of as much of it
 * as fits there: a plate taller than its stage is all in sight when it fills the stage.
 * @param {DOMRect} rect
 * @param {Element} el
 */
function seen(rect, el) {
	const view = viewOf(scrollerOf(el));
	const most = Math.min(rect.width, view.width) * Math.min(rect.height, view.height);
	if (!most) return 0;
	const shown = overlap(rect, view);
	return (shown.width * shown.height) / most;
}

/**
 * The picture an end of a grow holds, if it covers its box from the middle, as an svg with
 * `xMidYMid slice` or an img with `object-fit: cover` does: the middle of its drawing on
 * screen, and the drawing's scale.
 * @param {Element} end
 */
function drawingOf(end) {
	const el = end.querySelector('svg[viewBox], img');
	const size = el && sizeOfCover(el);
	if (!el || !size) return null;
	const [w, h] = size;
	const r = el.getBoundingClientRect();
	if (!w || !h || !r.width || !r.height) return null;
	return {
		el,
		x: r.left + r.width / 2,
		y: r.top + r.height / 2,
		k: Math.max(r.width / w, r.height / h)
	};
}

/**
 * Scrolls an end of a grow into view, the least way, by its own page's scroller. It won't
 * when that scroller also holds the other end, as the document does when it scrolls for
 * both pages: the page going out would jump.
 * @param {Element} el
 * @param {DOMRect} rect
 * @param {Element} other
 * @returns {boolean} Whether it scrolled.
 */
function bringIntoView(el, rect, other) {
	const scroller = scrollerOf(el);
	if (scroller.contains(other)) return false;
	const view = viewOf(scroller);
	const by = (
		/** @type {number} */ low,
		/** @type {number} */ high,
		/** @type {number} */ from,
		/** @type {number} */ to
	) => (low < from || high - low > to - from ? low - from : high > to ? high - to : 0);
	const dy = by(rect.top, rect.bottom, view.top, view.bottom);
	const dx = by(rect.left, rect.right, view.left, view.right);
	if (!dx && !dy) return false;
	scroller.scrollBy({ left: dx, top: dy, behavior: 'instant' });
	return true;
}

/**
 * The size of what a picture draws, if it covers its box from the middle.
 * @param {Element} el
 * @returns {[number, number] | null}
 */
function sizeOfCover(el) {
	if (el instanceof SVGSVGElement) {
		const { align, meetOrSlice } = el.preserveAspectRatio.baseVal;
		if (align !== SVGPreserveAspectRatio.SVG_PRESERVEASPECTRATIO_XMIDYMID) return null;
		if (meetOrSlice !== SVGPreserveAspectRatio.SVG_MEETORSLICE_SLICE) return null;
		return [el.viewBox.baseVal.width, el.viewBox.baseVal.height];
	}
	if (el instanceof HTMLImageElement) {
		const { objectFit, objectPosition } = getComputedStyle(el);
		if (objectFit !== 'cover' || objectPosition !== '50% 50%') return null;
		return [el.naturalWidth, el.naturalHeight];
	}
	return null;
}

/** The inline styles a grow has taken over, by element: each as it was, to give back. */
const taken = new WeakMap();

/**
 * How far each way of a grow has moved a picture off its own frame, by element.
 * @type {WeakMap<Element, { in: number, out: number }>}
 */
const reframed = new WeakMap();

/** What a hover or a transition can move an element by. */
const MOTION = ['transform', 'translate', 'rotate', 'scale'];

/** @param {Element} el */
const styleOf = (el) => /** @type {ElementCSSInlineStyle} */ (/** @type {unknown} */ (el)).style;

/**
 * Takes over some of an element's inline style, keeping what it was. Taken again before it is
 * given back, as when a move is turned around halfway, it keeps what it was the first time.
 * @param {Element} el
 * @param {string[]} names
 */
function take(el, names) {
	const style = styleOf(el);
	/** @type {Map<string, string>} */
	const was = taken.get(el) ?? new Map();
	for (const name of names) if (!was.has(name)) was.set(name, style.getPropertyValue(name));
	taken.set(el, was);
}

/**
 * Gives back what a grow took over, and the element goes on as its stylesheet has it: a
 * hover's zoom then plays from where it was held.
 * @param {(Element | null | undefined)[]} els
 */
function giveBack(els) {
	for (const el of els) {
		const was = el && taken.get(el);
		if (!el || !was) continue;
		taken.delete(el);
		const style = styleOf(el);
		for (const [name, value] of was) style.setProperty(name, value);
	}
}

/**
 * Measures an element without what a grow still does to it, if one does.
 * @template T
 * @param {Element | null} el
 * @param {() => T} measure
 * @returns {T}
 */
function asItWas(el, measure) {
	const was = el && taken.get(el);
	if (!el || !was) return measure();
	const style = styleOf(el);
	const now = [...was.keys()].map((name) => [name, style.getPropertyValue(name)]);
	for (const [name, value] of was) style.setProperty(name, value);
	try {
		return measure();
	} finally {
		for (const [name, value] of now) style.setProperty(name, value);
	}
}

/**
 * Holds an element where it is drawn now, part way through a transition or not, till it is
 * given back.
 * @param {Element} el
 */
function hold(el) {
	const now = getComputedStyle(el);
	take(el, [...MOTION, 'transition']);
	const style = styleOf(el);
	style.setProperty('transition', 'none');
	for (const name of MOTION) style.setProperty(name, now.getPropertyValue(name));
}

/** @param {DOMRect} a @param {DOMRect} b */
function overlap(a, b) {
	const left = Math.max(a.left, b.left);
	const top = Math.max(a.top, b.top);
	const right = Math.min(a.right, b.right);
	const bottom = Math.min(a.bottom, b.bottom);
	return new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
}
