import { navigationCue, sound } from 'cuelume-svelte';
import { matchRule, passageOf } from '#lib';

/*
 * The site's sounds, by cuelume-svelte, which the root layout mounts. They are off until a visitor
 * turns them on: docs shouldn't make a noise unasked. The package starts with sound on, so this
 * mutes it on a first visit, and keeps an 'on' of its own where the package keeps its 'off'.
 */

const KEY = 'sound';

/** Whether the visitor has asked for sound, on this visit or an earlier one. */
function asked() {
	try {
		return localStorage.getItem(KEY) === 'on';
	} catch {
		return false;
	}
}

// The pages are rendered before anyone's choice is known, so they are drawn with sound off.
let ready = $state(false);

export const sounds = {
	/** Whether the site sounds. */
	get on() {
		return ready && sound.enabled;
	},

	/** Call on mount, once InteractionSounds has read what is stored. */
	start() {
		if (sound.enabled && !asked()) sound.toggle();
		ready = true;
	},

	/** Call from the click that asks for it. */
	toggle() {
		sound.toggle();
		if (!sound.enabled) return;
		try {
			localStorage.setItem(KEY, 'on');
		} catch {
			// not remembered, but on for this visit
		}
	}
};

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
