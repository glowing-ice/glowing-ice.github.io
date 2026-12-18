import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/*
 * The record of places, over the life of a tab. Loading the module again stands for a reload:
 * it starts with nothing but the tab's storage.
 */

/** @type {Map<string, string>} */
let storage;
/** The tab's history, by key. @type {string[]} */
let history;
/** @type {(() => void)[]} */
let leaving;

async function load() {
	vi.resetModules();
	leaving = [];
	return import('./positions.js');
}

/** The page goes, as it does on a reload. */
const leave = () => leaving.forEach((listener) => listener());

beforeEach(() => {
	storage = new Map();
	history = ['a', 'b'];
	vi.stubGlobal('navigation', {
		currentEntry: { key: 'b' },
		entries: () => history.map((key) => ({ key }))
	});
	vi.stubGlobal('sessionStorage', {
		getItem: (/** @type {string} */ key) => storage.get(key) ?? null,
		setItem: (/** @type {string} */ key, /** @type {string} */ value) => storage.set(key, value)
	});
	vi.stubGlobal('addEventListener', (/** @type {string} */ type, /** @type {() => void} */ on) => {
		if (type === 'pagehide') leaving.push(on);
	});
});

afterEach(() => vi.unstubAllGlobals());

describe('positions', () => {
	it('keeps a place by instance and by entry', async () => {
		const { here, recall, remember } = await load();
		expect(here()).toBe('b');
		remember('/', 'a', 100);
		remember('/', 'b', 200);
		remember('/docs', 'a', 300);
		expect(recall('/', 'a')).toBe(100);
		expect(recall('/', 'b')).toBe(200);
		expect(recall('/docs', 'a')).toBe(300);
		expect(recall('/docs', 'b')).toBeUndefined();
		expect(recall('/elsewhere', 'a')).toBeUndefined();
	});

	it('keeps them through a reload', async () => {
		const before = await load();
		before.remember('/', 'a', 100);
		leave();
		const after = await load();
		expect(after.recall('/', 'a')).toBe(100);
	});

	it('forgets the entries that have left the history', async () => {
		const before = await load();
		before.remember('/', 'a', 100);
		before.remember('/', 'b', 200);
		history = ['a'];
		leave();
		const after = await load();
		expect(after.recall('/', 'a')).toBe(100);
		expect(after.recall('/', 'b')).toBeUndefined();
	});

	it('starts afresh from storage it cannot read', async () => {
		storage.set('glowing-ice:positions', '{ not json');
		const { recall, remember } = await load();
		expect(recall('/', 'a')).toBeUndefined();
		remember('/', 'a', 100);
		expect(recall('/', 'a')).toBe(100);
	});

	it('lasts as long as the page where storage is blocked', async () => {
		const blocked = () => {
			throw new Error('blocked');
		};
		vi.stubGlobal('sessionStorage', { getItem: blocked, setItem: blocked });
		const { recall, remember } = await load();
		remember('/', 'a', 100);
		expect(leave).not.toThrow();
		expect(recall('/', 'a')).toBe(100);
	});

	it('knows no entry without the Navigation API', async () => {
		vi.stubGlobal('navigation', undefined);
		const { entries, here } = await load();
		expect(entries).toBeNull();
		expect(here()).toBeNull();
	});
});
