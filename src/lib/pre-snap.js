/*
 * Pictures taken before they are needed. With SvelteKit's `forkPreloads` a page is rendered as soon as
 * its link is hovered, though outside the document, where it has no layout. So a copy of it is laid out
 * where the page would stand, out of sight, and the picture is of that.
 *
 * The page on show has its picture taken too, with the link hovered.
 *
 * Much can happen between the hover and the click. A picture is only used if its page still looks as
 * it did, by all that can be told without drawing it.
 */

import { pictureOf } from './pictures.js';

/**
 * @typedef {{ left: number, top: number, width: number, height: number }} Frame
 * @typedef {{ sizes: number[], rest: string }} Look
 */

/** The pictures taken, by the stage of their page. @type {WeakMap<HTMLElement, { look: Look, picture: Promise<HTMLCanvasElement> }>} */
const taken = new WeakMap();

/** Counts the pages asked for. A picture for one that another has overtaken isn't worth its time. */
let turn = 0;

/** What shows more than its HTML says, or does something as soon as it is in the document. */
const MORE_THAN_HTML = 'canvas, video, audio, iframe, object, embed';

/** How many pixels of a picture make one of the page's, across and down. */
export const density = () => Math.min(devicePixelRatio, 2);

/**
 * The part of a box that is on screen, if any.
 * @param {{ left: number, top: number, right: number, bottom: number }} box
 * @returns {Frame | null}
 */
export function onScreen({ left, top, right, bottom }) {
	const [x, y] = [Math.max(left, 0), Math.max(top, 0)];
	const [width, height] = [Math.min(right, innerWidth) - x, Math.min(bottom, innerHeight) - y];
	return width > 0 && height > 0 ? { left: x, top: y, width, height } : null;
}

/**
 * All that a picture depends on and that can be told cheaply.
 * @param {HTMLElement} stage Where it stands: the page's own, or its copy's.
 * @param {Frame} frame
 * @param {string} html
 * @returns {Look}
 */
function lookOf(stage, frame, html) {
	const { left, top, width, height } = stage.getBoundingClientRect();
	const sizes = [frame.left - left, frame.top - top, frame.width, frame.height, width, height];
	/** @type {unknown[]} */
	const rest = [density(), stage.scrollLeft, stage.scrollTop, html];
	rest.push(matchMedia('(prefers-color-scheme: dark)').matches);
	for (let one = stage.closest('.glowing-ice'); one; one = one.parentElement) {
		rest.push(/** @type {Element} */ (one.cloneNode(false)).outerHTML);
	}
	return { sizes, rest: rest.join('\n') };
}

/**
 * Whether two looks are the same, by eye: a size can come out a hundredth of a pixel different.
 * @param {Look} one
 * @param {Look} other
 */
function alike(one, other) {
	return (
		one.rest === other.rest && one.sizes.every((size, i) => Math.abs(size - other.sizes[i]) < 0.5)
	);
}

/** Stops watching the page on show. */
let unwatch = () => {};

/**
 * Forgets the picture of the page on show as soon as it looks different, in ways its HTML doesn't tell:
 * it scrolls, something is typed into it, or it is left by anything but a click on the link that was
 * hovered. Leaving it also stops what is still to be taken, which would only be in the way.
 * @param {HTMLElement} shown
 * @param {Element | null} link
 */
function watch(shown, link) {
	unwatch();
	const events = ['scroll', 'input', 'change', 'click', 'popstate'];
	/** @param {Event} event */
	const see = ({ type, target }) => {
		if (type === 'click' || type === 'popstate') turn += 1;
		const followed = type === 'click' && target instanceof Element && target.closest('a');
		if (!followed || followed !== link || !link.matches(':hover')) taken.delete(shown);
	};
	for (const event of events) addEventListener(event, see, { capture: true, passive: true });
	unwatch = () => {
		for (const event of events) removeEventListener(event, see, { capture: true });
		unwatch = () => {};
	};
}

