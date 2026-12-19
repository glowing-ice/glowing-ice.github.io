import { describe, expect, it } from 'vitest';
import { areaOf, fracture } from './fracture.js';

const SHEETS = [
	{ name: 'a laptop', width: 1280, height: 800 },
	{ name: 'a phone', width: 390, height: 844 },
	{ name: 'a phone on its side', width: 844, height: 390 },
	{ name: 'a wide screen', width: 3440, height: 1440 }
];

describe('fracture', () => {
	for (const { name, width, height } of SHEETS) {
		it(`breaks ${name} into shards that leave no gap and don't overlap`, () => {
			const shards = fracture(width, height, { margin: 20 });
			expect(shards).toHaveLength(16);
			const sheet = (width + 40) * (height + 40);
			const total = shards.reduce((sum, shard) => sum + areaOf(shard), 0);
			expect(total / sheet).toBeCloseTo(1, 6);
			expect(Math.min(...shards.map(areaOf))).toBeGreaterThan(sheet / 111);
		});
	}

	it('breaks the same way each time, and another way for another seed', () => {
		expect(fracture(800, 600)).toEqual(fracture(800, 600));
		expect(fracture(800, 600, { seed: 5 })).not.toEqual(fracture(800, 600));
	});
});
