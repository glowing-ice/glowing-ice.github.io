/*
 * Pictures of what is on screen, by SnapDOM. WebGL can't draw a live page in every browser, so
 * a shader gets these.
 */

// Asked for early, so that the first picture doesn't wait for it.
const loading = typeof window === 'undefined' ? undefined : import('@zumer/snapdom');
loading?.catch(() => {});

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
	const taken = await snapdom(element, { embedFonts: true });
	const { contentX = 0, contentY = 0 } = /** @type {any} */ (taken).meta ?? {};
	const crop = { x: contentX + left - rect.left, y: contentY + top - rect.top, width, height };
	return taken.toCanvas({ scale: 1, dpr, crop });
}
