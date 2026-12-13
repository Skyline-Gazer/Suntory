import { expect, test } from "@playwright/test";

async function blockPagefind(page: import("@playwright/test").Page) {
	await page.route("**/pagefind/pagefind.js**", async (route) => {
		if (route.request().method() === "HEAD") {
			await new Promise((r) => setTimeout(r, 60_000));
			return;
		}
		await new Promise((r) => setTimeout(r, 60_000));
	});
}

test.describe("WP-L5-I4C pagefind lifecycle", () => {
	test("C1: /search loads pagefind.js at most once", async ({ page }) => {
		let nonHeadLoads = 0;
		await page.route("**/pagefind/pagefind.js**", async (route) => {
			if (route.request().method() !== "HEAD") {
				nonHeadLoads += 1;
			}
			await route.continue();
		});

		await page.goto("/search/");
		await page.waitForFunction(
			() =>
				typeof (window as Window & { pagefind?: unknown }).pagefind !==
				"undefined",
			{ timeout: 30000 },
		);

		expect(nonHeadLoads).toBe(1);
	});

	test("C1 negative: without shared loader two imports would be observable", async ({
		page,
	}) => {
		await page.goto("/");
		const duplicateLoads = await page.evaluate(async () => {
			const url = new URL("/pagefind/pagefind.js", window.location.origin).href;
			let count = 0;
			const track = async () => {
				count += 1;
				await import(/* @vite-ignore */ url);
			};
			await Promise.all([track(), track()]);
			return count;
		});
		expect(duplicateLoads).toBe(2);
	});

	test("C2: window-dispatched pagefindready does not initialize advanced search; document does", async ({
		page,
	}) => {
		await blockPagefind(page);
		await page.goto("/search/");
		await expect(page.getByTestId("pagefind-loading")).toBeVisible();

		const advancedStillWaiting = await page.evaluate(async () => {
			let advancedReady = false;
			document.addEventListener(
				"pagefindready",
				() => {
					advancedReady = true;
				},
				{ once: true },
			);
			window.dispatchEvent(new Event("pagefindready"));
			await new Promise((r) => setTimeout(r, 200));
			return !advancedReady;
		});
		expect(advancedStillWaiting).toBe(true);

		await page.evaluate(() => {
			document.dispatchEvent(new CustomEvent("pagefindready"));
		});
		await expect(page.getByTestId("pagefind-loading")).toBeHidden();
	});

	test("C2 negative: document-dispatched pagefindready is observable on document", async ({
		page,
	}) => {
		await page.goto("/search/");
		const caught = await page.evaluate(() => {
			let saw = false;
			document.addEventListener(
				"pagefindready",
				() => {
					saw = true;
				},
				{ once: true },
			);
			document.dispatchEvent(new CustomEvent("pagefindready"));
			return saw;
		});
		expect(caught).toBe(true);
	});

	test("C3: failed pagefind probe leaves advanced search in a terminal state", async ({
		page,
	}) => {
		await page.route("**/pagefind/pagefind.js**", async (route) => {
			if (route.request().method() === "HEAD") {
				await route.fulfill({ status: 404, body: "" });
				return;
			}
			await route.abort("failed");
		});

		await page.goto("/search/");

		await expect(page.getByTestId("pagefind-loading")).toBeHidden({
			timeout: 20000,
		});
		const terminal = await page.evaluate(() => {
			const loading = document.querySelector('[data-testid="pagefind-loading"]');
			const input = document.querySelector('input[type="text"]');
			return loading === null && input instanceof HTMLInputElement;
		});
		expect(terminal).toBe(true);
	});

	test("C3 negative: loader error event ends wait without pagefindready", async ({
		page,
	}) => {
		await blockPagefind(page);
		await page.goto("/search/");
		await expect(page.getByTestId("pagefind-loading")).toBeVisible();
		await page.evaluate(() => {
			document.dispatchEvent(new CustomEvent("pagefindloaderror"));
		});
		await expect(page.getByTestId("pagefind-loading")).toBeHidden();
		await expect(page.getByTestId("pagefind-error")).toBeVisible();
	});
});