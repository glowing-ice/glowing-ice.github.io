/*
 * What the demo's PageTransitions is playing, for the strip above it to show. The demo's rules
 * report it themselves, through their hooks.
 */

/** @typedef {import('../sounds.svelte.js').SoundingRule & { name: string, how: string }} NamedRule */

export const live = $state({
	/** The name of the rule that played last. @type {string | null} */
	rule: null,
	playing: false,
	/** Counts passages, so the strip can restart its timeline for each. */
	runs: 0
});

/**
 * The rule, with hooks that tell the strip when it starts and stops playing.
 * @param {NamedRule} rule
 * @returns {NamedRule}
 */
export function observed(rule) {
	return {
		...rule,
		onintrostart: () => {
			live.rule = rule.name;
			live.playing = true;
			live.runs += 1;
		},
		onintroend: () => {
			live.playing = false;
		}
	};
}

/**
 * The rule played `factor` times slower.
 * @param {NamedRule} rule
 * @param {number} factor
 * @returns {NamedRule}
 */
export function slowed(rule, factor) {
	/** @param {import('#lib').TransitionSpec | undefined} spec */
	const slow = (spec) =>
		spec && {
			...spec,
			params: { ...spec.params, duration: (spec.params?.duration ?? 400) * factor }
		};
	return { ...rule, intro: slow(rule.intro), outro: slow(rule.outro) };
}
