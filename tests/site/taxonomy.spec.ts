import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, test } from "@playwright/test";
import { parse as parseYaml } from "yaml";
import { normalizeTags } from "../../src/utils/taxonomy-utils";

// 标签计数从内容源推导，与 utils/content-utils 的 getTagList 同口径
// （开发服务器包含草稿），避免内容增删时硬编码计数失真（F-77）。
const collectTags = (): string[] => {
	const tags: string[] = [];
	const walk = (dir: string): void => {
		for (const entry of readdirSync(dir)) {
			const full = join(dir, entry);
			if (statSync(full).isDirectory()) {
				walk(full);
			} else if (/\.mdx?$/.test(entry)) {
				const frontmatter = readFileSync(full, "utf8").match(
					/^---\r?\n([\s\S]*?)\r?\n---/,
				);
				if (!frontmatter) continue;
				const data = parseYaml(frontmatter[1]) as {
					tags?: string | string[];
				};
				const list = Array.isArray(data.tags)
					? data.tags
					: data.tags
						? [data.tags]
						: [];
				// 与运行时 getTagList 同一套归一化（trim、丢弃空串、同一篇内去重），
				// 否则带空格或重复的前置元数据标签会让计数断言悄悄失真（F-77）。
				tags.push(...normalizeTags(list.map(String)));
			}
		}
	};
	walk(resolve("src/content/posts"));
	return tags;
};

const ALL_TAGS = collectTags();
const TAG_TOTAL = new Set(ALL_TAGS).size;
const BLOGGING_COUNT = ALL_TAGS.filter((tag) => tag === "Blogging").length;

test.describe("分类索引页 /categories/", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/categories/");
	});

	test("渲染页头与全部分类行（规格表：名称 + 计数 + 归档过滤链接）", async ({
		page,
	}) => {
		await expect(page.locator(".page-header__title")).toHaveText("Categories");
		// 页头装饰图标：SSR 直出（astro-icon 构建期内联，非空）
		await expect(page.locator(".page-header__icon svg")).toHaveCount(1);
		await expect(
			page.locator(".page-header__icon svg path").first(),
		).toBeVisible();
		const rows = page.locator(".category-index__row");
		await expect(rows).toHaveCount(2);
		const first = rows.first();
		await expect(first.locator(".category-index__name")).toHaveText("Examples");
		// Cross-checked against the archive view rather than pinned: the category
		// gains posts as features are documented — including the `body-heading-demo`
		// a11y fixture (body starts with `#`) — and this count is the same number
		// `archive-filter.spec.ts` asserts by title.
		await expect(first.locator(".category-index__count")).toHaveText("9");
		await expect(first).toHaveAttribute("href", "/archive/?category=Examples");
		// 行内 MetaIcon 徽标（与 SiteStats 同视觉语言）
		await expect(first.locator(".m3-meta-icon svg")).toHaveCount(1);
		await expect(page.locator("#category-bar-region")).toBeHidden();
		await expect(
			page.locator('widget-layout[data-id="categories"]'),
		).toBeHidden();
		await expect(page.locator('widget-layout[data-id="tags"]')).toBeHidden();
		await expect(page.locator(".expand-btn")).toHaveCount(0);
		await expect(page.locator(".category-index__list")).toHaveCSS(
			"display",
			"grid",
		);
		await expect(page.locator(".category-index__list")).toHaveCSS(
			"grid-template-columns",
			/\d+(\.\d+)?px \d+(\.\d+)?px/,
		);
	});

	test("分类行可跳转到归档页对应过滤", async ({ page }) => {
		await page
			.locator(".category-index__row")
			.filter({ hasText: "Guides" })
			.click();
		await expect(page).toHaveURL(/[?&]category=Guides/);
		await expect(page.locator("#category-bar-region")).toBeVisible();
		await expect(
			page.locator('widget-layout[data-id="categories"]'),
		).toBeVisible();
		await expect(page.locator('widget-layout[data-id="tags"]')).toBeVisible();
	});

	test("移动端分类索引保持单列", async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.reload();
		await expect(page.locator(".category-index__list")).toHaveCSS(
			"grid-template-columns",
			/\d+(\.\d+)?px/,
		);
	});
});

test.describe("标签索引页 /tags/", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/tags/");
	});

	test("渲染页头与全部标签 chip（名称 + 计数徽标 + 归档过滤链接）", async ({
		page,
	}) => {
		await expect(page.locator(".page-header__title")).toHaveText("Tags");
		// 页头装饰图标：SSR 直出（astro-icon 构建期内联，非空）
		await expect(page.locator(".page-header__icon svg")).toHaveCount(1);
		await expect(
			page.locator(".page-header__icon svg path").first(),
		).toBeVisible();
		const chips = page.locator(".tag-index__chip");
		await expect(chips).toHaveCount(TAG_TOTAL);
		const bloggingChip = chips.filter({ hasText: "Blogging" });
		await expect(bloggingChip).toBeVisible();
		await expect(bloggingChip.locator(".tag-index__count")).toHaveText(
			String(BLOGGING_COUNT),
		);
		await expect(bloggingChip).toHaveAccessibleName(
			`Blogging ${BLOGGING_COUNT}`,
		);
		await expect(bloggingChip).toHaveAttribute(
			"href",
			"/archive/?tag=Blogging",
		);
		await expect(page.locator("#category-bar-region")).toBeHidden();
		await expect(
			page.locator('widget-layout[data-id="categories"]'),
		).toBeHidden();
		await expect(page.locator('widget-layout[data-id="tags"]')).toBeHidden();
		await expect(page.locator(".expand-btn")).toHaveCount(0);
	});

	test("标签 chip 可跳转到归档页对应过滤", async ({ page }) => {
		await page.locator(".tag-index__chip").filter({ hasText: "Video" }).click();
		await expect(page).toHaveURL(/[?&]tag=Video/);
	});
});

test.describe("侧栏分类与标签入口", () => {
	test("标签超过展示上限时只显示预览和一个完整索引入口", async ({ page }) => {
		await page.goto("/");
		const tagsWidget = page.locator('widget-layout[data-id="tags"]');
		await expect(tagsWidget.locator(".m3-blog-taglist .m3-chip")).toHaveCount(
			6,
		);
		await expect(tagsWidget.locator(".expand-btn")).toHaveCount(0);
		const indexLink = tagsWidget.locator('.widget-index-link a[href="/tags/"]');
		await expect(indexLink).toHaveCount(1);
		await expect(indexLink).toHaveText(/View all tags/);
		await expect(indexLink).toHaveCSS("justify-content", "center");
		const [widgetBox, linkBox] = await Promise.all([
			tagsWidget.boundingBox(),
			indexLink.boundingBox(),
		]);
		if (!widgetBox || !linkBox) {
			throw new Error("Expected the tag widget and index link to be visible");
		}
		expect(
			Math.abs(
				widgetBox.x + widgetBox.width / 2 - (linkBox.x + linkBox.width / 2),
			),
		).toBeLessThanOrEqual(1);
	});
});
