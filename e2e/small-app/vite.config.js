import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// The tests run on the app twice: as SvelteKit is, and in the mode `forks`, with its `forkPreloads`,
// which renders a page as soon as its link is hovered. Each has a folder of its own, as both are built
// at the same time.
export default defineConfig(({ mode }) => {
	const forks = mode === 'forks';
	return {
		plugins: [
			sveltekit({
				outDir: `.svelte-kit/${mode}`,
				compilerOptions: { experimental: { async: forks } },
				experimental: { forkPreloads: forks }
			})
		]
	};
});
