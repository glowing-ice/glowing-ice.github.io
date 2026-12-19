import { describe, expect, it } from 'vitest';
import { toMarkdown } from './markdown.js';

const url = new URL('https://ice.example/guide');

/** @param {string} article */
const md = (article) =>
	toMarkdown(`<nav><a href="/rules">Rules</a></nav><article>${article}</article>`, {
		title: 'Ice: Guide',
		url,
		pages: ['guide', 'rules']
	});

describe('toMarkdown', () => {
	it('keeps the article only, under a title that stands on its own', () => {
		expect(md('<header><a href="/">Ice</a><h1>Guide</h1></header><p>Put it\n\ton.</p>')).toBe(
			'# Ice: Guide\n\nPut it on.\n'
		);
	});

	it('links to the other files beside it, and to the site for the rest', () => {
		const links = [
			['./rules#checked', 'rules.md#checked'],
			['#own', '#own'],
			['/demo', 'https://ice.example/demo'],
			['https://svelte.dev/docs', 'https://svelte.dev/docs']
		];
		for (const [href, to] of links) {
			expect(md(`<p><a href="${href}">a <code>link</code></a></p>`)).toBe(`[a \`link\`](${to})\n`);
		}
	});

	it('keeps a heading’s id, for the links that lead to it', () => {
		expect(md('<h2 id="own">Your own</h2>')).toBe('## Your own <a id="own"></a>\n');
	});

	it('escapes what Markdown would take for its own, and leaves code as it is', () => {
		expect(md('<p>a * b, [c], 1 &lt; 2 <code>a * [b]</code></p>')).toBe(
			'a \\* b, \\[c\\], 1 < 2 `a * [b]`\n'
		);
	});

	it('keeps a sample to the letter, with its language and its file', () => {
		const code = (/** @type {string} */ text, caption = '') =>
			md(`<figure>${caption}<pre><code>${text}</code></pre></figure>`);
		expect(code('<span>const</span> a = {\n\tb: `*`\n};')).toBe(
			'```js\nconst a = {\n\tb: `*`\n};\n```\n'
		);
		expect(code('npm install ice')).toBe('```bash\nnpm install ice\n```\n');
		expect(code('let a;', '<figcaption>a.svelte</figcaption>')).toBe(
			'`a.svelte`:\n\n```svelte\nlet a;\n```\n'
		);
		expect(code('&lt;!-- a.svelte --&gt;', '<figcaption>a.svelte</figcaption>')).toBe(
			'```svelte\n<!-- a.svelte -->\n```\n'
		);
	});

	it('puts a sample marked line by line back together, without the marks', () => {
		expect(
			md(`<figure><div><code>a,</code><span>fails</span></div><div><code>b</code></div></figure>`)
		).toBe('```js\na,\nb\n```\n');
	});

	it('makes a table, what a cell adds in brackets', () => {
		expect(
			md(`<table><thead><tr><th>Go</th><th>Plays</th></tr></thead>
				<tbody><tr><td>Home <span>Link</span></td><td><strong>a|b</strong></td></tr></tbody></table>`)
		).toBe('| Go | Plays |\n| --- | --- |\n| Home (Link) | **a\\|b** |\n');
	});

	it('makes a list of fields, and one of points that may hold a sample', () => {
		expect(
			md('<dl><div><dt><code>a</code> <code>b | c</code></dt><dd>What it is.</dd></div></dl>')
		).toBe('- `a` (`b | c`): What it is.\n');
		expect(
			md('<ul><li>One: <figure><pre><code>a\n\nb</code></pre></figure></li><li>Two</li></ul>')
		).toBe('- One:\n\n  ```js\n  a\n\n  b\n  ```\n- Two\n');
	});

	it('links to the page where a live figure stands', () => {
		expect(md('<div><div data-live><button>Play</button></div></div>')).toBe(
			'[Try it live](https://ice.example/guide)\n'
		);
	});

	it('fails on an element it does not know, rather than lose it', () => {
		expect(() => md('<blockquote>Lost</blockquote>')).toThrow('No Markdown for <blockquote>');
		expect(() => md('<p><em>Lost</em></p>')).toThrow('No Markdown for <em>');
	});
});
