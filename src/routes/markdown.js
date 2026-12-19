import { parse } from 'parse5';

/*
 * The docs as Markdown, for coding agents: made from a page as it is published, so the two can't
 * drift apart. It knows the elements the docs are written in, and fails the build on any other,
 * rather than leave something out unnoticed.
 *
 * A live figure is marked `data-live`. There is nothing in it to read, so a link to the page
 * takes its place.
 */

/** @typedef {import('parse5').DefaultTreeAdapterTypes.Element} Element */
/** @typedef {import('parse5').DefaultTreeAdapterTypes.ChildNode} Node */

/** @param {Node} node @returns {node is Element} */
const isElement = (node) => 'tagName' in node;

/** @param {Element} node @param {string} name */
const attribute = (node, name) => node.attrs.find((each) => each.name === name)?.value;

/** @param {Element} node @param {(each: Element) => boolean} test @returns {Element[]} */
const all = (node, test) =>
	node.childNodes
		.filter(isElement)
		.flatMap((child) => [...(test(child) ? [child] : []), ...all(child, test)]);

/** @param {Node} node @returns {string} */
const textOf = (node) =>
	'value' in node ? node.value : 'childNodes' in node ? node.childNodes.map(textOf).join('') : '';

/** @param {string} text */
const squeeze = (text) => text.replace(/\s+/g, ' ').trim();

/**
 * Code in a line of text, between more backticks than it holds itself.
 * @param {string} code
 */
function inlineCode(code) {
	const longest = Math.max(0, ...(code.match(/`+/g) ?? []).map((run) => run.length));
	const fence = '`'.repeat(longest + 1);
	return longest ? `${fence} ${code} ${fence}` : `${fence}${code}${fence}`;
}

/** @param {string} code @param {string | undefined} file */
function languageOf(code, file) {
	if (file?.endsWith('.svelte') || /^(<|\{#)/.test(code)) return 'svelte';
	return /^npm /.test(code) ? 'bash' : 'js';
}

/**
 * @param {string} html A page of the docs.
 * @param {object} page
 * @param {string} page.title Takes the place of its heading, which counts on the site around it.
 * @param {URL} page.url Where it is published.
 * @param {string[]} page.pages The pages that are in Markdown too, such as 'guide'.
 * @returns {string}
 */
export function toMarkdown(html, { title, url, pages }) {
	const [article, ...others] = all(
		/** @type {any} */ (parse(html)),
		(node) => node.tagName === 'article'
	);
	if (!article || others.length) throw new Error(`${url.pathname} should have one article`);

	/** @param {Element} node */
	const unknown = (node) =>
		new Error(`No Markdown for <${node.tagName}> in ${url.pathname}: teach markdown.js`);

	/**
	 * A link between two of these pages names the file, beside this one, so it works on the site
	 * and in the package alike. Any other is whole.
	 * @param {string} href
	 */
	function linkTo(href) {
		const to = new URL(href, url);
		if (to.origin !== url.origin) return to.href;
		if (to.pathname === url.pathname && to.hash) return to.hash;
		const page = to.pathname.slice(1);
		return pages.includes(page) ? `${page}.md${to.hash}` : to.href;
	}

	/** @param {Node} node @returns {string} */
	function inline(node) {
		if ('value' in node) return node.value.replace(/[\\`*_[\]]|<(?=[a-z/!])/gi, '\\$&');
		if (!isElement(node)) return '';
		switch (node.tagName) {
			case 'code':
				return inlineCode(squeeze(textOf(node)));
			case 'strong':
				return `**${line(node)}**`;
			case 'a':
				return `[${line(node)}](${linkTo(attribute(node, 'href') ?? '')})`;
			case 'span':
				return node.childNodes.map(inline).join('');
			case 'svg':
				return '';
			default:
				throw unknown(node);
		}
	}

	/** @param {Element} node */
	const line = (node) => squeeze(node.childNodes.map(inline).join(''));

	/** @param {Element} node */
	function figure(node) {
		const caption = all(node, (each) => each.tagName === 'figcaption')[0];
		const file = caption && squeeze(textOf(caption));
		// A sample is one <code>, or one to a line where the lines are marked one by one.
		const code = all(node, (each) => each.tagName === 'code')
			.map(textOf)
			.join('\n');
		// Some samples name their file themselves, in a comment on top.
		const named = !file || code.includes(file);
		return [
			...(named ? [] : [`${inlineCode(file)}:`]),
			`\`\`\`${languageOf(code, file)}\n${code}\n\`\`\``
		];
	}

	/** @param {Element} node */
	function table(node) {
		const rows = all(node, (each) => each.tagName === 'tr').map((row) =>
			row.childNodes.filter(isElement).map((cell) =>
				// What a cell adds in smaller type goes in brackets.
				squeeze(
					cell.childNodes
						.map((child) =>
							isElement(child) && child.tagName === 'span' ? `(${line(child)})` : inline(child)
						)
						.join('')
				).replaceAll('|', '\\|')
			)
		);
		rows.splice(
			1,
			0,
			rows[0].map(() => '---')
		);
		return rows.map((cells) => `| ${cells.join(' | ')} |`).join('\n');
	}

	/** @param {Element} node */
	function fields(node) {
		const [names, abouts] = ['dt', 'dd'].map((tag) => all(node, (each) => each.tagName === tag));
		return names
			.map((name, index) => {
				const [field, type] = all(name, (each) => each.tagName === 'code').map((each) =>
					inlineCode(squeeze(textOf(each)))
				);
				return `- ${field} (${type}): ${line(abouts[index])}`;
			})
			.join('\n');
	}

	/** @param {Element} node @returns {string} */
	function item(node) {
		const text = node.childNodes.filter((child) => !isElement(child) || child.tagName !== 'figure');
		const figures = node.childNodes
			.filter(isElement)
			.filter((child) => child.tagName === 'figure')
			.flatMap(figure);
		return [squeeze(text.map(inline).join('')), ...figures]
			.join('\n\n')
			.replace(/\n(?=.)/g, '\n  ');
	}

	/** @param {Element} node @returns {string[]} */
	function blocks(node) {
		if (attribute(node, 'data-live') !== undefined) return [`[Try it live](${url.href})`];
		switch (node.tagName) {
			case 'article':
			case 'header':
			case 'div':
				return node.childNodes.filter(isElement).flatMap(blocks);
			case 'h1':
				return [`# ${title}`];
			case 'h2': {
				const id = attribute(node, 'id');
				return [`## ${line(node)}${id ? ` <a id="${id}"></a>` : ''}`];
			}
			case 'p':
				return [line(node)];
			case 'ul':
				return [
					node.childNodes
						.filter(isElement)
						.map((each) => `- ${item(each)}`)
						.join('\n')
				];
			case 'figure':
				return figure(node);
			case 'table':
				return [table(node)];
			case 'dl':
				return [fields(node)];
			case 'a':
				// The way home, above the heading on a narrow screen.
				return [];
			default:
				throw unknown(node);
		}
	}

	return `${blocks(article).join('\n\n')}\n`;
}
