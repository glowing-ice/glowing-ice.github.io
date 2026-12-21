import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			// Static files for GitHub Pages: every page is rendered at build time, and 404.html
			// boots the app for any other address.
			adapter: adapter({ fallback: '404.html' }),
			// Renders a page as soon as its link is hovered, for the shaders' pictures (src/lib/pre-snap.js).
			compilerOptions: { experimental: { async: true } },
			experimental: { forkPreloads: true },
			// The public site's origin, for the head's absolute addresses (src/routes/+layout.svelte).
			paths: { origin: 'https://glowing-ice.github.io' }
		})
	],
	test: { include: ['src/**/*.spec.js'] }
});
