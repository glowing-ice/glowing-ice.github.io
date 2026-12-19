/*
 * Where each page was scrolled on its stage, kept by history entry, for back and forward.
 *
 * Where the browser has the Navigation API, an entry is known by its key, which stays the
 * entry's through a reload, so the record is kept for the tab (sessionStorage) and outlives a
 * PageTransitions that unmounts in between. Elsewhere SvelteKit's `snapshot()` keeps the places
 * (PageTransitions.svelte).
 */

const STORE = 'glowing-ice:positions';

/** The Navigation API, where the browser has it. */
export const entries = typeof navigation === 'undefined' ? null : navigation;

/**
 * By instance, then by entry: how far down each page was. Read from the tab's storage once.
 * @type {Map<string, Map<string, number>> | null}
 */
let kept = null;

function store() {
	if (kept) return kept;
	kept = new Map();
	if (entries) {
		try {
			/** @type {[string, [string, number][]][]} */
			const saved = JSON.parse(sessionStorage.getItem(STORE) ?? '[]');
			for (const [scope, places] of saved) kept.set(scope, new Map(places));
		} catch {
			// Storage can be blocked or full; then places last as long as the page does.
		}
		addEventListener('pagehide', save);
	}
	return kept;
}

/** Saves the record for the tab, less the entries that have left its history. */
function save() {
	if (!kept || !entries) return;
	const live = new Set(entries.entries().map((entry) => entry.key));
	for (const places of kept.values()) {
		for (const key of places.keys()) if (!live.has(key)) places.delete(key);
	}
	try {
		const saved = [...kept].map(([scope, places]) => [scope, [...places]]);
		sessionStorage.setItem(STORE, JSON.stringify(saved));
	} catch {
		// As above: the record then lasts as long as the page.
	}
}

/**
 * The history entry the tab is on: its Navigation API key, or `null` without the API.
 * @returns {string | null}
 */
export function here() {
	return entries?.currentEntry?.key ?? null;
}

/**
 * Notes how far down a page is, for the entry it is on.
 * @param {string} scope The PageTransitions it is kept for.
 * @param {string} place The entry's key.
 * @param {number} y
 */
export function remember(scope, place, y) {
	const all = store();
	const places = all.get(scope) ?? new Map();
	places.set(place, y);
	all.set(scope, places);
}

/**
 * How far down a page was, for an entry.
 * @param {string} scope
 * @param {string} place
 * @returns {number | undefined}
 */
export function recall(scope, place) {
	return store().get(scope)?.get(place);
}
