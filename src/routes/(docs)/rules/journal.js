import { passageOf } from '#lib';
import { compose, raw_fade, raw_fly, raw_scale } from '#lib/transitions.js';

/*
 * The Rules page's one example: the rules of a small photo journal (a grid of photos, a page
 * for each, an About page and a sign-in form), the navigations to try against them, and
 * the rules' source, line by line, as the page shows it. Keep the two in step: what the
 * source says is what the rule does.
 */

/** @typedef {import('#lib').AnyRule & { name: string }} JournalRule */
/** @typedef {import('#lib').Check['field']} Field */

/**
 * A rule and its source. Each line of source that sets a condition names it, so the page
 * can mark it as the condition is checked.
 * @typedef {{ rule: JournalRule, lines: [text: string, field?: Field][] }} Shown
 */

/**
 * The number of the photo a place in the journal shows. The journal is not part of this app,
 * so its params are not in the app's types.
 * @param {any} target
 */
export const photoOf = (target) => Number(target?.params?.id);

/** @type {Shown[]} */
export const JOURNAL = [
	{
		rule: { name: 'Forms swap', withType: 'form' },
		lines: [["name: 'Forms swap',"], ["withType: 'form'", 'withType']]
	},
	{
		rule: {
			name: 'Open a photo',
			fromRouteId: '/photos',
			toRouteId: '/photos/[id]',
			intro: { function: compose([raw_scale, { start: 0.85 }], raw_fade) },
			outro: { function: raw_fade }
		},
		lines: [
			["name: 'Open a photo',"],
			["fromRouteId: '/photos',", 'fromRouteId'],
			["toRouteId: '/photos/[id]',", 'toRouteId'],
			['intro: { function: compose([raw_scale, { start: 0.85 }], raw_fade) },'],
			['outro: { function: raw_fade }']
		]
	},
	{
		rule: {
			name: 'Next photo',
			fromRouteId: '/photos/[id]',
			toRouteId: '/photos/[id]',
			when: ({ from, to }) => photoOf(to) > photoOf(from),
			intro: { function: raw_fly, params: { x: '100%' } },
			outro: { function: compose([raw_fly, { x: '-30%' }], raw_fade) }
		},
		lines: [
			["name: 'Next photo',"],
			["fromRouteId: '/photos/[id]',", 'fromRouteId'],
			["toRouteId: '/photos/[id]',", 'toRouteId'],
			['when: ({ from, to }) => +to.params.id > +from.params.id,', 'when'],
			["intro: { function: raw_fly, params: { x: '100%' } },"],
			["outro: { function: compose([raw_fly, { x: '-30%' }], raw_fade) }"]
		]
	},
	{
		rule: {
			name: 'Previous photo',
			fromRouteId: '/photos/[id]',
			toRouteId: '/photos/[id]',
			when: ({ from, to }) => photoOf(to) < photoOf(from),
			intro: { function: raw_fly, params: { x: '-100%' } },
			outro: { function: compose([raw_fly, { x: '30%' }], raw_fade) }
		},
		lines: [
			["name: 'Previous photo',"],
			["fromRouteId: '/photos/[id]',", 'fromRouteId'],
			["toRouteId: '/photos/[id]',", 'toRouteId'],
			['when: ({ from, to }) => +to.params.id < +from.params.id,', 'when'],
			["intro: { function: raw_fly, params: { x: '-100%' } },"],
			["outro: { function: compose([raw_fly, { x: '30%' }], raw_fade) }"]
		]
	},
	{
		rule: {
			name: 'Back',
			direction: 'back',
			transition: { function: compose([raw_fly, { x: -48 }], raw_fade) }
		},
		lines: [
			["name: 'Back',"],
			["direction: 'back',", 'direction'],
			['transition: { function: compose([raw_fly, { x: -48 }], raw_fade) }']
		]
	},
	{
		rule: {
			name: 'Everything else',
			transition: { function: raw_fade }
		},
		lines: [["name: 'Everything else',"], ['transition: { function: raw_fade }']]
	}
];

export const RULES = JOURNAL.map((shown) => shown.rule);

/** The journal's pages, by route id: what each looks like in the little browser. */
export const PAGES = {
	'/photos': 'grid',
	'/photos/[id]': 'photo',
	'/about': 'about',
	'/login': 'login'
};

/**
 * A place in the journal, shaped like SvelteKit's NavigationTarget.
 * @param {string} path
 * @returns {any}
 */
function at(path) {
	const photo = path.match(/^\/photos\/(\d+)$/);
	return {
		url: new URL(path, 'https://journal.example'),
		params: photo ? { id: photo[1] } : {},
		route: { id: photo ? '/photos/[id]' : path },
		scroll: null
	};
}

/**
 * @typedef {object} Case
 * @property {string} id
 * @property {string} label What happens, in the reader's words.
 * @property {string} how How it starts: Link, Back button, Form.
 * @property {import('#lib').Passage & Record<'from' | 'to', import('$app/navigation').NavigationTarget>} passage
 */

/** @param {Parameters<typeof passageOf>[0]} navigation */
const passage = (navigation) => /** @type {Case['passage']} */ (passageOf(navigation));

/** @type {Case[]} */
export const CASES = [
	{
		id: 'open',
		label: 'Open photo 3 from the grid',
		how: 'Link',
		passage: passage({ type: 'link', from: at('/photos'), to: at('/photos/3') })
	},
	{
		id: 'next',
		label: 'From photo 3 to photo 4',
		how: 'Link',
		passage: passage({ type: 'link', from: at('/photos/3'), to: at('/photos/4') })
	},
	{
		id: 'back-photo',
		label: 'From photo 4 back to photo 3',
		how: 'Back button',
		passage: passage({ type: 'popstate', delta: -1, from: at('/photos/4'), to: at('/photos/3') })
	},
	{
		id: 'back-grid',
		label: 'From photo 3 back to the grid',
		how: 'Back button',
		passage: passage({ type: 'popstate', delta: -1, from: at('/photos/3'), to: at('/photos') })
	},
	{
		id: 'about',
		label: 'From the grid to About',
		how: 'Link',
		passage: passage({ type: 'link', from: at('/photos'), to: at('/about') })
	},
	{
		id: 'sign-in',
		label: 'Sign in, and land on the grid',
		how: 'Form',
		passage: passage({ type: 'form', from: at('/login'), to: at('/photos') })
	}
];

/** @param {string} id */
export const caseOf = (id) => /** @type {Case} */ (CASES.find((c) => c.id === id));
