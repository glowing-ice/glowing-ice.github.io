import { expect, type Page } from '@playwright/test';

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

/** Waits for one page alone on a stage, standing still. */
export async function alone(page: Page, stage: string) {
	await expect(page.locator(stage)).toHaveCount(1);
	await page.waitForFunction(
		(stage) => document.querySelector(stage)?.getAnimations().length === 0,
		stage
	);
}
