# Markdown 管线

管线内联注册在 `astro.config.mjs` 的 `markdown.remarkPlugins` / `rehypePlugins`：**15 个本地自定义插件（`src/plugins/`）** + npm 插件（KaTeX、代码分组、callouts 等）。本文记录实际顺序与作者可用的自定义语法。

## 插件顺序（实测，按注册序）

**remark（MDAST 阶段）**：

1. `remarkPackageManagers`（npm `rehype-code-group/package-managers`）
2. `remarkCodeGroup`（npm `rehype-code-group/remark`）
3. `remarkAdmonitionToBlockquoteCallout`（Python Markdown 风格 admonition → callout；`siteConfig.post.rehypeCallouts.enablePythonMarkdownAdmonitions !== false` 时启用，默认开）
4. `remarkMath` — 数学公式
5. `remarkReadingTime`（本地）— 阅读时长注入
6. `remarkWikiLink`（本地）— `[[wiki]]` 链接
7. `remarkImageGrid`（本地）— 图片网格
8. `remarkExcerpt`（本地）— 摘要提取
9. `remarkDirective` — `:::` 容器指令解析
10. `remarkSectionize` — 按标题分节包裹 `<section>`
11. `parseDirectiveNode`（本地 `remark-directive-rehype.js`）
12. `remarkMermaid`（本地）— Mermaid 代码块识别
13. `remarkPlantuml`（本地）— PlantUML 代码块识别

**rehype（HAST 阶段）**：

1. `rehypeKatex`（含 `mhchem` 化学扩展副作用导入）— 数学渲染
2. `rehypeCallouts`（`theme` 来自 `siteConfig.post.rehypeCallouts.theme`）
3. `rehypeSlug` — 标题 id
4. `rehypeCodeGroup`（`assets: "none"`，`labelResolver: fullEmojiResolver`）
5. `rehypeMermaid`（本地） / 6. `rehypePlantuml`（本地）— 图表渲染
7. `rehypeDiagramPanZoom`（本地）— 图表平移缩放
8. `rehypeFigure`（本地）— 图片 figure 包装
9. `rehypeImageReferrerPolicy`（本地，`noReferrerDomains` 指定域名）— 图片 referrer
10. `rehypeExternalLinks`（本地）— 外链处理
11. `rehypeEmailProtection`（本地，`base64` 或 `rot13` 模式）— 邮箱保护
12. `rehypeComponents`（`github` → 本地 `GithubCardComponent`）— GitHub 仓库卡片
13. `rehypeAutolinkHeadings` — 标题锚点（`append` 行为，追加 `.anchor`）

Expressive Code 独立挂载，配置来自 `expressiveCodeConfig`（见下文）。

## 作者语法速查

| 语法 | 作用 | 详情 |
| --- | --- | --- |
| `:::note` / `:::tip` / `:::warning` 等 | callout 提示块 | `:::` 围栏，配 `title` 自定义标题 |
| `:::code-group` | 代码块分组 | [`code-groups.md`](code-groups.md) |
| `[[页面名]]` | wiki 风格内链 | remark-wiki-link |
| `$...$` / `$$...$$` | 行内 / 块级数学公式 | KaTeX + mhchem |
| ```` ```mermaid ```` | Mermaid 图 | mermaidConfig 控制主题 |
| ```` ```plantuml ```` | PlantUML 源码 | 默认交给 Expressive Code，不发送渲染请求 |
| 图片网格语法 | 多图并排网格 | remark-image-grid |
| GitHub 仓库卡片指令 | 仓库卡片渲染 | rehype-components + `GithubCardComponent` |
| 裸邮箱地址 | base64/rot13 混淆防爬 | rehype-email-protection |

> 语法细节以 `src/plugins/` 各插件实现为准；完整作者示例见 `src/content/posts/guide`（上游自带语法指南文章）。

## Expressive Code

配置入口 `src/config/expressiveCodeConfig.ts`（类型 `ExpressiveCodeConfig`）：

- 主题：dark + light 双主题，随 `[data-theme=]` 切换；
- 集成插件：`@expressive-code/plugin-collapsible-sections`、`@expressive-code/plugin-line-numbers`（内置），`ec-lang-logo`、`expressive-code-collapsible`、`expressive-code-language-badge`（可选开关）。

## 写作注意

- 自定义容器（`:::`）前后留空行，否则部分 remark 插件解析失败；
- MDX 支持：`posts` 与 `projects` 集合可 `.mdx`（可内嵌组件），`dynamic` 仅 `.md`；
- 新增自定义语法属于管线变更：同步更新本文 + [`README.md`](README.md) 维护规则。

PlantUML 默认关闭。外部服务地址会触发 `PLANTUML_EXTERNAL_SERVICE_FORBIDDEN`，诊断不包含配置的地址。开启 PlantUML 会触发 `PLANTUML_LOCAL_RENDERER_UNAVAILABLE`，当前版本没有本地渲染器。
