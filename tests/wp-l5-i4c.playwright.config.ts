import { defineConfig, devices } from "@playwright/test";

const port = 4337;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
	testDir: import.meta.dirname,
	testMatch: ["wp-l5-i4c*.spec.ts"],
	timeout: 60000,
	expect: { timeout: 15000 },
	workers: 1,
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