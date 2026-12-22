import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? 4336);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
	projects: [
		{
			name: "features",
			testDir: "src/components/features",
			testMatch: "**/*.spec.ts",
		},
		{
			name: "e2e",
			testDir: "tests",
			testMatch: "**/*.spec.ts",
		},
	],
	timeout: 60000,
	expect: { timeout: 10000 },
	workers: process.env.CI ? "50%" : undefined,
	retries: process.env.CI ? 1 : 0,
	use: { baseURL, trace: "retain-on-failure", ...devices["Desktop Chrome"] },
	webServer: {
		command: `pnpm preview --host 127.0.0.1 --port ${port}`,
		url: baseURL,
		reuseExistingServer: !process.env.CI,
		timeout: 120000,
		env: { ASTRO_PREVIEW_BACKGROUND: "1" },
	},
});
