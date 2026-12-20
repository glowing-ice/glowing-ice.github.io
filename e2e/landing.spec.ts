import { expect, test, type Page } from '@playwright/test';
import { DOCS, end, open, SITE, slowly } from './app';

/*
 * The way from the landing page into the docs, and back: whole ice that breaks up over the page
 * it leads to, and freezes whole again. That page holds still under it, to be read at once. Its shards are moved from `tick`, so what plays is read
 * from them, not from keyframes.
 */

const guide = (page: Page) => page.getByRole('link', { name: 'Read the guide' });
const mark = (page: Page) => page.locator('.ice-mark');

/**
 * Waits for the page with this heading to be alone on the site's stage, with no shard left. All
 * of it is asked at once: just after a click, the page being left is still alone there.
 */
async function landed(page: Page, heading: string) {
	await expect
		.poll(() =>
			page.evaluate(
				(site) => ({
					pages: [...document.querySelectorAll(site)].map(
						(stage) => stage.querySelector('h1')?.textContent
					),
					shards: document.querySelectorAll('.shard').length
				}),
				SITE
			)
		)
		.toEqual({ pages: [heading], shards: 0 });
}

/** Reads the stages while the ice is in pieces, once its shards have moved. Play it `slowly`. */
async function inPieces(page: Page) {
	const seen = await page.waitForFunction((site) => {
		const shards = [...document.querySelectorAll<HTMLElement>('.shard')];
		const moved = shards.filter(
			(shard) => !/^(|translate\(0px, 0px\).*)$/.test(shard.style.transform)
		);
		if (!moved.length) return null;
		const stages = [...document.querySelectorAll<HTMLElement>(site)];
		const ice = stages.find((stage) => stage.querySelector('.shard'))!;
		const under = stages.find((stage) => stage !== ice);
		// The box a page leaves by has an order once it leaves; till then its stage's counts.
		const order = (stage?: HTMLElement) =>
			Number(stage?.parentElement!.style.zIndex || stage?.style.zIndex);
		// What its two boxes are told to play, if anything.
		const drawn = [under, under?.parentElement]
			.flatMap((box) => box?.getAnimations() ?? [])
			.flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes());
		return {
			shards: shards.length,
			still: !drawn.some((frame) => frame.scale || frame.translate || frame.transform),
			above: order(ice) > order(under),
			under: under?.querySelector('h1')?.textContent,
			hidden: ice.querySelector('.shard')!.closest('[aria-hidden="true"][inert]') !== null
		};
	}, SITE);
	return seen.jsonValue();
}

test.describe('The landing page', () => {
	test('is whole ice until it leaves, then breaks up over the guide', async ({ page }) => {
		await open(page, '/');
		await landed(page, 'Glowing Ice');
		await slowly(page);
		await guide(page).click();
		expect(await inPieces(page)).toEqual({
			shards: 16,
			still: true,
			above: true,
			under: 'Guide',
			hidden: true
		});
		await end(page);
		await landed(page, 'Guide');
		await expect(page).toHaveURL('/guide');
	});

	test('freezes whole again, by the mark and by the back button', async ({ page }) => {
		await open(page, '/guide');
		await slowly(page);
		await mark(page).click();
		expect(await inPieces(page)).toMatchObject({
			shards: 16,
			still: true,
			above: true,
			under: 'Guide'
		});
		await end(page);
		await landed(page, 'Glowing Ice');
		await expect(page.locator('.landing')).toHaveCSS('opacity', '1');

		await guide(page).click();
		await landed(page, 'Guide');
		await slowly(page);
		await page.goBack();
		expect(await inPieces(page)).toMatchObject({
			shards: 16,
			still: true,
			above: true,
			under: 'Guide'
		});
		await end(page);
		await landed(page, 'Glowing Ice');
	});

	test('can be left while it still freezes', async ({ page }) => {
		await open(page, '/guide');
		await slowly(page);
		await mark(page).click();
		await inPieces(page);
		// It breaks up from where its shards are, so it must not be cut into shards again.
		await page.evaluate(() => {
			const seen = window as unknown as { most: number; mended: boolean };
			seen.most = 0;
			seen.mended = false;
			const landing = document.querySelector('.landing')!;
			new MutationObserver(() => {
				seen.most = Math.max(seen.most, document.querySelectorAll('.shard').length);
				if (landing.isConnected && !document.querySelector('.break-up')) seen.mended = true;
			}).observe(document.body, { childList: true, subtree: true });
		});
		// As a reader would, without waiting for the page to hold still.
		await guide(page).evaluate((link: HTMLAnchorElement) => link.click());
		await expect(page).toHaveURL('/guide');
		await end(page);
		await landed(page, 'Guide');
		expect(await page.evaluate(() => (window as unknown as { most: number }).most)).toBe(16);
		// Nor does the freezing, which ends first, make it whole again over the guide.
		expect(await page.evaluate(() => (window as unknown as { mended: boolean }).mended)).toBe(
			false
		);
	});

	test('leads to the demo the same way, which says who played it', async ({ page }) => {
		await open(page, '/');
		await slowly(page);
		await page.getByRole('link', { name: 'See the demo' }).click();
		expect(await inPieces(page)).toMatchObject({ under: 'Five forms of sea ice' });
		await end(page);
		await landed(page, 'Five forms of sea ice');
		await expect(page.locator('.said')).toContainText('In from the landing page');
	});

	test('keeps the place in the guide to come back to', async ({ page }) => {
		await open(page, '/guide');
		await page.evaluate((docs) => (document.querySelector(docs)!.scrollTop = 900), DOCS);
		await mark(page).click();
		await landed(page, 'Glowing Ice');
		await page.goBack();
		await landed(page, 'Guide');
		expect(await page.evaluate((docs) => document.querySelector(docs)!.scrollTop, DOCS)).toBe(900);
	});

	for (const [name, width, height] of [
		['a laptop', 1280, 800],
		['a phone', 390, 844],
		['a small phone', 320, 568],
		['a phone on its side', 844, 390]
	] as const) {
		test(`fits ${name}`, async ({ page }) => {
			await page.setViewportSize({ width, height });
			await open(page, '/');
			const past = await page.evaluate(() => {
				const landing = document.querySelector('.landing')!;
				return {
					scrolls: landing.scrollHeight > landing.clientHeight,
					out: [...landing.querySelectorAll('h1, p, a')]
						.filter((el) => {
							// What is drawn, not the box it is in: a name too long runs on past its own.
							const drawn = document.createRange();
							drawn.selectNodeContents(el);
							const box = drawn.getBoundingClientRect();
							return (
								box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight
							);
						})
						.map((el) => el.textContent?.trim())
				};
			});
			expect(past).toEqual({ scrolls: false, out: [] });
		});
	}

	test.describe('with less motion', () => {
		test.use({ contextOptions: { reducedMotion: 'reduce' } });

		test('swaps at once, and never breaks', async ({ page }) => {
			await open(page, '/');
			await expect(page.getByText('watch how this page leaves')).toBeHidden();
			await page.evaluate(() => {
				const seen = window as unknown as { broke: boolean };
				seen.broke = false;
				new MutationObserver(() => {
					if (document.querySelector('.shard')) seen.broke = true;
				}).observe(document.body, { childList: true, subtree: true });
			});
			await guide(page).click();
			await landed(page, 'Guide');
			await mark(page).click();
			await landed(page, 'Glowing Ice');
			expect(await page.evaluate(() => (window as unknown as { broke: boolean }).broke)).toBe(
				false
			);
		});
	});
});
