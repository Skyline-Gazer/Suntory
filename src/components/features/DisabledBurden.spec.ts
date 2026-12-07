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
