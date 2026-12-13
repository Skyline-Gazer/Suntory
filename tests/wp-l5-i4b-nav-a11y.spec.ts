import { expect, test } from "@playwright/test";

const DESKTOP = { width: 1280, height: 800 };

test.describe("WP-L5-I4B nav accessibility and colors", () => {
	test("F3 closed dropdown menu is invisible and items not tab-reachable", async ({
		page,
	}) => {
		await page.setViewportSize(DESKTOP);
		await page.goto("/");
		const trigger = page
			.locator("[data-dropdown-trigger]")
			.filter({ hasText: "文章" })
			.first();
		await expect(trigger).toBeVisible();
		const menu = trigger.locator(
			"xpath=ancestor::*[@data-dropdown][1]//*[@data-dropdown-menu]",
		);
		await expect(trigger).toHaveAttribute("aria-expanded", "false");
		const visibility = await menu.evaluate(
			(el) => getComputedStyle(el).visibility,
		);
		expect(visibility).toBe("hidden");
		await trigger.focus();
		await page.keyboard.press("Tab");
		const expandedAfterTab = await trigger.getAttribute("aria-expanded");
		expect(expandedAfterTab).toBe("false");
	});

	test("F3 after keyboard open, menu items are tab reachable", async ({
		page,
	}) => {
		await page.setViewportSize(DESKTOP);
		await page.goto("/");
		const trigger = page
			.locator("[data-dropdown-trigger]")
			.filter({ hasText: "文章" })
			.first();
		await trigger.focus();
		await page.keyboard.press("ArrowDown");
		await expect(trigger).toHaveAttribute("aria-expanded", "true");
		const visibility = await trigger
			.locator("xpath=ancestor::*[@data-dropdown][1]//*[@data-dropdown-menu]")
			.evaluate((el) => getComputedStyle(el).visibility);
		expect(visibility).toBe("visible");
		const firstItem = page
			.locator('[data-dropdown]:has([aria-expanded="true"]) .dropdown-item')
			.first();
		await expect(firstItem).toBeFocused();
	});

	test("F4 tab past last item closes dropdown; tab between items keeps it open", async ({
		page,
	}) => {
		await page.setViewportSize(DESKTOP);
		await page.goto("/");
		const trigger = page
			.locator("[data-dropdown-trigger]")
			.filter({ hasText: "文章" })
			.first();
		await trigger.focus();
		await page.keyboard.press("ArrowDown");
		const itemCount = await page
			.locator('[data-dropdown]:has([aria-expanded="true"]) .dropdown-item')
			.count();
		for (let i = 0; i < itemCount; i++) {
			await page.keyboard.press("Tab");
			if (i < itemCount - 1) {
				await expect(trigger).toHaveAttribute("aria-expanded", "true");
			}
		}
		await expect(trigger).toHaveAttribute("aria-expanded", "false");
	});

	test("F4 negative control: tab between items keeps aria-expanded true", async ({
		page,
	}) => {
		await page.setViewportSize(DESKTOP);
		await page.goto("/");
		const trigger = page
			.locator("[data-dropdown-trigger]")
			.filter({ hasText: "文章" })
			.first();
		await trigger.focus();
		await page.keyboard.press("ArrowDown");
		await page.keyboard.press("Tab");
		await expect(trigger).toHaveAttribute("aria-expanded", "true");
	});

	test("F6 retained keyboard: Escape closes and returns focus to trigger", async ({
		page,
	}) => {
		await page.setViewportSize(DESKTOP);
		await page.goto("/");
		const trigger = page
			.locator("[data-dropdown-trigger]")
			.filter({ hasText: "文章" })
			.first();
		await trigger.focus();
		await page.keyboard.press("Enter");
		await expect(trigger).toHaveAttribute("aria-expanded", "true");
		await page.keyboard.press("Escape");
		await expect(trigger).toHaveAttribute("aria-expanded", "false");
		await expect(trigger).toBeFocused();
	});

	test("F6 ArrowDown opens and cycles dropdown items", async ({ page }) => {
		await page.setViewportSize(DESKTOP);
		await page.goto("/");
		const trigger = page
			.locator("[data-dropdown-trigger]")
			.filter({ hasText: "文章" })
			.first();
		await trigger.focus();
		await page.keyboard.press("ArrowDown");
		const items = page.locator(
			'[data-dropdown]:has([aria-expanded="true"]) .dropdown-item',
		);
		await expect(items.first()).toBeFocused();
		await page.keyboard.press("ArrowDown");
		await expect(items.nth(1)).toBeFocused();
	});

	test("F6 retained keyboard: Space toggles dropdown open and closed", async ({
		page,
	}) => {
		await page.setViewportSize(DESKTOP);
		await page.goto("/");
		const trigger = page
			.locator("[data-dropdown-trigger]")
			.filter({ hasText: "文章" })
			.first();
		await trigger.focus();
		await page.keyboard.press("Space");
		await expect(trigger).toHaveAttribute("aria-expanded", "true");
		await page.keyboard.press("Space");
		await expect(trigger).toHaveAttribute("aria-expanded", "false");
	});

	test("F6 negative control: Space does not toggle when trigger is not focused", async ({
		page,
	}) => {
		await page.setViewportSize(DESKTOP);
		await page.goto("/");
		const trigger = page
			.locator("[data-dropdown-trigger]")
			.filter({ hasText: "文章" })
			.first();
		await page.locator("main").click({ position: { x: 8, y: 8 } });
		await page.keyboard.press("Space");
		await expect(trigger).toHaveAttribute("aria-expanded", "false");
	});

	test("F6 ArrowUp from first item wraps to last item", async ({ page }) => {
		await page.setViewportSize(DESKTOP);
		await page.goto("/");
		const trigger = page
			.locator("[data-dropdown-trigger]")
			.filter({ hasText: "文章" })
			.first();
		await trigger.focus();
		await page.keyboard.press("ArrowDown");
		const items = page.locator(
			'[data-dropdown]:has([aria-expanded="true"]) .dropdown-item',
		);
		const count = await items.count();
		await expect(items.first()).toBeFocused();
		await page.keyboard.press("ArrowUp");
		await expect(items.nth(count - 1)).toBeFocused();
	});

	test("F6 negative control: ArrowUp from second item focuses first", async ({
		page,
	}) => {
		await page.setViewportSize(DESKTOP);
		await page.goto("/");
		const trigger = page
			.locator("[data-dropdown-trigger]")
			.filter({ hasText: "文章" })
			.first();
		await trigger.focus();
		await page.keyboard.press("ArrowDown");
		const items = page.locator(
			'[data-dropdown]:has([aria-expanded="true"]) .dropdown-item',
		);
		await page.keyboard.press("ArrowDown");
		await expect(items.nth(1)).toBeFocused();
		await page.keyboard.press("ArrowUp");
		await expect(items.first()).toBeFocused();
	});

	test("F6 click outside closes dropdown", async ({ page }) => {
		await page.setViewportSize(DESKTOP);
		await page.goto("/");
		const trigger = page
			.locator("[data-dropdown-trigger]")
			.filter({ hasText: "文章" })
			.first();
		await trigger.focus();
		await page.keyboard.press("Enter");
		await expect(trigger).toHaveAttribute("aria-expanded", "true");
		await page.locator("main").click({ position: { x: 8, y: 8 } });
		await expect(trigger).toHaveAttribute("aria-expanded", "false");
	});

	test("F6 negative control: click on open trigger does not close dropdown", async ({
		page,
	}) => {
		await page.setViewportSize(DESKTOP);
		await page.goto("/");
		const trigger = page
			.locator("[data-dropdown-trigger]")
			.filter({ hasText: "文章" })
			.first();
		await trigger.focus();
		await page.keyboard.press("Enter");
		await expect(trigger).toHaveAttribute("aria-expanded", "true");
		await trigger.click();
		await expect(trigger).toHaveAttribute("aria-expanded", "true");
	});

	const colorCases = [
		{
			className: "btn-plain",
			light: "rgba(0, 0, 0, 0.75)",
			dark: "rgba(255, 255, 255, 0.75)",
		},
		{
			className: "btn-regular",
			light: null as string | null,
			dark: "rgba(255, 255, 255, 0.75)",
			useCssVarLight: true,
		},
		{
			className: "dropdown-item",
			light: "rgba(0, 0, 0, 0.75)",
			dark: "rgba(255, 255, 255, 0.75)",
		},
		{
			className: "text-90",
			light: "rgba(0, 0, 0, 0.9)",
			dark: "rgba(255, 255, 255, 0.9)",
		},
		{
			className: "text-75",
			light: "rgba(0, 0, 0, 0.75)",
			dark: "rgba(255, 255, 255, 0.75)",
		},
		{
			className: "text-50",
			light: "rgba(0, 0, 0, 0.5)",
			dark: "rgba(255, 255, 255, 0.5)",
		},
		{
			className: "text-30",
			light: "rgba(0, 0, 0, 0.3)",
			dark: "rgba(255, 255, 255, 0.3)",
		},
		{
			className: "text-25",
			light: "rgba(0, 0, 0, 0.25)",
			dark: "rgba(255, 255, 255, 0.25)",
		},
	] as const;

	for (const c of colorCases) {
		test(`H2 computed color .${c.className} light and dark`, async ({
			page,
		}) => {
			await page.setViewportSize(DESKTOP);
			await page.goto("/");
			const colors = await page.evaluate((className) => {
				const readColor = (cls: string) => {
					const node = document.createElement("span");
					node.className = cls;
					document.body.appendChild(node);
					const color = getComputedStyle(node).color;
					node.remove();
					return color;
				};
				const light = readColor(className);
				document.documentElement.classList.add("dark");
				const dark = readColor(className);
				return { light, dark };
			}, c.className);
			if (c.useCssVarLight) {
				expect(colors.light).toMatch(/^oklch\(|^oklab\(|^rgba?\(/);
				expect(colors.light).not.toBe(c.dark);
			} else {
				expect(colors.light).toBe(c.light);
			}
			expect(colors.dark).toBe(c.dark);
		});
	}

	test("H2 negative control: text-25 does not match text-90 alpha in dark", async ({
		page,
	}) => {
		await page.setViewportSize(DESKTOP);
		await page.goto("/");
		await page.evaluate(() => {
			document.documentElement.classList.add("dark");
			localStorage.setItem("theme", "dark");
		});
		const colors = await page.evaluate(() => {
			const mk = (cls: string) => {
				const node = document.createElement("span");
				node.className = cls;
				document.body.appendChild(node);
				const color = getComputedStyle(node).color;
				node.remove();
				return color;
			};
			return { t25: mk("text-25"), t90: mk("text-90") };
		});
		expect(colors.t25).not.toBe(colors.t90);
	});
});
