import { expect, test } from "@playwright/test";

// 受保护文章/相册的正文与摘要都不能出现在非正文出口（issue #3）。
const SLUG = "encrypted-demo";
const PROTECTED_ALBUM = "encrypted-test";
const DESCRIPTION = "这是一篇密码保护的示例文章，用于演示文章加密功能。";
const PLACEHOLDER = "此内容已被密码保护";

test.describe("encrypted content surfaces", () => {
	test("sitemap omits protected pages and carries no gallery URLs", async ({
		request,
	}) => {
		const response = await request.get("/sitemap-0.xml");
		expect(response.ok()).toBe(true);
		const xml = await response.text();
		expect(xml).not.toContain(`/posts/${SLUG}/`);
		// F-50：相册产品已在 WP-07 移除，sitemap 不应残留任何 /gallery/ 路径
		expect(xml).not.toContain("/gallery/");
	});

	test("gallery routes return true 404 after F-50 removal", async ({
		request,
	}) => {
		for (const path of ["/gallery/", `/gallery/${PROTECTED_ALBUM}/`]) {
			const response = await request.get(path);
			expect(response.status(), path).toBe(404);
		}
	});

	test("feeds, llms.txt and post metadata carry no protected description", async ({
		request,
	}) => {
		for (const path of ["/rss.xml", "/atom.xml", "/llms.txt"]) {
			const response = await request.get(path);
			expect(response.ok(), path).toBe(true);
			expect(await response.text(), path).not.toContain(DESCRIPTION);
		}

		const meta = await (await request.get("/api/allPostMeta.json")).json();
		const encrypted = meta.find((post: { id: string }) =>
			post.id.startsWith(SLUG),
		);
		expect(encrypted).toBeTruthy();
		expect(encrypted.description).toBe("");
		// 正常文章仍保留摘要，避免"全量屏蔽"式的过度修复
		expect(
			meta.some((post: { description?: string }) => post.description),
		).toBe(true);
	});

	test("post head, JSON-LD and OG image use the public placeholder", async ({
		page,
		request,
	}) => {
		const response = await page.goto(`/posts/${SLUG}/`);
		expect(response?.ok()).toBe(true);
		const html = await page.content();
		expect(html).not.toContain(DESCRIPTION);
		expect(html).toContain(PLACEHOLDER);
		await expect(page.locator('meta[name="description"]')).toHaveAttribute(
			"content",
			new RegExp(PLACEHOLDER),
		);
		const jsonLd = await page
			.locator('script[type="application/ld+json"]')
			.allTextContents();
		expect(jsonLd.join("\n")).toContain(PLACEHOLDER);
		await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
			"content",
			"noindex, noarchive",
		);
		expect((await request.get(`/og/${SLUG}.png`)).status()).toBe(200);
	});
});
