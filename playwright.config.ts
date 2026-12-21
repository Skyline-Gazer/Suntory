import { defineConfig, devices } from "@playwright/test";

const port = 4336;
const baseURL = `http://127.0.0.1:${port}`;
const qualifying = process.env.CI_PLAYWRIGHT_QUALIFYING === "1";
const i4cProjects = qualifying
	? [
			{
				name: "wp-l5-i4c-pagefind",
				testDir: "tests",
				testMatch: "wp-l5-i4c-pagefind.spec.ts",
			},
			{
				name: "wp-l5-i4c-panzoom",
				testDir: "tests",
				testMatch: "wp-l5-i4c-panzoom.spec.ts",
			},
		]
	: [];

export default defineConfig({
	projects: [
		...i4cProjects,
		{
			name: "features",
			testDir: "src/components/features",
			testMatch: [
				"CodeGroupManager.spec.ts",
				"PublicationSurfaces.spec.ts",
				"NoindexAmendmentConformance.spec.ts",
				"CoreJourneys.spec.ts",
				"Accessibility.spec.ts",
				"DisabledBurden.spec.ts",
			],
		},
		{
			name: "wp-l5-i4a",
			testDir: "tests",
			testMatch: "wp-l5-i4a-category-query.spec.ts",
		},
		{
			name: "wp-l5-i4b",
			testDir: "tests",
			testMatch: "wp-l5-i4b-nav-a11y.spec.ts",
		},
		{
			name: "r8",
			testDir: "tests",
			testMatch: "R8.spec.ts",
		},
	],
	timeout: 60000,
	expect: { timeout: 10000 },
	workers: 1,
	retries: 0,
	use: { baseURL, trace: "retain-on-failure", ...devices["Desktop Chrome"] },
	webServer: {
		command: `pnpm preview --host 127.0.0.1 --port ${port}`,
		url: baseURL,
		reuseExistingServer: !process.env.CI,
		timeout: 120000,
		// Run Astro in this process when an agent environment is detected.
		env: { ASTRO_PREVIEW_BACKGROUND: "1" },
	},
});
