import all from 'gl-transitions';
import { describe, expect, it } from 'vitest';
import { defineRules } from './index.js';
import { snap_gl, snap_gl_big_pixels, snap_gl_cross_warp, snap_gl_viewfinder } from './snap-gl.js';

/*
 * How the shaders play is for e2e/snap-gl.spec.ts, which has WebGL. As in define.spec.js, each
 * `@ts-expect-error` is a mistake that `bun run check` has to find.
 */

/** @type {Record<string, Record<string, import('./painter.js').Shader>>} */
const copied = import.meta.glob('./gl-transitions/*.js', { eager: true });

describe('the shaders in gl-transitions/', () => {
	it.each(Object.entries(copied))('%s is as the package has it', (file, module) => {
		const name = file.replace(/^.*\/|\.js$/g, '');
		const { glsl, params } = module[name];
		const original = all.find((each) => each.name === name);
		expect(glsl).toBe(original?.glsl);
		const settings = Object.entries(original?.params ?? {}).map(([key, param]) => [
			key,
			{ type: param.type, default: param.default }
		]);
		expect(params).toEqual(Object.fromEntries(settings));
	});
});

describe('the types of snap_gl', () => {
	it("know a shader's settings, by their names in it", () => {
		defineRules([
			{ transition: { function: snap_gl_viewfinder } },
			{
				transition: {
					function: snap_gl_viewfinder,
					params: { duration: 1200, prismRadius: 0.2, hudColor: [1, 1, 1, 1] }
				}
			},
			{ transition: { function: snap_gl_big_pixels, params: { smoothly: true } } }
		]);
		// @ts-expect-error misspelled
		defineRules([{ transition: { function: snap_gl_viewfinder, params: { prismRadios: 0.2 } } }]);
		// @ts-expect-error not a number
		defineRules([{ transition: { function: snap_gl_viewfinder, params: { prismRadius: '1' } } }]);
		// @ts-expect-error a colour has four parts
		defineRules([{ transition: { function: snap_gl_viewfinder, params: { hudColor: [1, 1] } } }]);
		// @ts-expect-error it has no settings
		defineRules([{ transition: { function: snap_gl_cross_warp, params: { speed: 1 } } }]);
	});

	it('take it for both pages only', () => {
		defineRules([{ transition: { function: snap_gl_cross_warp } }]);
		// @ts-expect-error only the page that arrives
		defineRules([{ intro: { function: snap_gl_cross_warp } }]);
	});

	it("take a shader of one's own, and one looked up in the package", () => {
		const own = snap_gl({
			glsl: `uniform float edge;
				vec4 transition(vec2 uv) { return uv.x < edge ? getToColor(uv) : getFromColor(uv); }`,
			params: { edge: { type: 'float', default: 0.5 } }
		});
		const looked = snap_gl(all[0]);
		defineRules([
			{ transition: { function: own, params: { edge: 0.2 } } },
			{ transition: { function: looked, params: { easing: (t) => t, pleats: 6 } } }
		]);
		// @ts-expect-error misspelled
		defineRules([{ transition: { function: own, params: { egde: 0.2 } } }]);
	});
});
