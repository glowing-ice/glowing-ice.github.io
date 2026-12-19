import { navigationCue } from 'cuelume-svelte';
import { matchRule, passageOf } from '#lib';

/*
 * How the site's navigations sound, by cuelume-svelte, which the root layout mounts. Sound is on
 * until a visitor mutes it (SoundButton.svelte), and the package remembers that they have.
 */

/**
 * A rule that also says how its passage sounds.
 * @typedef {import('#lib').Rule & { cue: import('cuelume-svelte').PlayOptions }} SoundingRule
 */

/** @type {(readonly SoundingRule[])[]} */
const sounding = [];

/**
 * Lets a list of rules choose the sound of what they match, while their layout is up.
 * @param {readonly SoundingRule[]} rules
 * @returns {() => void} stops
 */
export function soundBy(rules) {
	sounding.push(rules);
	return () => {
		sounding.splice(sounding.indexOf(rules), 1);
	};
}

/**
 * How a navigation sounds: as the rule that plays it says, or rising, and falling on the way back.
 * @type {import('cuelume-svelte').Navigate}
 */
export function cueOf(navigation) {
	const cue = navigationCue(navigation);
	return cue && { ...cue, ...matchRule(sounding.flat(), passageOf(navigation))?.cue };
}
