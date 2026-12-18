/*
 * The shapes of five forms of sea ice, drawn from a seeded random source, so a page draws
 * the same ice on the server and in the browser. Coordinates are in a 320 × 240 box.
 */

export const W = 320;
export const H = 240;

/** @typedef {'frazil' | 'grease' | 'nilas' | 'pancake' | 'floe'} IceKind */

/** A small, seeded source of randomness (mulberry32). */
function seeded(/** @type {number} */ seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const round = (/** @type {number} */ n) => Math.round(n * 10) / 10;

/** Fine needles and plates, suspended at different depths. */
function frazil() {
	const r = seeded(7);
	const needles = Array.from({ length: 170 }, () => {
		const x = r() * W;
		const y = r() * H;
		const half = (3 + r() * 9) / 2;
		const angle = r() * Math.PI;
		const depth = r();
		return {
			x1: round(x - Math.cos(angle) * half),
			y1: round(y - Math.sin(angle) * half),
			x2: round(x + Math.cos(angle) * half),
			y2: round(y + Math.sin(angle) * half),
			opacity: round(0.2 + depth * 0.75),
			width: round(0.5 + depth * 0.8)
		};
	});
	const plates = Array.from({ length: 36 }, () => {
		const x = r() * W;
		const y = r() * H;
		const size = 1.2 + r() * 2.4;
		const turn = r() * Math.PI;
		const points = Array.from({ length: 6 }, (_, i) => {
			const a = turn + (i * Math.PI) / 3;
			return `${round(x + Math.cos(a) * size)},${round(y + Math.sin(a) * size)}`;
		}).join(' ');
		return { points, opacity: round(0.45 + r() * 0.5) };
	});
	return { needles, plates };
}

/** A soupy, matt layer: soft strata that barely catch the light. */
function grease() {
	const r = seeded(11);
	const bands = Array.from({ length: 24 }, (_, i) => {
		const base = i * (H / 21) - 6 + r() * 6;
		const amplitude = 1.5 + r() * 4;
		const length = 0.012 + r() * 0.02;
		const phase = r() * Math.PI * 2;
		let d = '';
		for (let x = -10; x <= W + 10; x += 8) {
			const y = base + Math.sin(x * length + phase) * amplitude;
			d += `${d ? ' L' : 'M'} ${x} ${round(y)}`;
		}
		return { d, opacity: round(0.07 + r() * 0.2), width: round(2 + r() * 6) };
	});
	return { bands };
}

/** A thin dark crust, lighter where it has thickened; pushed, it rafts in fingers. */
function nilas() {
	const r = seeded(23);
	const patches = Array.from({ length: 7 }, () => ({
		cx: round(r() * W),
		cy: round(r() * H),
		rx: round(30 + r() * 60),
		ry: round(12 + r() * 26),
		opacity: round(0.12 + r() * 0.2)
	}));
	const cracks = Array.from({ length: 7 }, () => {
		let x = -10;
		let y = r() * H;
		let d = `M ${x} ${round(y)}`;
		while (x < W + 10) {
			x += 10 + r() * 24;
			y += (r() - 0.5) * 20;
			d += ` L ${round(x)} ${round(y)}`;
		}
		return d;
	});
	const seams = [46, 104, 158, 206].map((at) => {
		const tilt = (r() - 0.5) * 0.3;
		const swell = 4 + r() * 6;
		/** @type {{ points: string }[]} */
		const fingers = [];
		let d = '';
		let x = -12;
		let over = r() < 0.5;
		while (x < W + 12) {
			const width = 5 + r() * 13;
			const base = at + (x - W / 2) * tilt + Math.sin(x / 34 + at) * swell;
			const reach = 3 + r() * 6;
			const slant = (r() - 0.5) * 4;
			const tip = base + (over ? -reach : reach);
			d += `${d ? ' L' : 'M'} ${round(x + slant)} ${round(tip)} L ${round(x + width + slant)} ${round(tip)}`;
			if (over) {
				fingers.push({
					points: `${round(x)},${round(base)} ${round(x + slant)},${round(tip)} ${round(x + width + slant)},${round(tip)} ${round(x + width)},${round(base)}`
				});
			}
			x += width;
			over = !over;
		}
		return { d, fingers };
	});
	return { patches, cracks, seams };
}

/** Round pads of young ice, rims raised where they knock together, in slush. */
function pancake() {
	const r = seeded(31);
	const slush = Array.from({ length: 220 }, () => ({
		cx: round(r() * W),
		cy: round(r() * H),
		r: round(0.5 + r() * 0.8)
	}));
	/** @type {{ cx: number, cy: number, r: number }[]} */
	const pads = [];
	for (let tries = 0; tries < 1400 && pads.length < 72; tries++) {
		const size = 7 + r() * r() * 22;
		const cx = r() * (W + 20) - 10;
		const cy = r() * (H + 20) - 10;
		const free = pads.every((pad) => Math.hypot(pad.cx - cx, pad.cy - cy) > pad.r + size + 2.5);
		if (free) pads.push({ cx: round(cx), cy: round(cy), r: round(size) });
	}
	pads.sort((a, b) => a.cy - b.cy);
	return { slush, pads };
}

/** Flat plates of sea ice, the dark water of the leads between them. */
function floe() {
	const r = seeded(43);
	const cols = 4;
	const rows = 3;
	const cw = (W + 40) / cols;
	const ch = (H + 40) / rows;
	const grid = Array.from({ length: rows + 1 }, (_, j) =>
		Array.from({ length: cols + 1 }, (_, i) => ({
			x: -20 + i * cw + (i > 0 && i < cols ? (r() - 0.5) * cw * 0.55 : 0),
			y: -20 + j * ch + (j > 0 && j < rows ? (r() - 0.5) * ch * 0.55 : 0)
		}))
	);
	/** @type {{ x: number, y: number }[][]} */
	const cells = [];
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < cols; i++) {
			const quad = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
			// Some floes have cracked in two.
			if (r() < 0.45) {
				const t = 0.35 + r() * 0.3;
				const a = lerp(quad[0], quad[1], t);
				const b = lerp(quad[3], quad[2], 1 - t + (r() - 0.5) * 0.2);
				cells.push([quad[0], a, b, quad[3]], [a, quad[1], quad[2], b]);
			} else cells.push(quad);
		}
	}
	const floes = cells
		.filter(() => r() > 0.08)
		.map((cell) => {
			const cx = cell.reduce((sum, p) => sum + p.x, 0) / cell.length;
			const cy = cell.reduce((sum, p) => sum + p.y, 0) / cell.length;
			const keep = 0.9 + r() * 0.05;
			const points = cell
				.map((p) => `${round(cx + (p.x - cx) * keep)},${round(cy + (p.y - cy) * keep)}`)
				.join(' ');
			return { points, tone: round(0.86 + r() * 0.14) };
		});
	const brash = Array.from({ length: 70 }, () => {
		const x = r() * W;
		const y = r() * H;
		const size = 1.5 + r() * 3.5;
		const sides = 3 + Math.floor(r() * 2);
		const points = Array.from({ length: sides }, (_, i) => {
			const a = (i / sides) * Math.PI * 2 + r();
			return `${round(x + Math.cos(a) * size)},${round(y + Math.sin(a) * size)}`;
		}).join(' ');
		return { points };
	});
	return { floes, brash };
}

/** @param {{ x: number, y: number }} a @param {{ x: number, y: number }} b @param {number} t */
function lerp(a, b, t) {
	return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

const DRAW = { frazil, grease, nilas, pancake, floe };

/** @type {Map<IceKind, any>} */
const drawn = new Map();

/**
 * The shapes for one form of ice, drawn once and kept.
 * @template {IceKind} K
 * @param {K} kind
 * @returns {ReturnType<(typeof DRAW)[K]>}
 */
export function shapesOf(kind) {
	if (!drawn.has(kind)) drawn.set(kind, DRAW[kind]());
	return drawn.get(kind);
}
