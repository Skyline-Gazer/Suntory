import { expect, type Page, test } from "@playwright/test";

const DISALLOWED_THIRD_PARTY_PATTERNS: ReadonlyArray<RegExp> = [
	// F-71: Analytics providers (Google Analytics, Microsoft Clarity, Umami, 51.la)
	/googletagmanager\.com/i,
	/google-analytics\.com/i,
	/clarity\.ms/i,
	/umami\.is/i,
	/51\.la/i,
	// F-44: Comment providers (Twikoo, Waline, Giscus, Disqus, Artalk)
	/twikoo/i,
	/waline/i,
	/giscus\.app/i,
	/esm\.sh\/giscus/i,
	/disqus\.com/i,
	/artalk/i,
];

export function findDisallowedThirdPartyRequests(
	urls: readonly string[],
): string[] {
	return urls.filter((requestUrl) =>
		DISALLOWED_THIRD_PARTY_PATTERNS.some((pattern) => pattern.test(requestUrl)),
	);
}

function attachRequestCollector(page: Page): string[] {
	const requests: string[] = [];
	page.on("request", (request) => {
		requests.push(request.url());
	});
	return requests;
}

test.describe("baseline disabled-burden contract (F-44 & F-71)", () => {
	test("baseline build emits zero third-party comment or analytics requests across core routes", async ({
		page,
	}) => {
		const requests = attachRequestCollector(page);
		const routes = [
			"/",
			"/posts/code-examples/",
			"/archive/",
			"/about/",
			"/guestbook/",
		];

		for (const route of routes) {
			const response = await page.goto(route, { waitUntil: "networkidle" });
			expect(response?.ok(), route).toBe(true);

			// F-44: commentConfig.type === "none" must not mount comment container
			await expect(page.locator("#post-comments"), route).toHaveCount(0);

			// F-71: empty analytics IDs must not inject analytics script tags
			const analyticsScriptCount = await page.locator("script").evaluateAll(
				(scripts) =>
					scripts.filter((script) => {
						const src = script.getAttribute("src") ?? "";
						const id = script.getAttribute("id") ?? "";
						return (
							id === "LA_COLLECT" ||
							/googletagmanager\.com|google-analytics\.com|clarity\.ms|umami\.is|51\.la/i.test(
								src,
							)
						);
					}).length,
			);
			expect(analyticsScriptCount, route).toBe(0);
		}

		const disallowed = findDisallowedThirdPartyRequests(requests);
		expect(
			disallowed,
			`Unexpected third-party comment/analytics requests: ${disallowed.join(", ")}`,
		).toEqual([]);
	});

	test("negative detector catches injected third-party analytics and comment requests", async ({
		page,
	}) => {
		const requests = attachRequestCollector(page);

		// Intercept synthetic third-party probes so no external network traffic occurs.
		await page.route("**/*", (route) => {
			const url = route.request().url();
			if (/googletagmanager\.com|cdn\.jsdelivr\.net\/npm\/twikoo/i.test(url)) {
				return route.fulfill({
					status: 200,
					headers: { "access-control-allow-origin": "*" },
					contentType: "application/javascript",
					body: "/* synthetic detector probe */",
				});
			}
			return route.continue();
		});

		await page.goto("/", { waitUntil: "networkidle" });
		expect(findDisallowedThirdPartyRequests(requests)).toEqual([]);

		// Inject a synthetic external analytics request and comment script request
		await page.evaluate(async () => {
			await fetch("https://www.googletagmanager.com/gtag/js?id=G-TESTDETECTOR");
			await fetch(
				"https://cdn.jsdelivr.net/npm/twikoo@1.7.14/dist/twikoo.min.js",
			);
		});

		const detected = findDisallowedThirdPartyRequests(requests);
		expect(detected.length).toBe(2);
		expect(detected[0]).toContain("googletagmanager.com");
		expect(detected[1]).toContain("twikoo");
	});
});

