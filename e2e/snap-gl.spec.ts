import { expect, test, type Page } from '@playwright/test';
import { DEMO, end, open, slowly } from './app';

// The spike's shaders, on pictures of the demo's pages (src/lib/snap-gl.js).
const SHADERS = [
	'BigPixels',
	'BigPixels, smooth',
	'Viewfinder',
	'ColorFields',
	'Tunnel',
	'Wormhole',
	'AccretionDisk',
	'SimpleZoom',
	'CrossZoom',
	'CircleOpen',
	'CrossWarp',
	'Pixelize'
];
for (const shader of SHADERS) {
	test(`${shader} plays between two pages of the demo, and leaves the new one on show`, async ({
		page
	}, info) => {
		const said: string[] = [];
		page.on('console', (message) => {
			if (message.text().includes('snap_gl')) said.push(message.text());
		});
		await open(page, '/demo');
		await page.getByLabel('Shader').selectOption(shader);
		await page.getByRole('button', { name: 'Slow motion' }).click();
		await page.locator('a.tile').nth(2).click();

		const canvas = page.locator('canvas[data-snap-gl]');
		await expect(canvas).toBeVisible();
		// In the midst of it: in slow motion they take from 4.5 to 9 s.
		await page.waitForTimeout(1900);
		await page.screenshot({ path: info.outputPath('middle.png') });
		await expect(canvas).toHaveCount(0);

		await expect(page.locator(DEMO)).toHaveCount(1);
		await expect(page.locator(DEMO).locator('.stage')).toBeVisible();
		await expect(page.locator(DEMO).locator('..')).toHaveCSS('opacity', '1');
		await page.screenshot({ path: info.outputPath('end.png') });
		console.log(info.project.name, shader, await page.locator('[data-took]').innerText());
		expect(said).toEqual([]);
	});
}

test('a page left while its shader waits or plays gives way to the next, which stays on show', async ({
	page
}) => {
	await open(page, '/demo');
	await page.getByLabel('Shader').selectOption('CrossWarp');
	await page.locator('a.tile').nth(0).click();
	// While the pictures are taken.
	const onward = page.locator(DEMO).last().locator('.move--next');
	await onward.click();
	// While it plays.
	await expect(page.locator('canvas[data-snap-gl]')).not.toHaveCount(0);
	await onward.click();

	// Between two shaders there is no canvas either, so the pages on the stage say when it is over.
	await expect(page.locator(DEMO).getByRole('heading', { level: 1 })).toHaveText(['Nilas']);
	await expect(page.locator('canvas[data-snap-gl]')).toHaveCount(0);
	await expect(page.locator(DEMO).locator('..')).toHaveCSS('opacity', '1');
});

/** How far the ink of a page's name goes, from its left edge to its right one, in pixels. */
async function inkOfName(page: Page) {
	const box = await page.locator('.stage-name').boundingBox();
	const png = (await page.screenshot({ clip: box! })).toString('base64');
	return page.evaluate(async (png) => {
		const image = new Image();
		image.src = `data:image/png;base64,${png}`;
		await image.decode();
		const canvas = new OffscreenCanvas(image.width, image.height);
		const context = canvas.getContext('2d')!;
		context.drawImage(image, 0, 0);
		const { data } = context.getImageData(0, 0, image.width, image.height);
		const inked = Array.from({ length: image.width }, (_, x) => x).filter((x) =>
			Array.from({ length: image.height }, (_, y) => data[(y * image.width + x) * 4]).some(
				(red) => red < 100
			)
		);
		return inked.at(-1)! - inked[0];
	}, png);
}

test('a font with brackets in its address, as the dev server has them, is in the pictures', async ({
	page
}) => {
	// Tall enough for the name of a form to be on screen.
	await page.setViewportSize({ width: 1280, height: 1200 });
	// The site is built, so its own fonts have none.
	await page.route('**/(fonts)/bracketed.woff2', (route) =>
		route.fulfill({ path: 'src/routes/(docs)/fonts/archivo-latin.woff2' })
	);
	await open(page, '/demo');
	// Without the file, the name would be in the narrower serif.
	await page.addStyleTag({
		content: `
			@font-face {
				font-family: Bracketed; font-weight: 100 900; font-stretch: 62% 125%;
				src: url("/(fonts)/bracketed.woff2") format("woff2");
			}
			.demo-stage * { font-family: Bracketed, serif !important }`
	});
	await page.getByLabel('Shader').selectOption('CircleOpen');
	await slowly(page);
	await page.locator('a.tile').nth(4).click();
	const canvas = page.locator('canvas[data-snap-gl]');
	// It says how long the pictures took as it lets the animations go.
	await expect(page.locator('[data-took]')).toBeVisible();
	// The picture of the new page alone, held just before the page itself takes over.
	await page.evaluate(() => {
		for (const animation of document.getAnimations()) {
			const { target } = animation.effect as KeyframeEffect;
			if (!target!.matches('.demo-stage .glowing-ice-page, .demo-stage .glowing-ice-stage'))
				continue;
			animation.playbackRate = 0;
			animation.currentTime = Number(animation.effect!.getComputedTiming().endTime) - 0.1;
		}
	});
	await page.waitForTimeout(200);
	await expect(canvas).toHaveCount(1);
	const drawn = await inkOfName(page);

	await end(page);
	await expect(canvas).toHaveCount(0);
	const live = await inkOfName(page);
	expect(Math.abs(drawn - live), `${drawn} px drawn, ${live} px live`).toBeLessThanOrEqual(2);
});
