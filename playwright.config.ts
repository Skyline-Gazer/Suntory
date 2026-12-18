import { defineConfig, devices } from "@playwright/test";

const port = 4336;
const baseURL = `http://127.0.0.1:${port}`;
const mode = process.env.SUNTORY_PLAYWRIGHT_MODE;
if (mode !== undefined && mode !== "routine" && mode !== "qualifying") {
	throw new Error(
		`SUNTORY_PLAYWRIGHT_MODE must be "routine" or "qualifying" when set; received ${JSON.stringify(mode)}`,
	);
}
const extended = mode === "routine" || mode === "qualifying";
const qualifying = mode === "qualifying";

export default defineConfig({
	projects: [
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
		...(extended
			? [{ name: "r8", testDir: "tests", testMatch: "R8.spec.ts" }]
			: []),
		...(qualifying
			? [
					{
						name: "i4c",
						testDir: "tests",
						testMatch: "wp-l5-i4c*.spec.ts",
						expect: { timeout: 15000 },
					},
				]
			: []),
	],
	timeout: 60000,
	expect: { timeout: 10000 },
	workers: 1,
	retries: extended ? 0 : process.env.CI ? 1 : 0,
	use: {
		baseURL,
		trace: "retain-on-failure",
		...(extended
			? {
					channel: "chromium",
					screenshot: "only-on-failure",
				}
			: {}),
		...devices["Desktop Chrome"],
	},
	webServer: {
		command: `pnpm preview --host 127.0.0.1 --port ${port}`,
		url: baseURL,
		reuseExistingServer: !process.env.CI,
		timeout: 120000,
		// Run Astro in this process when an agent environment is detected.
		env: { ASTRO_PREVIEW_BACKGROUND: "1" },
	},
});
