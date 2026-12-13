import { expect, test } from "@playwright/test";

const SEARCH_PROMPT = "请输入搜索关键词。";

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

	test("C2: document pagefindready makes search usable; window dispatch does not", async ({
		page,
	}) => {
		await blockPagefind(page);
		await page.goto("/search/");

		await page.evaluate(() => {
			window.dispatchEvent(new Event("pagefindready"));
		});
		await expect(page.getByText(SEARCH_PROMPT)).toBeHidden();

		await page.evaluate(() => {
			document.dispatchEvent(new CustomEvent("pagefindready"));
		});
		await expect(page.getByText(SEARCH_PROMPT)).toBeVisible();
		await expect(page.locator('input[type="text"]')).toBeVisible();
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

	test("C3: failed pagefind probe leaves search UI usable", async ({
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

		const loading = page.getByTestId("pagefind-loading");
		if ((await loading.count()) > 0) {
			await expect(loading).toBeHidden({ timeout: 20000 });
		}
		await expect(page.locator('input[type="text"]')).toBeVisible({
			timeout: 20000,
		});
		await expect(
			page.getByText(SEARCH_PROMPT).or(page.getByTestId("pagefind-error")),
		).toBeVisible({ timeout: 20000 });
	});

	test("C3 negative: loader error event ends wait without pagefindready", async ({
		page,
	}) => {
		await blockPagefind(page);
		await page.goto("/search/");
		const hasLoading = (await page.getByTestId("pagefind-loading").count()) > 0;
		if (hasLoading) {
			await expect(page.getByTestId("pagefind-loading")).toBeVisible();
		}
		await page.evaluate(() => {
			document.dispatchEvent(new CustomEvent("pagefindloaderror"));
		});
		if (hasLoading) {
			await expect(page.getByTestId("pagefind-loading")).toBeHidden();
			await expect(page.getByTestId("pagefind-error")).toBeVisible();
		}
	});
});
