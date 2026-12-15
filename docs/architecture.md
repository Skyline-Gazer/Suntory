# 架构

Suntory 的代码事实来源是本仓库当前树。本文描述其真实架构，不涉及计划中的裁剪。

## 技术栈

- **Astro 7**（静态输出 `dist/`）+ **Svelte 5** 交互岛屿 + **Tailwind CSS 4** + **Stylus**（`src/styles/variables.styl` 提供 CSS 变量）+ **TypeScript 6**
- 包管理：pnpm 12.23.0（`packageManager` 锁定；L5-WP-11B 按 #18 移除 `preinstall: only-allow` 强制钩子）；Node.js 24.x（最低 24.0.0）
- 页面过渡：纯 CSS `@view-transition`（0 B 路由 JS，Pure MPA）；客户端搜索：Pagefind

## 渲染模型

- `.astro` 组件负责静态内容与布局；`.svelte` 组件负责交互 UI（搜索、设置面板、分页、归档等），按需挂载 `client:load` / `client:visible` / `client:only`。
- 布局两级：`src/layouts/Layout.astro` 是 HTML 外壳（head、主题初始化、分析脚本、skip-to-main 链接）；`MainGridLayout.astro` 提供页面网格、侧边栏、导航栏、壁纸、页脚。
- 组件目录按域组织：`src/components/{analytics,comment,common,controls,features,layout,misc,pages,widget}/`。

## 页面过渡（Pure MPA + CSS `@view-transition`）

Swup 已在 L5-WP-11B 中移除（ICR-OD-10=D）。页面过渡由 `src/styles/transition.css` 中的 CSS `@view-transition` 规则驱动：每次导航都是整页加载，支持跨文档 view transitions 的浏览器播放 160 ms 过渡，不支持的浏览器直接整页加载。路由 JS 为 0 字节，由 `scripts/router-budget.test.mjs` 强制执行（不允许任何路由库依赖/导入，过渡 CSS 块 gzip ≤ 1.0 KB）。要点：

- 每次导航都是完整文档加载：组件脚本随页面重新执行，不存在需要挂接生命周期的持久外壳；`prefers-reduced-motion: reduce` 用户完全禁用过渡。
- RH-28 无障碍地标：`Layout.astro` 的 skip-to-main 链接（第一个 Tab 停靠点，`scroll-margin-top` 保证目标落在固定导航栏下方）、`<nav aria-label>`（桌面 + 移动菜单）、`<footer>` 语义地标。

## 内容集合

`src/content.config.ts` 定义四类集合：

| 集合 | 内容 | 位置 |
| --- | --- | --- |
| `posts` | 博客文章（`.md`/`.mdx`） | `src/content/posts/` |
| `spec` | 特殊页（关于、留言板等） | `src/content/spec/` |
| `projects` | 项目展示卡片 | `src/content/projects/` |

frontmatter 细节见 [`content-guide.md`](content-guide.md)。

## i18n

- 翻译键定义在 `src/i18n/i18nKey.ts`，语言文件在 `src/i18n/languages/`，查找逻辑在 `src/i18n/translation.ts`。
- 七种语言：`zh_CN, zh_TW, en, es, ja, ko, ru`。站点默认语言由 `siteConfig` 决定；键缺失时的回退顺序为 `zh_CN → en`。
- 所有用户可见文案必须走 i18n，不允许硬编码；新增键时保持七个语言文件齐全。

## 配置体系

`src/config/` 下 23 个配置模块（22 个 `*Config.ts` + `backgroundWallpaper.ts`），每个配置文件在 `src/types/` 有同名镜像类型文件，通过 `src/config/index.ts` 桶导出，消费方一律 `import { … } from '@/config'`。环境变量覆盖：如 `displaySettingsConfig.ts` 读取 `PUBLIC_DISPLAY_SETTINGS`。详见 [`configuration.md`](configuration.md)。

## 生成常量（勿手改）

| 文件 | 生成方式 | 说明 |
| --- | --- | --- |
| `src/constants/lqips.json` | `pnpm lqips`（`scripts/generate-lqips.ts`） | 图片低质量占位（LQIP）渐变数据 |
| `src/constants/github-card-data.json` | `pnpm github-cards`（`scripts/generate-github-card-data.ts`） | GitHub 卡片 API 数据缓存 |
| `src/constants/icons-data.json` | 无生成脚本（本基线没有） | astro-icon 图标数据，被 `Icon.svelte` 消费，Biome 忽略 |

三者均已提交入库，视为源码的一部分；手改会在下次生成时被覆盖或丢失。`generate-vndb-covers.ts` 产出的 `public/vndb-covers/` 是 gitignored 的构建产物，不入库。

## Markdown 管线

`astro.config.mjs` 内联注册 Markdown 插件管线：**15 个本地自定义插件（`src/plugins/`）** + npm 插件（Mermaid、PlantUML、KaTeX、GitHub 卡片、阅读时长、wiki 链接等）。管线顺序与作者语法见 [`markdown-pipeline.md`](markdown-pipeline.md)。

## 路径别名

`tsconfig.json` 定义：`@components/*`、`@assets/*`、`@constants/*`、`@utils/*`、`@i18n/*`、`@layouts/*` → `./src/<dir>/*`；`@/*` → `./src/*`。跨目录引用一律用别名，不用相对路径长串。
