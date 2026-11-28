import { expect, test } from "@playwright/test";
import { registerPersistentShellSync } from "./feature-page";
import { skillsConfig } from "../../src/config/skillsConfig";
import { resolveSkillsData } from "../../src/utils/feature-data";

// 计数从配置与数据源推导，避免内容增删时硬编码计数失真（F-77）。
const SKILL_COUNT = resolveSkillsData(skillsConfig).length;
const FRONTEND_COUNT = resolveSkillsData(skillsConfig).filter(
	(skill) => skill.category === "frontend",
).length;

test.describe("技能页", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/skills/");
		await expect(page.locator(".skill-card")).toHaveCount(SKILL_COUNT);
	});

	test("渲染配置技能与离散熟练度", async ({ page }) => {
		await expect(page.locator("#swup-container")).toHaveAttribute(
			"data-current-page",
			"skills",
		);
		await expect(page.locator(".page-header__title")).toHaveText("Skills");
		await expect(page.locator(".skills-section__count")).toHaveText(
			`${SKILL_COUNT} skills`,
		);

		const typescript = page.locator(".skill-card", { hasText: "TypeScript" });
		await expect(typescript).toContainText("Expert");
		await expect(typescript.getByRole("meter")).toHaveAttribute(
			"aria-valuenow",
			"4",
		);
		await expect(
			typescript.locator(".skill-card__segment--active"),
		).toHaveCount(4);
	});

	test("分类 chips 可筛选并再次点击恢复全部", async ({ page }) => {
		const frontend = page.getByRole("button", {
			name: "Frontend",
			exact: true,
		});
		await frontend.click();
		await expect(frontend).toHaveAttribute("aria-pressed", "true");
		await expect(page.locator(".skill-card")).toHaveCount(FRONTEND_COUNT);

		await frontend.click();
		await expect(frontend).toHaveAttribute("aria-pressed", "false");
		await expect(page.locator(".skill-card")).toHaveCount(SKILL_COUNT);
	});

	test("侧栏页面过滤与直接加载导航高亮正确", async ({ page }) => {
		await expect(
			page.locator('widget-layout[data-id="categories"]'),
		).toBeVisible();
		await expect(page.locator('widget-layout[data-id="tags"]')).toBeVisible();
		await expect(
			page.locator('[data-nav-key="skills"]').first(),
		).toHaveAttribute("aria-current", "page");
	});
});

test.describe("技能页 Swup 导航", () => {
	test.use({ viewport: { width: 1280, height: 900 } });

	registerPersistentShellSync("从持久顶栏进入后同步页面、导航与侧栏状态", {
		key: "skills",
		fromPath: "/games/",
		toPath: /\/skills\/$/,
		cardSelector: "skill-card",
		cardCount: SKILL_COUNT,
	});
});
