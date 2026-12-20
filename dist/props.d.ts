import type { Snippet } from 'svelte';
import type { LayoutId, Rule } from './rules.js';

/*
 * Written by hand, unlike the library's other types, and copied to the package as it is. Types
 * made from a JSDoc comment would spell out `LayoutId` as it stands here, as the layouts of this
 * site, for every app that installs the package.
 */

export interface Props {
	/** The layout's children. */
	children: Snippet;
	/** The rules, in order: the first that matches a navigation plays. Without any, pages swap at once. */
	rules?: readonly Rule[];
	/** For an instance in a deeper layout: that layout's route id, such as '/(app)/docs'. */
	scope?: LayoutId;
	/**
	 * Each page scrolls on its own stage, not with the document, and back and forward return to
	 * where it was. It needs a height to fill: the layout around it as tall as the window, for one.
	 */
	scroll?: boolean;
	/** Logs each navigation, its route ids and the rule it matched, as a warning. */
	debug?: boolean;
}
