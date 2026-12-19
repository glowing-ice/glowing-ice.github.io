/*
 * The pages' titles and descriptions, by route id without the docs' own (place.js): '/' is the
 * landing page. The app around them renders them in its head.
 */

/** The pages that are in Markdown too, for coding agents (routes/[page].md). */
export const MARKDOWN = ['guide', 'rules', 'scope', 'scroll', 'transitions'];

/** @type {Record<string, { title: string, description: string }>} */
export const METADATA = {
	'/': {
		title: 'Glowing Ice — Page Transitions for SvelteKit, Chosen by Rules',
		description:
			'Glowing Ice plays a transition between the page you leave and the page you reach, picked by rules: nested layouts, scrolling pages, back and forward, and reduced motion.'
	},
	'/guide': {
		title: 'Glowing Ice — Guide: Set Up Page Transitions in SvelteKit',
		description:
			'Put Glowing Ice around a layout and list your rules: nested layouts, pages that scroll, back and forward, the transitions it comes with, and how to bring your own.'
	},
	'/rules': {
		title: 'Glowing Ice — Rules, by Example',
		description:
			'One photo journal’s transition rules, tried live in a matcher and taken apart a condition at a time: routes, navigation type, direction, when(), order, in and out, and hooks.'
	},
	'/scope': {
		title: 'Glowing Ice — Scope: Nested Layouts, One Animation',
		description:
			'How nested PageTransitions share the work: the deepest one whose layout holds both pages plays the navigation, mapped live on an app that nests four.'
	},
	'/scroll': {
		title: 'Glowing Ice — Scroll: Pages That Keep Their Place',
		description:
			'Why pages jump when a router scrolls during a transition, shown side by side, how Glowing Ice holds each in its place, and when to give pages a stage of their own to scroll on.'
	},
	'/transitions': {
		title: 'Glowing Ice — Transitions: Exact Values You Can Combine',
		description:
			'Replacements for Svelte’s fly, fade and scale. Compare them side by side: exact opacity, pages that leave early, moving and shrinking together, and fades that hide the background.'
	},
	'/demo': {
		title: 'Glowing Ice — Demo: Five Forms of Sea Ice',
		description:
			'From frazil to floe: each form grows out of its tile, slides to the next, and shrinks back on the way out, while a strip names the rule that played.'
	},
	'/demo/[stage]': {
		title: 'Glowing Ice — Demo: Sea Ice, Form by Form',
		description:
			'One form of new sea ice, from the Glowing Ice demo: step through them by link, arrow keys or the browser’s buttons, and see which rule plays each passage.'
	}
};
