import { seeded } from './(docs)/seeded.js';

/*
 * How a sheet of ice breaks: long cracks first, then shorter ones that stop where they meet
 * those, as real cracks do. It is all geometry, so it needs no page to be tested.
 */

/** @typedef {[x: number, y: number]} Point */

/** How many shards a sheet breaks into, and the smallest there is, as a part of the sheet. */
const SHARDS = 16;
const SMALLEST = 1 / 110;

/** @param {Point[]} shape */
export function areaOf(shape) {
	return Math.abs(crossings(shape).reduce((sum, [, , cross]) => sum + cross, 0) / 2);
}

/**
 * The middle of a shape, by its area.
 * @param {Point[]} shape
 * @returns {Point}
 */
export function middleOf(shape) {
	let [x, y, sum] = [0, 0, 0];
	for (const [a, b, cross] of crossings(shape)) {
		x += (a[0] + b[0]) * cross;
		y += (a[1] + b[1]) * cross;
		sum += cross;
	}
	return [x / (3 * sum), y / (3 * sum)];
}

/**
 * Each side of a shape, with the cross product of its ends.
 * @param {Point[]} shape
 * @returns {[Point, Point, number][]}
 */
const crossings = (shape) =>
	shape.map((a, i) => {
		const b = shape[(i + 1) % shape.length];
		return [a, b, a[0] * b[1] - b[0] * a[1]];
	});

/**
 * Cracks a shape in two along a line through a point. The crack wanders off the line a
 * little, and both halves share it.
 * @param {Point[]} shape
 * @param {Point} through
 * @param {number} angle
 * @param {number} unit A hundredth of the sheet.
 * @param {() => number} random
 * @returns {[Point[], Point[]] | null} Nothing if the line crosses the shape more than once.
 */
function crack(shape, through, angle, unit, random) {
	const normal = [-Math.sin(angle), Math.cos(angle)];
	const side = (/** @type {Point} */ p) =>
		(p[0] - through[0]) * normal[0] + (p[1] - through[1]) * normal[1];
	/** @type {{ after: number, at: Point }[]} */
	const ends = [];
	shape.forEach((a, after) => {
		const b = shape[(after + 1) % shape.length];
		if (side(a) < 0 === side(b) < 0) return;
		ends.push({ after, at: along(a, b, side(a) / (side(a) - side(b))) });
	});
	if (ends.length !== 2) return null;

	const [start, end] = ends;
	const length = Math.hypot(end.at[0] - start.at[0], end.at[1] - start.at[1]) / unit;
	const steps = Math.max(2, Math.round(length / 11));
	const wander = 4 * unit * Math.min(1, length / 40);
	/** @type {Point[]} */
	const path = [start.at];
	for (let step = 1; step < steps; step++) {
		const [x, y] = along(start.at, end.at, (step + (random() - 0.5) * 0.6) / steps);
		const off = (random() - 0.5) * wander;
		path.push([x + normal[0] * off, y + normal[1] * off]);
	}
	path.push(end.at);
	return [
		[...path, ...shape.slice(end.after + 1), ...shape.slice(0, start.after + 1)],
		[...path.toReversed(), ...shape.slice(start.after + 1, end.after + 1)]
	];
}

/**
 * @param {Point} a
 * @param {Point} b
 * @param {number} t
 * @returns {Point}
 */
const along = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** The way a shape is longest, as an angle. @param {Point[]} shape */
function lengthwise(shape) {
	const [cx, cy] = middleOf(shape);
	let [xx, yy, xy] = [0, 0, 0];
	for (const [x, y] of shape) {
		xx += (x - cx) ** 2;
		yy += (y - cy) ** 2;
		xy += (x - cx) * (y - cy);
	}
	return Math.atan2(2 * xy, xx - yy) / 2;
}

/**
 * The shards a sheet breaks into. They cover the sheet and `margin` around it, so that the
 * edges of the sheet itself are no shard's edge.
 * @param {number} width
 * @param {number} height
 * @param {{ margin?: number, seed?: number }} [options]
 * @returns {Point[][]}
 */
export function fracture(width, height, { margin = 0, seed = 12 } = {}) {
	const random = seeded(seed);
	const unit = Math.sqrt(width * height) / 100;
	/** @type {Point[][]} */
	let shards = [
		[
			[-margin, -margin],
			[width + margin, -margin],
			[width + margin, height + margin],
			[-margin, height + margin]
		]
	];
	const smallest = areaOf(shards[0]) * SMALLEST;
	for (let tries = 0; shards.length < SHARDS && tries < 400; tries++) {
		// The next to crack is a large one, but not always the largest, so sizes stay mixed.
		const next = shards
			.map((shape) => ({ shape, pull: areaOf(shape) * (0.55 + random() * 0.9) }))
			.reduce((a, b) => (b.pull > a.pull ? b : a)).shape;
		const [x, y] = middleOf(next);
		const reach = Math.sqrt(areaOf(next)) * 0.45;
		const halves = crack(
			next,
			[x + (random() - 0.5) * reach, y + (random() - 0.5) * reach],
			lengthwise(next) + Math.PI / 2 + (random() - 0.5) * 1.25,
			unit,
			random
		);
		if (!halves || halves.some((half) => areaOf(half) < smallest)) continue;
		shards = shards.flatMap((shape) => (shape === next ? halves : [shape]));
	}
	return shards;
}
