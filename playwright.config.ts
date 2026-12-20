import { defineConfig, devices } from '@playwright/test';

// A port of its own, so a preview of another project is never tested by mistake.
const PORT = 4180;

export default defineConfig({
	testDir: './e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	// No test shares anything with another, so there is one for each core. More don't make it faster.
	workers: process.env.CI ? '100%' : undefined,
	reporter: [['list'], ['html', { open: 'never' }]],
	// A busy machine can take seconds to draw what a test waits for. One that passes waits no longer.
	expect: { timeout: 15_000 },
	use: { baseURL: `http://localhost:${PORT}`, trace: 'on-first-retry' },
	projects: [
		{ name: 'chromium', use: { ...devices['Desktop Chrome'] } },
		{ name: 'webkit', use: { ...devices['Desktop Safari'] } },
		{ name: 'firefox', use: { ...devices['Desktop Firefox'] } }
	],
	webServer: {
		command: `bun run build && bun run preview --port ${PORT} --strictPort`,
		url: `http://localhost:${PORT}`,
		reuseExistingServer: false
	}
});
