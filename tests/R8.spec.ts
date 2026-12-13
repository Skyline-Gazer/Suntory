import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

for (const route of ["/", "/2/", "/archive/", "/categories/", "/tags/"]) {
	test(`R8.7 draft and unlisted stay off ${route}`, async ({ page }) => {
		const html = readFileSync(`dist${route}index.html`, "utf8");
		expect((await page.goto(route))?.status()).toBe(200);
		for (const flag of ["draft", "unlisted"]) {
			const slug = `wp10-fixture-${flag}`;
			expect(html.includes(slug)).toBe(false);
			await expect(page.locator(`a[href*="${slug}"]`)).toHaveCount(0);
			await expect(page.locator("body")).not.toContainText(
				new RegExp(`WP10 Fixture ${flag} Post`, "i"),
			);
		}
		// These indexes show counts, not slugs. All three fixtures share a
		// term, so either hidden post would inflate the visible count.
		if (route === "/categories/") {
			await expect(page.locator('h2[title="fixtures"] + p')).toHaveText(/^1\D/);
		} else if (route === "/tags/") {
			await expect(
				page
					.locator("a.tag-item")
					.filter({ hasText: "wp10-fixture" })
					.locator(".tag-count-badge"),
			).toHaveText("1");
		} else {
			await expect(page.locator('a[href^="/posts/"]').first()).toBeAttached();
		}
	});
}
