import { expect, test, type Page } from '@playwright/test';
import { alone, DEMO, DOCS, open, slowly } from './app';

/*
 * The demo's rules, played: each picks its own transition for the page coming in and the page
 * going out. What plays is read from the animations themselves, not from how a moment of them
 * looks, and in slow motion, so there is time to read them.
 */

interface Passing {
	/** How the page is stacked. */
	z: string;
	/** The first and the last keyframe it plays. */
	first: Keyframe;
	last: Keyframe;
}

/** Makes a move inside the demo, and reads what the page leaving and the page arriving play. */
async function pass(page: Page, move: () => unknown) {
	await page.evaluate((stage) => {
		(window as unknown as { old: Element | null }).old = document.querySelector(stage);
	}, DEMO);
	await move();
	const passing = await page.waitForFunction(
		([demo, docs]) => {
			const { old } = window as unknown as { old: Element };
			const stages = [...document.querySelectorAll<HTMLElement>(demo)];
			const read = (box: HTMLElement | null | undefined) => {
				// Svelte holds a page still with a keyframe or two till its transition starts.
				const frames = box
					?.getAnimations()
					.map((animation) => (animation.effect as KeyframeEffect).getKeyframes())
					.find((frames) => frames.length > 2);
				if (!box || !frames) return null;
				return { z: box.style.zIndex, first: frames[0], last: frames[frames.length - 1] };
			};
			// A page leaves by the box around its stage.
			const leaving = read(stages.find((stage) => stage === old)?.parentElement);
			const arriving = read(stages.find((stage) => stage !== old));
			if (!leaving || !arriving) return null;
			return { leaving, arriving, docs: document.querySelectorAll(docs).length };
		},
		[DEMO, DOCS] as const
	);
	return (await passing.jsonValue()) as { leaving: Passing; arriving: Passing; docs: number };
}

/** The rule the strip above the demo names: the rules tell it themselves, by their hooks. */
const played = (page: Page) => page.locator('.rail-rule[aria-current=step]');

/** Ends what plays on the demo's stage, and waits for the page that left to go. */
async function land(page: Page) {
	await page.evaluate((stage) => {
		for (const el of document.querySelectorAll(stage)) {
			for (const box of [el, el.parentElement!]) {
				for (const animation of box.getAnimations()) animation.finish();
			}
		}
	}, DEMO);
	await alone(page, DEMO);
}

test.describe("The demo's rules", () => {
	test('a form grows out of its tile over the field, and shrinks back into it', async ({
		page
	}) => {
		await open(page, '/demo');
		await page.getByRole('button', { name: 'Slow motion' }).click();

		const dive = await pass(page, () => page.locator('a.tile', { hasText: 'Nilas' }).click());
		expect(dive.arriving.first.clipPath).toContain('polygon');
		expect(dive.arriving.z).toBe('1');
		expect(dive.leaving.last.filter).toBe('brightness(0.5)');
		expect(dive.leaving.z).toBe('0');
		await expect(played(page)).toHaveText('Dive in');
		// The docs' own PageTransitions, around the demo's, leaves the move to it.
		expect(dive.docs).toBe(1);
		await land(page);

		const surface = await pass(page, () => page.evaluate(() => history.back()));
		expect(surface.leaving.last.clipPath).toContain('polygon');
		// Seen going: above the field, though the field arrives.
		expect(Number(surface.leaving.z)).toBeGreaterThan(Number(surface.arriving.z));
		expect(surface.arriving.first.filter).toBe('brightness(0.5)');
		await expect(played(page)).toHaveText('Surface');
		expect(surface.docs).toBe(1);
	});

	test('a larger form comes from the right, a smaller one from the left', async ({ page }) => {
		await open(page, '/demo/nilas');
		await page.getByRole('button', { name: 'Slow motion' }).click();

		const onward = await pass(page, () => page.click('a[rel=next]'));
		expect(onward.arriving.first.translate).toMatch(/(^|[^-])100%/);
		expect(onward.leaving.last.translate).toContain('-30%');
		await expect(played(page)).toHaveText('Onward');
		await land(page);

		const backward = await pass(page, () => page.keyboard.press('ArrowLeft'));
		expect(backward.arriving.first.translate).toContain('-100%');
		expect(backward.leaving.last.translate).toMatch(/(^|[^-])30%/);
		await expect(played(page)).toHaveText('Backward');
	});

	test('an arrow key steps from the page that arrives, not from the one that leaves', async ({
		page
	}) => {
		await open(page, '/demo/nilas');
		await slowly(page);
		await page.keyboard.press('ArrowRight');
		await expect(page.getByRole('heading', { level: 1, name: 'Pancake' })).toBeVisible();
		await page.keyboard.press('ArrowLeft');
		await expect(page).toHaveURL(/\/demo\/nilas$/);
	});

	test('with less motion, pages swap at once, and the rules still match', async ({ page }) => {
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await open(page, '/demo');
		await page.locator('a.tile', { hasText: 'Nilas' }).click();
		// Polled every frame from the moment the form is on the stage.
		const arrival = await page.waitForFunction((stage) => {
			if (!document.querySelector('h1.stage-name')) return null;
			const stages = [...document.querySelectorAll(stage)];
			const moving = stages.filter((stage) =>
				[stage, stage.parentElement!].some((box) => box.getAnimations().length > 0)
			);
			return { stages: stages.length, moving: moving.length };
		}, DEMO);
		expect(await arrival.jsonValue()).toEqual({ stages: 1, moving: 0 });
		await expect(played(page)).toHaveText('Dive in');
	});
});
