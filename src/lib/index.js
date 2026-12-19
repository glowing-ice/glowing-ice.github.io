/*
 * Glowing Ice: page transitions for SvelteKit, chosen by rules.
 *
 * The way in: import from here, not from the files beside it. The transitions it comes with
 * have an entry of their own (transitions.js), so an app that brings its own doesn't load
 * them.
 */
export { default as PageTransitions } from './PageTransitions.svelte';
// The same component by the name it had first, for those who like their transitions cold.
export { default as GlowingIce } from './PageTransitions.svelte';
export { defineRules } from './define.js';
export { checkRule, matchRule, passageOf, within } from './rules.js';

/**
 * @typedef {import('./rules.js').Rule} Rule
 * @typedef {import('./rules.js').AnyRule} AnyRule
 * @typedef {import('./rules.js').Passage} Passage
 * @typedef {import('./rules.js').TransitionSpec} TransitionSpec
 * @typedef {import('./rules.js').Direction} Direction
 * @typedef {import('./rules.js').Check} Check
 */
