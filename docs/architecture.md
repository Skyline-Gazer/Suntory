# 架构

Suntory 的代码事实来源是本仓库当前树。本文描述其真实架构，不涉及计划中的裁剪。

## 技术栈

- **Astro 7**（静态输出 `dist/`）+ **Svelte 5** 交互岛屿 + **Tailwind CSS 4** + **Stylus**（`src/styles/variables.styl` 提供 CSS 变量）+ **TypeScript 6**
- 包管理：pnpm 12.23.0（`packageManager` 锁定，`preinstall: only-allow pnpm`）；Node.js ≥ 22.23.4
- 页面过渡：Swup；客户端搜索：Pagefind

## 渲染模型

- `.astro` 组件负责静态内容与布局；`.svelte` 组件负责交互 UI（搜索、设置面板、分页、归档等），按需挂载 `client:load` / `client:visible` / `client:only`。
- 布局两级：`src/layouts/Layout.astro` 是 HTML 外壳（head、主题初始化、分析脚本、Swup 钩子、加密文章解密监听）；`MainGridLayout.astro` 提供页面网格、侧边栏、导航栏、壁纸、页脚。
- 组件目录按域组织：`src/components/{analytics,comment,common,controls,features,layout,misc,pages,widget}/`。

## Swup 页面过渡

`Layout.astro` 初始化 Swup，多个容器作为替换目标（如 `#swup-container`）。要点：

- Swup 配置中 `smoothScrolling: false`、`cache: true`、`accessibility: true`。
- 持久外壳（导航栏、设置面板等）不会随页面重渲染——依赖路由变化的逻辑必须挂在 Swup 生命周期事件上（`content:replace`、`page:view`），或使用事件委托；改这类代码时要同时验证「直接加载」与「客户端导航」两条路径。

## 内容集合

`src/content.config.ts` 定义四类集合：

| 集合 | 内容 | 位置 |
| --- | --- | --- |
| `posts` | 博客文章（`.md`/`.mdx`） | `src/content/posts/` |
| `spec` | 特殊页（关于、留言板等） | `src/content/spec/` |
| `dynamic` | 动态/说说（`.md`） | `src/content/dynamic/` |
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
