/**
 * The history entry the tab is on: its Navigation API key, or `null` without the API.
 * @returns {string | null}
 */
export function here(): string | null;
/**
 * Notes how far down a page is, for the entry it is on.
 * @param {string} scope The PageTransitions it is kept for.
 * @param {string} place The entry's key.
 * @param {number} y
 */
export function remember(scope: string, place: string, y: number): void;
/**
 * How far down a page was, for an entry.
 * @param {string} scope
 * @param {string} place
 * @returns {number | undefined}
 */
export function recall(scope: string, place: string): number | undefined;
/** The Navigation API, where the browser has it. */
export const entries: Navigation | null;
