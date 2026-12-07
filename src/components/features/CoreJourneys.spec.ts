import { expect, type Page, test } from "@playwright/test";

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizePath(href: string): string {
	return href.startsWith("/") ? href : `/${href}`;
}

/**
 * Reusable in-app navigation helper designed for clean Stage-2 (`L5-WP-11B`) cutover.
 * Prefers clicking an existing visible internal anchor and falls back to an in-main
 * anchor click so active client-side routers (Swup on `origin/dev`) or native MPA /
 * View Transitions handle the transition without test-level router coupling.
 */
export async function navigateInApp(page: Page, href: string): Promise<void> {
	const targetPath = normalizePath(href);
	const clickableSelector = await page.evaluate((url) => {
		const main = document.querySelector("main");
		if (main) {
			const candidates = Array.from(
				main.querySelectorAll<HTMLAnchorElement>(`a[href="${url}"]`),
			);
			for (const candidate of candidates) {
				const style = getComputedStyle(candidate);
				const rect = candidate.getBoundingClientRect();
				if (
					rect.width > 0 &&
					rect.height > 0 &&
					style.visibility !== "hidden" &&
					style.opacity !== "0" &&
					style.pointerEvents !== "none"
				) {
					candidate.setAttribute("data-e2e-nav-target", "true");
					return 'main a[data-e2e-nav-target="true"]';
				}
			}
		}

		const existing = document.getElementById("__e2e-in-app-nav");
		existing?.remove();
		const anchor = document.createElement("a");
		anchor.id = "__e2e-in-app-nav";
		anchor.href = url;
		anchor.textContent = url;
		(main ?? document.body).append(anchor);
		return "#__e2e-in-app-nav";
	}, targetPath);

	await page.locator(clickableSelector).first().click();

	await expect(page).toHaveURL(new RegExp(`${escapeRegExp(targetPath)}$`));
	await expect(page.locator("main#swup-container")).toBeVisible();
	await page.waitForFunction(() => {
		const nodes = Array.from(document.querySelectorAll(".onload-animation"));
		return nodes
			.filter((node) => node.getClientRects().length > 0)
			.every((node) => getComputedStyle(node).opacity === "1");
	});
}

test.describe("core reader journeys", () => {
	test("home -> post -> archive -> tags -> categories in-app navigation", async ({
		page,
	}) => {
		await page.goto("/");
		await expect(page.locator("main#swup-container")).toBeVisible();

		// Wait for Swup if enabled so in-app transitions exercise client routing.
		await page.waitForFunction(() => Boolean(Reflect.get(window, "swup")));
		await page.evaluate(() => {
			Reflect.set(window, "__coreJourneyMarker", true);
		});

		const postHref = await page
			.locator('main a[href^="/posts/"]:visible')
			.evaluateAll((links) => {
				for (const link of links) {
					const href = link.getAttribute("href");
					if (href && !href.includes("encrypted")) return href;
				}
				return null;
			});
		expect(postHref).toBeTruthy();

		// Home -> Post
		await navigateInApp(page, postHref as string);
		await expect(page.locator("main .markdown-content")).toBeVisible();

		// Post -> Archive
		await navigateInApp(page, "/archive/");
		await expect(page.locator('main a[href^="/posts/"]').first()).toBeVisible();

		// Archive -> Tags
		await navigateInApp(page, "/tags/");
		expect(await page.locator("main .tag-item").count()).toBeGreaterThan(0);

		// Tags -> Categories
		await navigateInApp(page, "/categories/");
		expect(
			await page.locator('main a[href*="/archive/?category="]').count(),
		).toBeGreaterThan(0);

		// Verify in-app navigation preserved the browsing session without full reload.
		expect(
			await page.evaluate(() => Reflect.get(window, "__coreJourneyMarker")),
		).toBe(true);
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
		const resultLinks = panel.locator('a[href^="/"]');
		await expect(resultLinks.first()).toBeVisible();

		const panelText = await panel.textContent();
		expect(panelText).not.toContain("This Is a Fake Search Result");
		expect(panelText).not.toContain("Because Pagefind cannot work");
	});
});
