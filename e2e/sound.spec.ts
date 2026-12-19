import { expect, test, type Page } from '@playwright/test';
import { open, reload } from './app';

/*
 * The site's sounds. They can't be heard here, so what is read is the audio the page makes: the
 * contexts it opens, the sources it starts in them, and the pitches they sweep between.
 */

interface Audio {
	contexts: number;
	sources: number;
	/** Each sweep's first and last pitch, in Hz. */
	sweeps: [number, number][];
}

test.beforeEach(async ({ page }) => {
	await page.addInitScript(() => {
		const audio: Audio = { contexts: 0, sources: 0, sweeps: [] };
		(window as unknown as { audio: Audio }).audio = audio;
		window.AudioContext = class extends AudioContext {
			constructor(options?: AudioContextOptions) {
				super(options);
				audio.contexts += 1;
			}
			// Cuelume lets audio sleep after a second, and the next cue would then sound late.
			suspend() {
				return Promise.resolve();
			}
		};
		const { setValueAtTime, exponentialRampToValueAtTime } = AudioParam.prototype;
		let from = 0;
		AudioParam.prototype.setValueAtTime = function (value, when) {
			from = value;
			return setValueAtTime.call(this, value, when);
		};
		AudioParam.prototype.exponentialRampToValueAtTime = function (value, when) {
			// A volume fades the same way, between 0 and 1 or so.
			if (from > 20) audio.sweeps.push([from, value]);
			return exponentialRampToValueAtTime.call(this, value, when);
		};
		for (const { prototype } of [AudioScheduledSourceNode, AudioBufferSourceNode]) {
			if (!Object.hasOwn(prototype, 'start')) continue;
			const start = prototype.start;
			prototype.start = function (this: AudioScheduledSourceNode, ...when: []) {
				audio.sources += 1;
				return start.apply(this, when);
			};
		}
	});
});

const audio = (page: Page) =>
	page.evaluate(() => ({ ...(window as unknown as { audio: Audio }).audio }));
const button = (page: Page) => page.getByRole('button', { name: 'Sound' });

/** Follows a link in the bar, and waits for its page. */
async function go(page: Page, name: string) {
	await page.locator('.ice-section', { hasText: name }).click();
	await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('the site is silent till it is asked to sound', async ({ page }) => {
	await open(page, '/guide');
	await expect(button(page)).toHaveAttribute('aria-pressed', 'false');
	await go(page, 'Rules');
	await go(page, 'Scope');
	expect(await audio(page)).toEqual({ contexts: 0, sources: 0, sweeps: [] });
});

test('it remembers whether it was asked', async ({ page }) => {
	await open(page, '/guide');
	for (const on of ['true', 'false']) {
		await button(page).click();
		await expect(button(page)).toHaveAttribute('aria-pressed', on);
		await reload(page);
		await expect(button(page)).toHaveAttribute('aria-pressed', on);
	}
});

test('once asked, a navigation sounds', async ({ page, browserName }) => {
	test.skip(!!process.env.CI && browserName === 'firefox', 'starts no audio without a sound card');
	await open(page, '/guide');
	await button(page).click();
	// The click answers with a cue of its own.
	await expect.poll(async () => (await audio(page)).sources).toBeGreaterThan(0);
	const { sources } = await audio(page);
	await go(page, 'Rules');
	await expect.poll(async () => (await audio(page)).sources).toBeGreaterThan(sources);
});

test("in the demo, the rule that plays says how: a step back falls, by a link's arrow key too", async ({
	page,
	browserName
}) => {
	test.skip(!!process.env.CI && browserName === 'firefox', 'starts no audio without a sound card');
	await open(page, '/demo/nilas');
	await button(page).click();
	await expect.poll(async () => (await audio(page)).sources).toBeGreaterThan(0);

	const step = async (key: string, name: string) => {
		const { sweeps } = await audio(page);
		await page.keyboard.press(key);
		await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
		await expect.poll(async () => (await audio(page)).sweeps.length).toBeGreaterThan(sweeps.length);
		const [from, to] = (await audio(page)).sweeps[sweeps.length];
		return to > from ? 'rises' : 'falls';
	};
	expect(await step('ArrowRight', 'Pancake')).toBe('rises');
	expect(await step('ArrowLeft', 'Nilas')).toBe('falls');
});
