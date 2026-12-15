import { expect, test } from "@playwright/test";

test.describe("WP-L5-I4A A6 category query highlighting", () => {
	test("?category= highlights a real category pill (not a special pill)", async ({
		page,
	}) => {
		await page.goto("/archive/?category=fixtures");
		const fixturesPill = page.locator(
			'.category-pill[data-category-name="fixtures"]',
		);
		await expect(fixturesPill).toHaveAttribute("data-active", "");
		await expect(
			page.locator('[data-special-pill="archive"][data-active]'),
		).toHaveCount(0);
	});

	test("A6 negative control: unrelated category query does not highlight fixtures", async ({
		page,
	}) => {
		await page.goto("/archive/?category=nonexistent-wp-i4a");
		await expect(
			page.locator('.category-pill[data-category-name="fixtures"][data-active]'),
		).toHaveCount(0);
	});
});