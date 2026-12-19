import { expect, test, type Page } from '@playwright/test';
import { open } from './app';

/*
 * The Transitions page compares Svelte's transitions with the raw ones, and measures the results as it plays.
 * These tests check those results. If Svelte's functions change, they fail, and the page needs to say
 * something else.
 */

/** Plays an example, and returns the result under each card: Svelte's, then ours. */
async function play(page: Page, label: string) {
	await page.getByText(label, { exact: true }).click();
	await page.getByRole('button', { name: 'Play both' }).click();
	const got = page.locator('.lab .got');
	for (const each of [got.first(), got.last()]) await expect(each).not.toBeEmpty();
	return got.allTextContents();
}

/** The percentage in a result. It is below zero if the card ended to the left. */
const percentIn = (result: string) =>
	Number(result.match(/(\d+)%/)?.[1] ?? 0) * (result.includes('left') ? -1 : 1);

for (const motion of ['no-preference', 'reduce'] as const) {
	test.describe(`The Transitions page, ${motion === 'reduce' ? 'with less motion' : 'played'}`, () => {
		test.use({ contextOptions: { reducedMotion: motion } });

		test('opacity: Svelte multiplies it, raw_fade uses it as given', async ({ page }) => {
			await open(page, '/transitions');
			expect(await play(page, 'Change the opacity')).toEqual([
				'Ended at opacity 0.28',
				'Ended at opacity 0.8'
			]);
		});

		test('leaving while still arriving: only raw_fly ends in the right place', async ({ page }) => {
			await open(page, '/transitions');
			const [theirs, ours] = await play(page, 'Leave while still arriving');
			// The card leaves at the first frame past halfway, which comes later on a slow machine.
			expect(percentIn(theirs)).toBeGreaterThan(-20);
			expect(percentIn(theirs)).toBeLessThanOrEqual(20);
			expect(ours).toBe('Ended 30% to the left');
		});

		test('moving and shrinking: Svelte only shrinks, compose does both', async ({ page }) => {
			await open(page, '/transitions');
			expect(await play(page, 'Move and shrink')).toEqual([
				'Ended in its place, at 0.7 of its size',
				'Ended 30% to the left, at 0.7 of its size'
			]);
		});

		test('fading: the background shows through with Svelte, not with raw_fade', async ({
			page
		}) => {
			await open(page, '/transitions');
			const [theirs, ours] = await play(page, 'Fade from one to another');
			expect(percentIn(theirs)).toBeGreaterThan(15);
			expect(percentIn(theirs)).toBeLessThanOrEqual(25);
			expect(ours).toBe('The stripes were 0% visible');
		});
	});
}