/**
 * Takes a picture of a page that may come next, as it will stand when it does, and then of the one on
 * show.
 * @param {HTMLElement} coming Its stage, which is not in the document yet.
 * @param {HTMLElement} shown The stage of the page on show.
 */
export async function preSnap(coming, shown) {
	const mine = ++turn;
	const link = document.querySelector('a:hover');
	taken.delete(shown);
	watch(shown, link);
	await preSnapComing(coming, shown, mine);
	if (mine === turn && link) await preSnapShown(shown, link, mine);
	if (mine === turn) dispatchEvent(new CustomEvent('pre-snap'));
}

/** @param {HTMLElement} shown @param {Element} link @param {number} mine */
async function preSnapShown(shown, link, mine) {
	// The link may still be changing its colour, say. Something that never ends has no one picture. What
	// goes by the scroll place, not by the clock, stands still until that changes.
	const moving = shown
		.getAnimations({ subtree: true })
		.filter(({ playState, timeline }) => playState === 'running' && timeline === document.timeline);
	if (moving.some((one) => one.effect?.getComputedTiming().endTime === Infinity)) return;
	await Promise.allSettled(moving.map((one) => one.finished));
	const box = shown.closest('.glowing-ice');
	const frame = box && onScreen(box.getBoundingClientRect());
	if (!frame || mine !== turn || !link.matches(':hover')) return;
	const picture = pictureOf(shown, frame, density());
	taken.set(shown, { look: lookOf(shown, frame, shown.innerHTML), picture });
	await picture.catch(() => taken.delete(shown));
}

/** @param {HTMLElement} coming @param {HTMLElement} shown @param {number} mine */
async function preSnapComing(coming, shown, mine) {
	const box = shown.closest('.glowing-ice');
	const elements = [...coming.querySelectorAll('*')];
	const custom = elements.some(({ localName }) => localName.includes('-'));
	if (!box || custom || coming.querySelector(MORE_THAN_HTML)) return;

	// The window will be scrolled to its top by then.
	const { left, top, right, bottom } = box.getBoundingClientRect();
	const then = onScreen({
		left: left + scrollX,
		top: top + scrollY,
		right: right + scrollX,
		bottom: Math.max(bottom, innerHeight) + scrollY
	});
	if (!then) return;
	const frame = { ...then, left: then.left - scrollX, top: then.top - scrollY };

	const html = coming.innerHTML;
	const copy = /** @type {HTMLElement} */ (coming.cloneNode(true));
	// A script would run, and a radio button would switch off one of the same name on the page on show.
	for (const script of copy.querySelectorAll('script')) script.remove();
	for (const radio of copy.querySelectorAll('input[type="radio"]')) radio.removeAttribute('name');
	const page = document.createElement('div');
	page.className = 'glowing-ice-page';
	page.dataset.preSnap = '';
	page.inert = true;
	page.style.cssText = 'position:absolute;left:0;top:0;width:100%;opacity:0;pointer-events:none';
	if (copy.matches('.glowing-ice-stage--scroll')) page.style.height = '100%';
	page.append(copy);
	box.append(page);
	try {
		// Where the box is as tall as its page, less of a short one than of the window is on screen.
		const { bottom } = copy.getBoundingClientRect();
		frame.height = Math.min(frame.height, bottom - frame.top);
		if (frame.height <= 0 || mine !== turn) return;
		const picture = pictureOf(copy, frame, density());
		taken.set(coming, { look: lookOf(copy, frame, html), picture });
		await picture;
	} catch {
		taken.delete(coming);
	} finally {
		page.remove();
	}
}

/**
 * The picture taken of a page before, if it still looks like that.
 * @param {HTMLElement} stage
 * @param {Frame} frame
 * @returns {Promise<HTMLCanvasElement | undefined>}
 */
export async function takenBefore(stage, frame) {
	// Whatever is still waiting to be taken would now be in the way.
	turn += 1;
	unwatch();
	const before = taken.get(stage);
	taken.delete(stage);
	if (!before || !alike(before.look, lookOf(stage, frame, stage.innerHTML))) return;
	return before.picture.catch(() => undefined);
}
