import { describe, expect, it } from 'vitest';
import demoRules from './demo/demoRules.js';
import { cueOf, soundBy } from './sounds.svelte.js';

/** @param {string} slug A form of ice, or '' for the field. */
const target = (slug) => ({
	url: new URL(`https://glowing-ice.test/demo/${slug}`),
	route: { id: slug ? '/(docs)/demo/[stage]' : '/(docs)/demo' },
	params: slug ? { stage: slug } : {}
});

/** @param {string} from @param {string} to @param {object} [how] */
const cue = (from, to, how) =>
	cueOf(
		/** @type {any} */ ({
			type: 'link',
			willUnload: false,
			from: target(from),
			to: target(to),
			...how
		})
	);

describe('cueOf', () => {
	it('rises, and falls on the way back, where no rule says', () => {
		expect(cue('nilas', 'frazil')).toEqual({ direction: 'forward' });
		expect(cue('nilas', 'floe', { type: 'popstate', delta: -1 })).toEqual({ direction: 'back' });
	});

	it('sounds as the rule that plays says, while its layout is up', () => {
		const stop = soundBy(demoRules);
		expect(cue('nilas', 'frazil')).toEqual({ direction: 'back' });
		expect(cue('nilas', 'floe', { type: 'popstate', delta: -1 })).toEqual({ direction: 'forward' });
		expect(cue('', 'nilas')).toEqual({ direction: 'forward', emphasis: 'strong' });
		stop();
		expect(cue('nilas', 'frazil')).toEqual({ direction: 'forward' });
	});

	it('keeps to the rules when a layout comes back before its old self has gone', () => {
		const old = soundBy(demoRules);
		const stop = soundBy(demoRules);
		old();
		expect(cue('nilas', 'frazil')).toEqual({ direction: 'back' });
		stop();
	});

	it('is silent where the page stays, whatever the rules say', () => {
		expect(cue('nilas', 'nilas')).toBeNull();
	});
});
