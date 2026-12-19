import { MARKDOWN, METADATA } from '../(docs)/metadata.js';

/*
 * Where a coding agent starts: what this is, and the docs in Markdown (https://llmstxt.org).
 */

export const prerender = true;

export function GET({ url }) {
	/** @param {string} page */
	const about = (page) => {
		const { title, description } = METADATA[`/${page}`];
		return { title: title.replace('Glowing Ice — ', ''), description };
	};
	const docs = MARKDOWN.map((page) => {
		const { title, description } = about(page);
		return `- [${title}](${url.origin}/${page}.md): ${description}`;
	});
	const demo = about('demo');

	return new Response(`# Glowing Ice

> ${METADATA['/'].description}

It is the npm package \`glowing-ice\`, for SvelteKit 3 and Svelte 5. An installed package carries
these docs too, as they were for its version: \`node_modules/glowing-ice/dist/docs/\`.

## Docs

${docs.join('\n')}

## Optional

- [${demo.title}](${url.origin}/demo): ${demo.description}
- [Source](https://github.com/glowing-ice/glowing-ice.github.io): The library is in \`src/lib\`, this site in \`src/routes\`.
`);
}
