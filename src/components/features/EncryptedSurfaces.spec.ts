import { expect, test } from "@playwright/test";

// 受保护文章/相册的正文与摘要都不能出现在非正文出口（issue #3）。
const SLUG = "encrypted-demo";
const PROTECTED_ALBUM = "encrypted-test";
const DESCRIPTION = "这是一篇密码保护的示例文章，用于演示文章加密功能。";
const PLACEHOLDER = "此内容已被密码保护";

test.describe("encrypted content surfaces", () => {
	test("sitemap omits protected pages but keeps public ones", async ({
		request,
	}) => {
		const response = await request.get("/sitemap-0.xml");
		expect(response.ok()).toBe(true);
		const xml = await response.text();
		expect(xml).not.toContain(`/posts/${SLUG}/`);
		expect(xml).not.toContain(`/gallery/${PROTECTED_ALBUM}/`);
		expect(xml).toContain("/gallery/firefly-2026/");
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
