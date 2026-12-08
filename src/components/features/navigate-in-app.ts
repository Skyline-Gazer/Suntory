import { expect, type Page } from "@playwright/test";

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizePath(href: string): string {
	return href.startsWith("/") ? href : `/${href}`;
}

/** Open the actual product link, revealing its desktop dropdown when needed. */
export async function navigateInApp(page: Page, href: string): Promise<void> {
	const targetPath = normalizePath(href);
	const selector = `a[href=${JSON.stringify(targetPath)}]`;
	let link = page
		.locator(`${selector}:not([data-dropdown-menu] a):visible`)
		.first();

	if (!(await link.count())) {
		const dropdown = page
			.locator("[data-dropdown]:visible")
			.filter({
				has: page.locator(selector),
			})
			.first();
		if (await dropdown.count()) {
			await dropdown.locator(".dropdown-trigger").hover();
			link = dropdown.locator(selector).first();
		}
	}
	if (!(await link.count())) {
		throw new Error(`Missing product link to ${targetPath}`);
	}
	const main = page.locator("main#swup-container");
	const previousMain = await main.elementHandle();
	const usesSwup = await page.evaluate(() =>
		Boolean(Reflect.get(window, "swup")),
	);
	await link.click();

	await expect(page).toHaveURL(new RegExp(`${escapeRegExp(targetPath)}$`));
	if (usesSwup) {
		await expect
			.poll(() => previousMain.evaluate((element) => element.isConnected))
			.toBe(false);
	}
	await expect(main).toBeVisible();
	await page.waitForFunction(() => {
		const nodes = Array.from(document.querySelectorAll(".onload-animation"));
		return nodes
			.filter((node) => node.getClientRects().length > 0)
			.every((node) => getComputedStyle(node).opacity === "1");
	});
}