test.describe("full disabled-burden acceptance (F-60..63 & optional defaults, L5-WP-09)", () => {
	test("post-trim default build carries zero decorative feature output", async ({
		page,
	}) => {
		const requests = attachRequestCollector(page);

		for (const route of ["/", "/posts/code-examples/", "/about/"]) {
			const response = await page.goto(route, { waitUntil: "networkidle" });
			expect(response?.ok(), route).toBe(true);

			// F-60: no Sakura canvas / effect remnants
			await expect(page.locator("canvas#canvas_sakura"), route).toHaveCount(0);

			// F-61: no Live2D container
			await expect(page.locator("#l2d-widget-container"), route).toHaveCount(0);

			// F-62: no Spine model container
			await expect(page.locator("#spine-model-container"), route).toHaveCount(
				0,
			);

			// F-63: no music player switch, nav panel, or audio elements
			await expect(page.locator("#music-player-switch"), route).toHaveCount(0);
			await expect(page.locator("#music-nav-panel"), route).toHaveCount(0);
			await expect(page.locator("audio"), route).toHaveCount(0);

			// Optional widgets default OFF (announcement / stats / calendar).
			// Real DOM anchors: WidgetLayout renders <widget-layout data-id={id}>,
			// Calendar/SiteStats also carry #calendar-widget / site-stats container ids.
			await expect(
				page.locator('widget-layout[data-id="announcement"]'),
				route,
			).toHaveCount(0);
			await expect(page.locator("#site-stats"), route).toHaveCount(0);
			await expect(page.locator("#calendar-widget"), route).toHaveCount(0);

			// Immersive reading controls default OFF (F-26/D-04 kept optional entry,
			// post.immersiveReading.enable=false hides the entry-point button).
			await expect(page.locator("#immersive-reading-btn"), route).toHaveCount(
				0,
			);
		}

		// F-60..63: removed decorative features must issue zero requests.
		// Scope note (P2-NEW-OD-04): the zero-external-request mandate applies to
		// OPTIONAL/removed features in their disabled state. KEEP features with
		// legitimate runtime fetches (e.g. F-51 project GitHub cards over
		// api.github.com) are exempt and covered by their own contracts.
		const removedFeatureRequests = requests.filter((url) =>
			/meting|kuwo|kugou|netease|plantuml|sakura|live2d|spine-player|l2d/i.test(
				url,
			),
		);
		expect(
			removedFeatureRequests,
			`Removed decorative features must make zero requests, got: ${removedFeatureRequests.join(", ")}`,
		).toEqual([]);
	});

	test("scrubbed demo credentials never appear in served pages (SEC-R11-08d)", async ({
		page,
	}) => {
		for (const route of ["/", "/posts/code-examples/", "/about/"]) {
			const response = await page.goto(route, { waitUntil: "load" });
			expect(response?.ok(), route).toBe(true);
			const html = (await response?.text()) ?? "";
			expect(html, route).not.toContain("0ef34371450f9c6c809deaadec6aa8f3");
		}
	});

	test("zero localStorage panel writes on load", async ({ page }) => {
		const panelWrites: string[] = [];
		await page.addInitScript(() => {
			const original = window.localStorage.setItem.bind(window.localStorage);
			window.localStorage.setItem = (key: string, value: string) => {
				(panelWrites as string[]).push(key);
				original(key, value);
			};
		});
		await page.goto("/", { waitUntil: "networkidle" });
		expect(panelWrites, "localStorage keys written on load").toEqual([]);
	});
});

test.describe("disabled optional routes return true 404 (F-52/F-55/F-59)", () => {
	for (const route of ["/booknav/", "/sponsor/", "/vndb/"]) {
		test(`disabled route ${route} is not emitted (true 404)`, async ({
			page,
		}) => {
			const response = await page.goto(route, { waitUntil: "load" });
			expect(response?.status(), route).toBe(404);
		});
	}
});
