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
	// L5-WP-11B (ICR-OD-10=D): Pure MPA + CSS `@view-transition` with 0 B router
	// JS — every in-app navigation is a full document load, so there is no
	// persistent shell element to poll for detachment (the former
	// `window.swup`-gated `isConnected` check retired with the router). The
	// `<main id="swup-container">` landmark is re-asserted fresh after the load.
	const main = page.locator("main#swup-container");
	await link.click();

	await expect(page).toHaveURL(new RegExp(`${escapeRegExp(targetPath)}$`));
	await expect(main).toBeVisible();
	await page.waitForLoadState("load");
	await page.waitForFunction(() => {
		const nodes = Array.from(document.querySelectorAll(".onload-animation"));
		return nodes
			.filter((node) => node.getClientRects().length > 0)
			.every((node) => getComputedStyle(node).opacity === "1");
	});
}
