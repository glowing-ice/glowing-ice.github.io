/*
 * Copies shaders from the `gl-transitions` package (https://gl-transitions.com) into
 * src/lib/gl-transitions, a file for each. The package is one module of 2 MB, too much to load for
 * the few an app plays.
 *
 *     bun scripts/gl-transitions.js Tunnel Wormhole   # adds these
 *     bun scripts/gl-transitions.js                   # writes the ones there are again
 *
 * A shader is then a transition by `snap_gl(Tunnel)`, in src/lib/snap-gl.js.
 */
import { copyFile, mkdir, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';

const require = createRequire(import.meta.url);
/** @type {import('gl-transitions').Transition[]} */
const all = require('gl-transitions');
const source = dirname(require.resolve('gl-transitions/package.json'));
const { version } = require('gl-transitions/package.json');
const folder = fileURLToPath(new URL('../src/lib/gl-transitions', import.meta.url));

/** A comment for a setting: what it does, and the range its author suggests. */
const about = (/** @type {import('gl-transitions').TransitionParam} */ param) => {
	const range = param.min === undefined ? '' : `From ${param.min} to ${param.max}.`;
	const said = param.description?.replace(/\.?$/, '.') ?? '';
	return [said, range].filter(Boolean).join(' ').replaceAll('*/', '* /');
};

/** @param {import('gl-transitions').Transition} transition */
function moduleOf({ name, description = name, glsl, params }) {
	const code = glsl.replace(/[\\`]|\$\{/g, '\\$&');
	const settings = Object.entries(params).map(
		([key, param]) => `/** ${about(param)} */
			${key}: { type: '${param.type}', default: ${JSON.stringify(param.default)} }`
	);
	return `// Written by scripts/gl-transitions.js, from gl-transitions ${version}. Not to be edited here.

		/** ${description.replaceAll('*/', '* /')}. */
		export const ${name} = {
			params: /** @type {const} */ ({ ${settings.join(',\n')} }),
			glsl: \`${code}\`
		};`;
}

await mkdir(folder, { recursive: true });
const there = (await readdir(folder))
	.filter((file) => file.endsWith('.js'))
	.map((file) => basename(file, '.js'));
for (const name of new Set([...there, ...process.argv.slice(2)])) {
	const transition = all.find((each) => each.name === name);
	if (!transition) throw new Error(`gl-transitions has no ${name}`);
	if (transition.textures.length) {
		throw new Error(`${name} needs a picture of its own, which the painter can't give it`);
	}
	const file = join(folder, `${name}.js`);
	const options = { ...(await resolveConfig(file)), filepath: file };
	await writeFile(file, await format(moduleOf(transition), options));
	console.log(`${name} from gl-transitions ${version}`);
}
// The licence asks to go wherever a copy goes. The npm package gets it from here too.
await copyFile(join(source, 'LICENSE'), join(folder, 'LICENSE'));
