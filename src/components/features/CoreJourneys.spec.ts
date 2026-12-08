import { expect, test } from "@playwright/test";
import { navigateInApp } from "./navigate-in-app";

test.describe("core reader journeys", () => {
	test("fails when the required archive navigation link is removed", async ({
		page,
	}) => {
		await page.goto("/");
		await page.locator('a[href="/archive/"]').evaluateAll((links) => {
			for (const link of links) link.remove();
		});
		await expect(navigateInApp(page, "/archive/")).rejects.toThrow(
			"Missing product link to /archive/",
		);
		await expect(page).toHaveURL(/\/$/);
	});

	test("home pagination and post -> archive -> tags -> categories -> about navigation", async ({
		page,
	}) => {
		await page.goto("/");
		await expect(page.locator("main#swup-container")).toBeVisible();

		// Wait for Swup if enabled so in-app transitions exercise client routing.
		await page.waitForFunction(() => Boolean(Reflect.get(window, "swup")));
		await page.evaluate(() => {
			Reflect.set(window, "__coreJourneyMarker", true);
		});

		await navigateInApp(page, "/2/");
		await navigateInApp(page, "/");

		await navigateInApp(page, "/posts/code-examples/");
		await expect(page.locator("main .markdown-content")).toBeVisible();

		// Post -> Archive
		await navigateInApp(page, "/archive/");
		await expect(page.locator('main a[href^="/posts/"]').first()).toBeVisible();

		// Archive -> Tags
		await navigateInApp(page, "/tags/");
		expect(await page.locator("main .tag-item").count()).toBeGreaterThan(0);

		// Tags -> Categories. ICR-OD-06 (L5-WP-11A): query-param taxonomy
		// filtering on /archive/ is retired, so taxonomy links target the
		// static /tags/ and /categories/ indexes instead of /archive/?category=.
		await navigateInApp(page, "/categories/");
		expect(
			await page.locator("main .category-item, main .card-base").count(),
		).toBeGreaterThan(0);
		expect(
			await page.locator('main a[href^="/categories/"]').count(),
		).toBeGreaterThan(0);

		await navigateInApp(page, "/about/");
		await expect(page.locator("main h1").first()).toBeVisible();

		// Verify in-app navigation preserved the browsing session without full reload.
		expect(
			await page.evaluate(() => Reflect.get(window, "__coreJourneyMarker")),
		).toBe(true);
	});

	test("missing route returns 404 and offers a real home link", async ({
		page,
	}) => {
		const response = await page.goto("/missing-core-journey-route/");
		expect(response?.status()).toBe(404);
		await navigateInApp(page, "/");
	});

	test("theme toggle switches light and dark modes and persists across navigation and reload", async ({
		page,
	}) => {
		await page.goto("/");
		const switchBtn = page.locator("#scheme-switch");
		const panel = page.locator("#theme-mode-panel");
		await expect(switchBtn).toBeVisible();

		// Switch to Dark mode
		await switchBtn.click();
		await expect(panel).not.toHaveClass(/float-panel-closed/);
		await panel.getByRole("menuitem").nth(1).click();
		await expect
			.poll(() =>
				page.evaluate(() => ({
					dark: document.documentElement.classList.contains("dark"),
					stored: localStorage.getItem("theme"),
				})),
			)
			.toEqual({ dark: true, stored: "dark" });

		// Persist across in-app navigation
		await navigateInApp(page, "/archive/");
		await expect
			.poll(() =>
				page.evaluate(() =>
					document.documentElement.classList.contains("dark"),
				),
			)
			.toBe(true);

		// Switch to Light mode
		await switchBtn.click();
		await expect(panel).not.toHaveClass(/float-panel-closed/);
		await panel.getByRole("menuitem").nth(0).click();
		await expect
			.poll(() =>
				page.evaluate(() => ({
					dark: document.documentElement.classList.contains("dark"),
					stored: localStorage.getItem("theme"),
				})),
			)
			.toEqual({ dark: false, stored: "light" });

		// Persist across full page reload
		await page.reload();
		await expect
			.poll(() =>
				page.evaluate(() => ({
					dark: document.documentElement.classList.contains("dark"),
					stored: localStorage.getItem("theme"),
				})),
			)
			.toEqual({ dark: false, stored: "light" });
	});

	test("production Pagefind search returns real indexed hits with zero mocked results", async ({
		page,
	}) => {
		await page.goto("/");
		const searchInput = page.locator("#search-input-desktop");
		await expect(searchInput).toBeVisible();
		await searchInput.click();
		await searchInput.fill("Firefly");

		const panel = page.locator("#search-panel");
		await expect(panel).not.toHaveClass(/float-panel-closed/);
		await expect(
			panel
				.locator('a[href="/posts/code-examples/"]')
				.filter({ hasText: /Firefly/i }),
		).toBeVisible();

		const panelText = await panel.textContent();
		expect(panelText).not.toContain("This Is a Fake Search Result");
		expect(panelText).not.toContain("Because Pagefind cannot work");
	});
});
