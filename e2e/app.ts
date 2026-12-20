import { expect, type Page } from '@playwright/test';
import { build } from 'vite';

/**
 * The stages pages stand on: the site's, the docs' own inside it, and the demo's inside that. A page
 * arrives on its stage, and leaves by the box around it.
 */
export const SITE = '.window > .glowing-ice > .glowing-ice-page > .glowing-ice-stage';
export const DOCS = '.ice-stage > .glowing-ice > .glowing-ice-page > .glowing-ice-stage';
export const DEMO = '.demo-stage > .glowing-ice > .glowing-ice-page > .glowing-ice-stage';

/**
 * Opens a page, and waits until the app has started on it. The site is static, so a page shows,
 * and its links can be followed, before then: a click that early loads the next page whole,
 * with no transition and no place kept.
 */
export async function open(page: Page, path: string) {
	await page.goto(path, { waitUntil: 'networkidle' });
}

/** Loads the page again, and waits as `open` does, so the app hears the next popstate. */
export async function reload(page: Page) {
	await page.reload({ waitUntil: 'networkidle' });
}

/**
 * Lets the demo be as tall as its pages, which are made long, so it scrolls as a whole on the docs'
 * stage, as a nested layout does when only an instance further out has `scroll`.
 * The strip above them says what played, in one line or two, so it is held at one height: the browser
 * would scroll the stage by the difference.
 */
export async function letDocsScroll(page: Page) {
	await page.addStyleTag({
		content: `
			.demo, .demo-stage { flex: none !important; height: auto !important; overflow: visible !important }
			.demo-stage .glowing-ice-stage { overflow: visible !important }
			.strip { height: 10rem; overflow: hidden }
			.field { padding-top: 900px !important }
			.stage { min-height: 2000px !important }`
	});
}

/** Waits for one page alone on a stage, standing still. */
export async function alone(page: Page, stage: string) {
	await expect(page.locator(stage)).toHaveCount(1);
	await page.waitForFunction(
		(stage) => document.querySelector(stage)?.getAnimations().length === 0,
		stage
	);
}

/** The library's transitions as a script for a page of a test's own, where they are `ice`. */
export async function transitions() {
	const built = await build({
		configFile: false,
		logLevel: 'error',
		build: {
			write: false,
			lib: { entry: 'src/lib/transitions.js', name: 'ice', formats: ['iife'] }
		}
	});
	const [bundle] = [built].flat();
	if (!('output' in bundle)) throw new Error('Vite built nothing');
	return bundle.output[0].code;
}
