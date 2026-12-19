import { fracture, middleOf } from './fracture.js';
import { seeded } from './(docs)/seeded.js';

/*
 * The way off the landing page, and back onto it: a transition of this site's own. The page
 * is whole ice until it leaves. Then it breaks up, from near its links outward, and its shards
 * fly off the page underneath. Coming back it plays in reverse, and freezes whole.
 *
 * The shards are copies of the page, each cut to its shape, made as the transition starts and
 * gone when it ends. The page itself stays where it was, unseen, so its links can be followed
 * and read out while it freezes.
 */

/** Where the ice cracks first, across and down the page: near the links. */
const FROM = [0.68, 0.72];
/** How far off the shards fly, in pages. */
const FAR = 1.35;
/** How much of the time the cracks take to reach the far corner. */
const SPREAD = 0.3;

/** @param {number} n */
const clamp = (n) => Math.min(1, Math.max(0, n));

/**
 * The stages in pieces now, and how far each way has gone: `in` as the page freezes, `out` as it
 * breaks up. A page told to leave while it still freezes does both, and its shards are as far off
 * as the further of the two, so it breaks up from where they are.
 * @type {WeakMap<Element, ReturnType<typeof shatter> & { in: number, out: number, leaves: boolean }>}
 */
const inPieces = new WeakMap();

/**
 * @param {HTMLElement} node
 * @param {{ delay?: number, duration?: number }} [params]
 * @param {{ direction?: 'in' | 'out' | 'both' }} [options]
 */
export function breakUp(node, { delay = 0, duration = 1100 } = {}, { direction = 'out' } = {}) {
	// It breaks up over the page it leads to, which a page arriving would cover.
	if (direction === 'out') node.style.zIndex = '2';
	// A page arrives on its stage, and leaves by the box around it.
	const stage = /** @type {HTMLElement} */ (
		node.closest('.glowing-ice-stage') ?? node.querySelector('.glowing-ice-stage')
	);
	const ice = inPieces.get(stage) ?? { ...shatter(stage), in: 0, out: 0, leaves: false };
	inPieces.set(stage, ice);
	const way = direction === 'in' ? 'in' : 'out';
	if (way === 'out') ice.leaves = true;
	return {
		delay,
		duration,
		tick: (/** @type {number} */ t, /** @type {number} */ u) => {
			ice[way] = u;
			if (way === 'in' && t === 1 && !ice.leaves) {
				ice.mend();
				inPieces.delete(stage);
			} else ice.draw(Math.max(ice.in, ice.out));
		}
	};
}

/**
 * Lays a page's shards over it, in place.
 * @param {HTMLElement} node The page's stage.
 */
function shatter(node) {
	const page = /** @type {HTMLElement} */ (node.firstElementChild);
	const { clientWidth: width, clientHeight: height } = node;
	const random = seeded(43);

	const pane = document.createElement('div');
	pane.className = 'break-up';
	pane.inert = true;
	pane.ariaHidden = 'true';
	pane.style.cssText = 'position: absolute; inset: 0; overflow: hidden; pointer-events: none';

	// The light the cracks let through, till they are wide enough to see the next page in.
	const light = document.createElement('div');
	light.style.cssText = 'position: absolute; inset: 0; background: #00b4d8';
	pane.append(light);

	const shards = fracture(width, height, { margin: 24 }).map((shape) => {
		const left = Math.min(...shape.map(([x]) => x));
		const top = Math.min(...shape.map(([, y]) => y));
		const w = Math.max(...shape.map(([x]) => x)) - left;
		const h = Math.max(...shape.map(([, y]) => y)) - top;
		const points = shape.map(([x, y]) => [x - left, y - top]);
		const [x, y] = middleOf(shape);

		// Only as large as the shard, so the browser doesn't hold sixteen whole screens.
		const shard = document.createElement('div');
		shard.className = 'shard';
		shard.style.cssText = `position: absolute; left: ${left}px; top: ${top}px; width: ${w}px; height: ${h}px; transform-origin: ${x - left}px ${y - top}px; will-change: transform; clip-path: polygon(${points.map(([px, py]) => `${px}px ${py}px`).join(', ')})`;
		const copy = /** @type {HTMLElement} */ (page.cloneNode(true));
		copy.style.cssText = `position: absolute; left: ${-left}px; top: ${-top}px; width: ${width}px; height: ${height}px`;
		// Broken ice is bluer toward its edge, and the edge itself catches the light.
		const corners = points.map((point) => point.join()).join(' ');
		shard.innerHTML = `<svg viewBox="0 0 ${w} ${h}" style="position: absolute; inset: 0; width: 100%; height: 100%; fill: none"><polygon points="${corners}" stroke="#0a86a8" stroke-width="20" stroke-opacity="0.55" style="filter: blur(8px)"/><polygon points="${corners}" stroke="#fff" stroke-width="3"/></svg>`;
		const edge = /** @type {SVGElement} */ (shard.firstElementChild);
		shard.prepend(copy);
		pane.append(shard);

		const across = x / width - FROM[0];
		const down = y / height - FROM[1];
		const away = Math.hypot(across, down) || 1;
		return {
			shard,
			edge,
			wait: (away / Math.SQRT2) * SPREAD,
			x: (across / away) * FAR * width,
			y: (down / away) * FAR * height,
			turn: (random() - 0.5) * 30,
			tip: (random() - 0.5) * 110
		};
	});

	const { opacity } = page.style;
	page.style.opacity = '0';
	node.append(pane);

	return {
		/** @param {number} gone From 0, whole, to 1, all of it off the page. */
		draw(gone) {
			light.style.opacity = `${1 - clamp((gone - 0.05) / 0.35)}`;
			for (const { shard, edge, wait, x, y, turn, tip } of shards) {
				const t = clamp((gone - wait) / (1 - SPREAD));
				// It cracks at once, then gathers speed.
				const e = 0.03 * (1 - (1 - clamp(t * 3)) ** 3) + 0.97 * t ** 2.3;
				edge.style.opacity = `${clamp(t * 8)}`;
				shard.style.transform = `translate(${x * e}px, ${y * e}px) perspective(1400px) rotateX(${tip * e}deg) rotateY(${-0.7 * tip * e}deg) rotate(${turn * e}deg) scale(${1 + 0.35 * e})`;
			}
		},
		mend() {
			pane.remove();
			page.style.opacity = opacity;
		}
	};
}
