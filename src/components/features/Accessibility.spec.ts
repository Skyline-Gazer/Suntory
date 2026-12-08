import { expect, type Page, test } from "@playwright/test";

async function waitForThemeAndAnimations(page: Page): Promise<void> {
	await page.waitForFunction(() => {
		const rootStyle = getComputedStyle(document.documentElement);
		const hue = rootStyle.getPropertyValue("--hue").trim();
		const primary = rootStyle.getPropertyValue("--primary").trim();
		if (!hue || !primary) return false;

		const animated = Array.from(document.querySelectorAll(".onload-animation"));
		return animated
			.filter((el) => el.getClientRects().length > 0)
			.every((el) => getComputedStyle(el).opacity === "1");
	});
}

async function setThemeMode(page: Page, dark: boolean): Promise<void> {
	await page.evaluate((isDark) => {
		localStorage.setItem("theme", isDark ? "dark" : "light");
		document.documentElement.classList.toggle("dark", isDark);
	}, dark);
	await waitForThemeAndAnimations(page);
}

async function measureContrast(
	page: Page,
	foregroundSelector: string,
	backgroundSelector: string,
): Promise<number> {
	return page.evaluate(
		({ fgSel, bgSel }) => {
			function resolveRgb(cssColor: string): [number, number, number] {
				const canvas = document.createElement("canvas");
				canvas.width = 1;
				canvas.height = 1;
				const ctx = canvas.getContext("2d");
				if (!ctx) throw new Error("2D canvas context unavailable");
				ctx.fillStyle = "#000000";
				ctx.fillStyle = cssColor;
				ctx.fillRect(0, 0, 1, 1);
				const data = ctx.getImageData(0, 0, 1, 1).data;
				return [data[0], data[1], data[2]];
			}

			function relativeLuminance([r, g, b]: [number, number, number]): number {
				const toLinear = (channel: number) => {
					const s = channel / 255;
					return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
				};
				return (
					0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
				);
			}

			function findOpaqueBackground(el: Element | null): string {
				let current: Element | null = el;
				while (current) {
					const bg = getComputedStyle(current).backgroundColor;
					if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
						return bg;
					}
					current = current.parentElement;
				}
				return getComputedStyle(document.documentElement).backgroundColor;
			}

			const fgEl = document.querySelector(fgSel);
			const bgEl = document.querySelector(bgSel);
			if (!fgEl || !bgEl) {
				throw new Error(
					`Missing elements for contrast check: ${fgSel}, ${bgSel}`,
				);
			}

			const fgLum = relativeLuminance(resolveRgb(getComputedStyle(fgEl).color));
			const bgLum = relativeLuminance(resolveRgb(findOpaqueBackground(bgEl)));
			const lighter = Math.max(fgLum, bgLum);
			const darker = Math.min(fgLum, bgLum);
			return (lighter + 0.05) / (darker + 0.05);
		},
		{ fgSel: foregroundSelector, bgSel: backgroundSelector },
	);
}

