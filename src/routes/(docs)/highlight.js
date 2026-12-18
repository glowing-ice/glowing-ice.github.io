/*
 * Just enough highlighting for the docs' samples (JavaScript, Svelte markup, a little CSS):
 * comments recede, strings and tags glow, keywords stand out, object keys tint (a key wins
 * over a keyword: `function:` is a key). Anything else is left plain.
 */

/** @typedef {{ text: string, kind?: 'comment' | 'string' | 'tag' | 'keyword' | 'number' | 'key' }} Token */

const PATTERN = new RegExp(
	[
		/(\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)/.source,
		/('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`)/.source,
		/(<\/?[A-Za-z][\w.-]*|\/?>)/.source,
		/([A-Za-z_$][\w$-]*)(?=\??:(?!:))/.source,
		/\b(\d+(?:\.\d+)?)\b/.source,
		/\b(import|from|export|default|const|let|function|return|new|true|false|null|undefined)\b/
			.source
	].join('|'),
	'g'
);

/** @type {Token['kind'][]} */
const KINDS = ['comment', 'string', 'tag', 'key', 'number', 'keyword'];

/**
 * @param {string} code
 * @returns {Token[]}
 */
export function highlight(code) {
	/** @type {Token[]} */
	const tokens = [];
	let last = 0;
	for (const match of code.matchAll(PATTERN)) {
		const index = match.index ?? 0;
		if (index > last) tokens.push({ text: code.slice(last, index) });
		const group = match.findIndex((value, i) => i > 0 && value !== undefined);
		tokens.push({ text: match[0], kind: KINDS[group - 1] });
		last = index + match[0].length;
	}
	if (last < code.length) tokens.push({ text: code.slice(last) });
	return tokens;
}
