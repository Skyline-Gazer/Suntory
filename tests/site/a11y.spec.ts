import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * 真实站点页面 A11y 锁定（axe-core / WCAG 2.1 AA）
 * 与 tests/atoms/a11y.spec.ts（原子测试页）互补：这里扫描博客真实页面
 * （首页 / 归档 / 关于 / 文章页），覆盖整站语义结构（header/nav/aside landmark）、
 * 内容层（Markdown、GitHub 卡片）与深色模式下的对比度。
 * 说明：
 * - GitHub 卡片（::github 指令）请求被 mock 为固定成功响应，避免外部配额或网络抖动影响扫描。
 * - 扫描前等待 onload-animation 全部收敛（opacity 1），防止动画中间帧误报。
 * - 断言页面确实处于目标模式，防止主题未应用导致“假通过”。
 */
const pages = [
	{ name: "404", path: "/404/" },
	{ name: "首页", path: "/" },
	{ name: "首页-网格", path: "/", layout: "grid" },
	{ name: "归档", path: "/archive/" },
	{ name: "友链", path: "/friends/" },
	{ name: "番剧", path: "/anime/" },
	{ name: "站点罗盘", path: "/compass/" },
	{ name: "技能", path: "/skills/" },
	{ name: "项目", path: "/projects/" },
	{ name: "设备展示", path: "/devices/" },
	{ name: "游戏", path: "/games/" },
	{ name: "时间线", path: "/timeline/" },
	{ name: "受保护相册", path: "/albums/EncryptedExample/" },
	{ name: "关于", path: "/about/" },
	{ name: "文章页", path: "/posts/guide/" },
	// 正文以 `#` 开头的文章：正文一级标题被降级为 h2，页面标题是唯一的 h1。
	{ name: "文章页-正文一级标题", path: "/posts/body-heading-demo/" },
	{ name: "MDX文章页", path: "/posts/mdx-showcase/" },
	{ name: "系列文章页", path: "/posts/markdown-extended/" },
	{ name: "分类索引", path: "/categories/" },
	{ name: "标签索引", path: "/tags/" },
	{ name: "系列索引", path: "/series/" },
	{ name: "系列详情", path: "/series/markdown-syntax-guide/" },
];

const modes = [
	{ name: "light", theme: "light", dark: false },
	{ name: "dark", theme: "dark", dark: true },
];

const GITHUB_MOCK = {
	description: "A static blog template built with Astro.",
	language: "TypeScript",
	stargazers_count: 4860,
	forks_count: 1243,
	owner: {
		avatar_url:
			"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><rect width='24' height='24' rx='12' fill='%236366f1'/></svg>",
	},
	license: { spdx_id: "MIT" },
};

async function openSitePage(
	page: import("@playwright/test").Page,
	path: string,
	theme: string,
	layout?: string,
) {
	await page.addInitScript(
		(entries) => {
			for (const [key, value] of Object.entries(entries))
				localStorage.setItem(key, value);
		},
		{ theme, ...(layout ? { "post-list-mode": layout } : {}) },
	);
	await page.route("https://api.github.com/**", (route) =>
		route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify(GITHUB_MOCK),
		}),
	);
	await page.goto(path, { waitUntil: "domcontentloaded" });
	// 等待配色就绪（默认配色为静态 CSS；非默认配色由 HCT 写入 :root）
	await page.waitForFunction(() => {
		const root = document.documentElement;
		return getComputedStyle(root)
			.getPropertyValue("--mc-primary")
			.trim()
			.startsWith("#");
	});
	// 等待 onload-animation 全部收敛（跳过 display:none 元素），防止动画中间帧
	await page.waitForFunction(
		() => {
			const els = [...document.querySelectorAll(".onload-animation")];
			return els.every((el) => {
				if ((el as HTMLElement).offsetParent === null) return true;
				return getComputedStyle(el).opacity === "1";
			});
		},
		undefined,
		{ timeout: 15_000 },
	);
	// Svelte 客户端挂载（归档页 client:only 需 onMount 构建分组）
	await page.waitForFunction(
		() =>
			[...document.querySelectorAll("astro-island")].every(
				(el) =>
					el.childElementCount > 0 ||
					// ContextMenu 在右键前合法渲染为空，永远不会挂出子节点
					el
						.getAttribute("component-url")
						?.endsWith("ContextMenu.svelte"),
			),
		undefined,
		{ timeout: 15_000 },
	);
}

for (const mode of modes) {
	test.describe(`Site a11y scan lock (${mode.name})`, () => {
		for (const p of pages) {
			test(p.name, async ({ page }) => {
				await openSitePage(page, p.path, mode.theme, p.layout);
				// page-has-heading-one 只断言存在性；这里同时锁定“恰好一个 h1”。
				// 隐藏的 banner 文案与 Astro dev toolbar 各自注入额外的 h1，
				// 但都不在可访问性树里，所以只统计可见 h1。
				await expect(
					page.locator("h1:visible:not(astro-dev-toolbar h1)"),
				).toHaveCount(1);
				const isDark = await page.evaluate(() =>
					document.documentElement.classList.contains("dark"),
				);
				expect(isDark, `${p.name} theme should be ${mode.name}`).toBe(
					mode.dark,
				);
				const results = await new AxeBuilder({ page }).analyze();
				const summary = results.violations.map((v) => ({
					id: v.id,
					impact: v.impact,
					nodes: v.nodes.map((n) => n.target.join(" ")),
				}));
				expect(
					summary,
					`${p.name} has accessibility violations (${mode.name})`,
				).toEqual([]);
			});
		}
	});
}

test("正文一级标题降级：标题是唯一 h1，正文标题降为 h2 且保留锚点", async ({
	page,
}) => {
	await openSitePage(page, "/posts/body-heading-demo/", "light");
	// 页面标题恒为 h1，不因正文一级标题而退回 div —— 标题必须留在标题层级与 TOC。
	const title = page.locator("h1:visible:not(astro-dev-toolbar h1)");
	await expect(title).toHaveCount(1);
	await expect(title).toHaveText("Body Heading Demo");
	// 正文自带的 `#` 标题经 rehypeDemoteH1 降级后成为 h2：可见、层级正确，锚点 id 不变。
	await expect(
		page.locator(
			"h2#this-post-starts-with-a-level-one-heading:visible:not(astro-dev-toolbar h2)",
		),
	).toHaveCount(1);
});
