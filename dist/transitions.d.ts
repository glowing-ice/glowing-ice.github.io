/**
 * A page thaws into view: from a blur and a small drift to sharp and in place, and freezes
 * the same way on its way out.
 * @param {Element} _node
 * @param {{ delay?: number, duration?: number, easing?: (t: number) => number, y?: number, amount?: number }} [params]
 *   `y` is the drift in rem (negative drifts up), `amount` the blur in px.
 */
export function thaw(_node: Element, { delay, duration, easing, y, amount }?: {
    delay?: number;
    duration?: number;
    easing?: (t: number) => number;
    y?: number;
    amount?: number;
}): {
    delay: number;
    duration: number;
    easing: (t: number) => number;
    css: (t: number, u: number) => string;
};
/**
 * A page grows out of the tile that leads to it, and going out shrinks back into it. At the
 * small end, what is in sight of the page's plate (`[data-gi-grow-stage="name"]`) lies exactly
 * over the tile of the same name (`[data-gi-grow-tile="name"]`), cropped to the tile; at
 * the large end the page fills its stage. A plate can run on below its stage, as it does beside
 * a long page.
 *
 * A picture that covers its box from the middle (an svg's `xMidYMid slice`, an img's
 * `object-fit: cover`) is framed by that box: a tall plate shows its drawing larger than a
 * wide tile shows the same one. When both ends hold one, the plate's picture is framed as the
 * tile's at the small end and as its own at the large end, so the drawing doesn't jump.
 *
 * Both ends have to be in sight. Any of the tile will do: the page lands on what shows of it,
 * and the edge of the screen cuts the rest, so each tile of a row the fold runs through grows.
 * The plate needs half, or half of as much as the screen can show: what is in sight of it is
 * what shrinks, and a sliver, cropped to the tile's shape, would bring the page around it. A
 * tile scrolled off the field, or a plate the page was read past, leaves nothing to grow from,
 * so the page thaws instead, as it does without a tile. With `reveal`, the page coming
 * in first scrolls its end into view: the field to the tile, going out; the page to its
 * plate, coming in. That is off unless asked for, because it moves the page from where it
 * would start (its top after a link, where it was left after back or forward). The page going
 * out is on screen, so it is never scrolled.
 *
 * It returns a function, which Svelte calls a moment later, once both pages are on the
 * stage, so it can find the tile in whichever page holds it. Going out, it lifts its page
 * above the arriving one, to be seen going.
 * @param {HTMLElement} node
 * @param {{ delay?: number, duration?: number, easing?: (t: number) => number, cut?: number, reveal?: boolean }} [params]
 *   `cut` is how much of the tile's top right corner is cut off, in rem, for the page to land
 *   on a tile of that shape.
 * @param {{ direction?: 'in' | 'out' | 'both' }} [options]
 */
export function grow(node: HTMLElement, { delay, duration, easing, cut, reveal }?: {
    delay?: number;
    duration?: number;
    easing?: (t: number) => number;
    cut?: number;
    reveal?: boolean;
}, { direction }?: {
    direction?: "in" | "out" | "both";
}): () => {
    delay: number;
    duration: number;
    easing: (t: number) => number;
    css: (t: number, u: number) => string;
} | {
    delay: number;
    duration: number;
    easing: (t: number) => number;
    tick: (t: number, u: number) => void;
    css: (_t: number, u: number) => string;
};
/**
 * The page a tile opened from sinks back and dims while the new page grows over it; coming
 * back, it only brightens again, in place, so the tile stays where the page shrinks into it.
 * @param {Element} _node
 * @param {{ delay?: number, duration?: number, easing?: (t: number) => number, depth?: number, dim?: number }} [params]
 * @param {{ direction?: 'in' | 'out' | 'both' }} [options]
 */
export function sink(_node: Element, { delay, duration, easing, depth, dim }?: {
    delay?: number;
    duration?: number;
    easing?: (t: number) => number;
    depth?: number;
    dim?: number;
}, { direction }?: {
    direction?: "in" | "out" | "both";
}): {
    delay: number;
    duration: number;
    easing: (t: number) => number;
    css: (_t: number, u: number) => string;
};
