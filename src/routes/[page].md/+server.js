import { resolve } from '$app/paths';
import { error } from '@sveltejs/kit';
import { MARKDOWN, METADATA } from '../(docs)/metadata.js';
import { toMarkdown } from '../markdown.js';

/*
 * A page of the docs as Markdown: /guide.md is /guide. The package carries the same files, in
 * dist/docs (package.json, prepack).
 */

// An endpoint doesn't take this from the layout.
export const prerender = true;

export const entries = () => MARKDOWN.map((page) => ({ page }));

export async function GET({ params, fetch, url }) {
	const { page } = params;
	if (!MARKDOWN.includes(page)) error(404, 'Not found');

	const address = resolve(/** @type {any} */ (`/${page}`));
	const response = await fetch(address);
	if (!response.ok) error(response.status, `${address} did not render`);

	const markdown = toMarkdown(await response.text(), {
		title: METADATA[`/${page}`].title,
		url: new URL(address, url),
		pages: MARKDOWN
	});
	return new Response(markdown, { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
}