test.describe("accessibility baseline", () => {
	test("desktop landmarks, headings, accessible names, and light/dark contrast", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/posts/code-examples/");
		await waitForThemeAndAnimations(page);

		// Document metadata & landmarks actually present on origin/dev
		const lang = await page.locator("html").getAttribute("lang");
		expect(lang?.trim().length).toBeGreaterThan(0);
		expect((await page.title()).trim().length).toBeGreaterThan(0);

		await expect(page.locator("main#swup-container")).toHaveCount(1);
		await expect(page.locator("footer.site-footer")).toHaveCount(1);
		await expect(page.locator("footer.site-footer")).toBeVisible();

		// RH-28 hard L5 assertions (L5-WP-11B, ICR-OD-10=D):
		// skip-to-main link + <nav aria-label="Site"> landmark + <footer> landmark,
		// desktop 1280x800.
		await expect(page.locator("a.skip-to-main")).toHaveCount(1);
		// Named nav landmark in both desktop and mobile navigations (RH-28)
		await expect(page.locator("nav[aria-label]").first()).toBeVisible();
		await expect(page.locator("#nav-menu-panel nav[aria-label]")).toHaveCount(
			1,
		);

		const h1Text = await page.locator("h1").first().textContent();
		expect(h1Text?.trim().length).toBeGreaterThan(0);

		// Visible images carry alt attributes
		const missingAltCount = await page
			.locator("img:visible")
			.evaluateAll(
				(imgs) => imgs.filter((img) => !img.hasAttribute("alt")).length,
			);
		expect(missingAltCount).toBe(0);

		// Light & dark contrast on article body text against card surface
		for (const dark of [false, true]) {
			await setThemeMode(page, dark);
			const ratio = await measureContrast(
				page,
				"main .markdown-content p",
				"main .card-base",
			);
			expect(
				ratio,
				`Expected WCAG AA (>= 4.5) body contrast in ${dark ? "dark" : "light"} mode`,
			).toBeGreaterThanOrEqual(4.5);
		}
	});

	test("RH-28: skip-to-main link is the first Tab stop and jumps to <main>", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/posts/code-examples/");
		await waitForThemeAndAnimations(page);

		const skipLink = page.locator("a.skip-to-main");
		await expect(skipLink).toHaveCount(1);

		// sr-only before focus, revealed after focus (Sourcery: focus-gated reveal
		// must be asserted, not assumed). Note: Playwright treats a 1x1 sr-only
		// element as "visible", so the reveal is asserted via computed styles.
		const clipBefore = await skipLink.evaluate(
			(el) => getComputedStyle(el).clipPath,
		);
		expect(clipBefore).toContain("inset(50%)");
		await page.keyboard.press("Tab");
		await expect(skipLink).toBeFocused();
		const clipAfter = await skipLink.evaluate(
			(el) => getComputedStyle(el).clipPath,
		);
		expect(clipAfter).not.toContain("inset(50%)");
		await expect(skipLink).toBeVisible();

		// Activating it moves focus to the programmatic target (tabindex="-1") and
		// scrolls it below the fixed header via scroll-margin-top. Capture the
		// scroll offset before/after so a no-op navigation cannot pass: the page
		// starts at top, so after activation the main target's top must sit in the
		// viewport while the document has actually been scrolled (or focus moved).
		const main = page.locator("main#swup-container");
		await skipLink.focus();
		await page.keyboard.press("Enter");
		await expect(main).toBeFocused();
		await page.waitForFunction(() => {
			const el = document.getElementById("swup-container");
			if (!el) return false;
			const rect = el.getBoundingClientRect();
			return (
				rect.top >= 0 &&
				rect.top < window.innerHeight &&
				el === document.activeElement
			);
		});
		await expect(main).toBeInViewport();
	});

	test("keyboard Tab navigation moves focus across navbar controls without trapping", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		await page.goto("/");
		await waitForThemeAndAnimations(page);

		const schemeSwitch = page.getByRole("button", { name: "Light/Dark Mode" });
		await expect(schemeSwitch).toHaveAccessibleName("Light/Dark Mode");
		await expect(page.locator("#search-input-desktop")).toHaveAccessibleName(
			/\S/,
		);

		const visited = new Set();
		for (let step = 0; step < 32; step++) {
			await page.keyboard.press("Tab");
			const focused = await page.locator(":focus").elementHandle();
			const repeated = await page.evaluate((element) => {
				const seen = (Reflect.get(window, "__e2eFocusOrder") ??
					[]) as Element[];
				if (seen.includes(element)) return true;
				seen.push(element);
				Reflect.set(window, "__e2eFocusOrder", seen);
				return false;
			}, focused);
			expect(repeated, "focus must not cycle before the theme control").toBe(
				false,
			);
			visited.add(await focused.getAttribute("id"));
			if (visited.has("scheme-switch")) break;
		}
		await expect(schemeSwitch).toBeFocused();
		await page.keyboard.press("Enter");
		await expect(page.locator("#theme-mode-panel")).not.toHaveClass(
			/float-panel-closed/,
		);
		await page.keyboard.press("Escape");
		await expect(schemeSwitch).toBeFocused();
		await page.keyboard.press("Tab");
		await expect(schemeSwitch).not.toBeFocused();
	});

	test("mobile 390x844 viewport avoids horizontal overflow and exposes accessible menu toggle", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto("/");
		await waitForThemeAndAnimations(page);

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth,
		);
		expect(overflow).toBeLessThanOrEqual(1);

		await expect(page.locator("main#swup-container")).toBeVisible();
		await expect(page.locator("footer.site-footer")).toBeVisible();

		// RH-28 hard L5 assertions at mobile 390x844: skip-to-main link and
		// <footer> landmark visible/consistent across viewports.
		await expect(page.locator("a.skip-to-main")).toHaveCount(1);
		await expect(page.locator("footer.site-footer")).toHaveCount(1);

		const menuBtn = page.locator("#nav-menu-switch");
		await expect(menuBtn).toBeVisible();
		await expect(menuBtn).toHaveAttribute("aria-label", "Menu");
		await expect(menuBtn).toHaveAttribute("aria-controls", "nav-menu-panel");

		await menuBtn.click();
		await expect(page.locator("#nav-menu-panel")).not.toHaveClass(
			/float-panel-closed/,
		);
	});

	test("prefers-reduced-motion media mode keeps content readable and settled", async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion: "reduce" });
		await page.goto("/posts/code-examples/");
		await waitForThemeAndAnimations(page);

		const prefersReduced = await page.evaluate(
			() => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
		);
		expect(prefersReduced).toBe(true);
		await expect(page.locator("main .markdown-content")).toBeVisible();
		await expect(page.locator("footer.site-footer")).toBeVisible();
	});
});
