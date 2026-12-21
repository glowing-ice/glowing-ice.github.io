/*
 * Pictures of what is on screen, by SnapDOM. WebGL can't draw a live page in every browser, so
 * a shader gets these.
 */

// Asked for early, so that the first picture doesn't wait for it.
const loading = typeof window === 'undefined' ? undefined : import('@zumer/snapdom');
loading?.catch(() => {});

/** Font files as data URLs, by their address. @type {Map<string, Promise<string>>} */
const files = new Map();

/** @param {string} address */
async function file(address) {
	const response = await fetch(address);
	if (!response.ok) throw new Error(`${address}: ${response.status}`);
	const reader = new FileReader();
	reader.readAsDataURL(await response.blob());
	await new Promise((resolve) => (reader.onloadend = resolve));
	return /** @type {string} */ (reader.result);
}

/**
 * Puts the fonts into a picture that SnapDOM leaves out: it doesn't find a font's file if there is a
 * closing bracket in its address. The dev server has such addresses, as SvelteKit's `(groups)` are in
 * them; a build has not. They start at the root there, so they need no stylesheet to be read against.
 */
const missedFonts = {
	name: 'glowing-ice-missed-fonts',
	/** @param {{ fontsCSS?: string }} context */
	async beforeRender(context) {
		for (const [url, address] of context.fontsCSS?.matchAll(/url\("([^"]*\)[^"]*)"\)/g) ?? []) {
			if (!files.has(address)) files.set(address, file(address));
			try {
				const data = await files.get(address);
				context.fontsCSS = context.fontsCSS?.replaceAll(url, `url("${data}")`);
			} catch {
				files.delete(address);
			}
		}
	}
};

/**
 * Takes a picture of the part of an element that is in a frame.
 * @param {HTMLElement} element
 * @param {{ left: number, top: number, width: number, height: number }} frame In the viewport's pixels.
 * @param {number} dpr How many pixels of the picture make one of those, across and down.
 * @returns {Promise<HTMLCanvasElement>}
 */
export async function pictureOf(element, { left, top, width, height }, dpr) {
	if (!loading) throw new Error('pictures are only taken in a browser');
	const { snapdom } = await loading;
	const rect = element.getBoundingClientRect();
	const taken = await snapdom(element, { embedFonts: true, plugins: [missedFonts] });
	const { contentX = 0, contentY = 0 } = /** @type {any} */ (taken).meta ?? {};
	const crop = { x: contentX + left - rect.left, y: contentY + top - rect.top, width, height };
	return taken.toCanvas({ scale: 1, dpr, crop });
}
