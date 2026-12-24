import { expect, test, type Page } from '@playwright/test';
import { DEMO, end, open, slowly } from './app';

// GitHub's machines have no WebGL in Firefox, so there these run in the other two only. Run them in
// Firefox on your own: `bun run test:e2e snap-gl --project=firefox`.
test.skip(
	({ browserName }) => Boolean(process.env.CI) && browserName === 'firefox',
	'no WebGL in Firefox on GitHub'
);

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

test.describe('pictures taken while a link is hovered', () => {
	const tile = (page: Page, nth: number) => page.locator('a.tile').nth(nth);
	const took = (page: Page) => page.locator('[data-took]');

	/** Hovers a tile until both pictures are taken: on a busy machine, that can take seconds. */
	async function hover(page: Page, nth: number) {
		await page.evaluate(() => {
			const noted = window as unknown as { preSnapped?: boolean };
			noted.preSnapped = false;
			addEventListener('pre-snap', () => (noted.preSnapped = true), { once: true });
		});
		await tile(page, nth).hover();
		await page.waitForFunction(() => (window as unknown as { preSnapped: boolean }).preSnapped);
		await expect(page.locator('[data-pre-snap]')).toHaveCount(0);
	}

	/** Opens the field, and rests on a tile. */
	async function rest(page: Page, nth = 2) {
		await open(page, '/demo');
		await page.getByLabel('Shader').selectOption('CrossWarp');
		await hover(page, nth);
	}

	test('are ready by the click', async ({ page }) => {
		await rest(page);
		await tile(page, 2).click();
		await expect(took(page)).toContainText('ready + ready');
		await expect(page.locator(DEMO).getByRole('heading', { level: 1 })).toHaveCount(1);
		await expect(page.locator(DEMO).locator('..')).toHaveCSS('opacity', '1');
	});

	test('show the same as those taken after it', async ({ page }) => {
		/** The shader held at its end, where it draws the new page alone. */
		const held = async () => {
			await expect(took(page)).toBeVisible();
			await page.evaluate(() => {
				for (const animation of document.getAnimations()) {
					const { target } = animation.effect as KeyframeEffect;
					if (!target?.matches('.demo-stage .glowing-ice-page, .demo-stage .glowing-ice-stage'))
						continue;
					animation.playbackRate = 0;
					animation.currentTime = Number(animation.effect!.getComputedTiming().endTime) - 0.1;
				}
			});
			await page.waitForTimeout(200);
			await page.mouse.move(2, 2);
			return (await page.locator('.demo-stage').screenshot()).toString('base64');
		};
		await rest(page);
		await slowly(page);
		await tile(page, 2).click();
		await expect(took(page)).toContainText('+ ready');
		const before = await held();

		await open(page, '/demo');
		await page.getByLabel('Shader').selectOption('CrossWarp');
		await slowly(page);
		await tile(page, 2).evaluate((link: HTMLElement) => link.click());
		await expect(took(page)).not.toContainText('ready');
		const after = await held();

		const differing = await page.evaluate(
			async (pngs) => {
				const [one, other] = await Promise.all(
					pngs.map(async (png) => {
						const image = new Image();
						image.src = `data:image/png;base64,${png}`;
						await image.decode();
						const canvas = new OffscreenCanvas(image.width, image.height);
						const context = canvas.getContext('2d')!;
						context.drawImage(image, 0, 0);
						return context.getImageData(0, 0, image.width, image.height).data;
					})
				);
				let off = 0;
				for (let i = 0; i < one.length; i++) if (Math.abs(one[i] - other[i]) > 12) off += 1;
				return one.length === other.length ? off / one.length : 1;
			},
			[before, after]
		);
		expect(differing).toBeLessThan(0.001);
	});

	test('are taken again if the page has changed since', async ({ page }) => {
		await rest(page);
		await page.locator(DEMO).evaluate((stage) => (stage.scrollTop = 40));
		await page.waitForTimeout(100);
		await tile(page, 2).evaluate((link: HTMLElement) => link.click());
		await expect(took(page)).toContainText(/ms \+\s+ready/);

		await rest(page);
		// Off the tiles, or another one may come to lie under the pointer, and be pictured in turn.
		await page.mouse.move(2, 2);
		await page.setViewportSize({ width: 1000, height: 700 });
		await tile(page, 2).evaluate((link: HTMLElement) => link.click());
		await expect(took(page)).toBeVisible();
		await expect(took(page)).not.toContainText('ready');
	});

	test('are not taken any more once another link is clicked', async ({ page }) => {
		await rest(page, 2);
		// So that the pages are still there when their pictures are asked for, late.
		await page.getByRole('button', { name: 'Slow motion' }).click();
		await page.evaluate(() => {
			new MutationObserver((_, observer) => {
				if (!document.querySelector('[data-pre-snap]')) return;
				observer.disconnect();
				document.querySelectorAll<HTMLElement>('a.tile')[2].click();
				// A second passes before the shader asks for its pictures, as on a busy machine.
				const { requestAnimationFrame } = window;
				window.requestAnimationFrame = (then) =>
					window.setTimeout(() => requestAnimationFrame(then), 1000);
				setTimeout(() => (window.requestAnimationFrame = requestAnimationFrame), 900);
			}).observe(document.body, { childList: true, subtree: true });
		});
		await tile(page, 1).hover();
		await expect(took(page)).toBeVisible();
		await expect(took(page)).toContainText(/pictures: \d+ ms/);
	});

	test('are of the last link hovered', async ({ page }) => {
		await rest(page, 1);
		for (const nth of [0, 1, 2]) {
			await tile(page, nth).hover();
			await page.waitForTimeout(60);
		}
		await hover(page, 3);
		await tile(page, 3).click();
		await expect(took(page)).toContainText('ready + ready');
	});
});
