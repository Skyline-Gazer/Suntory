# R1 Content Contract — SPEC Fragment（提案，未批准，2026-11-30）

- 隶属：#15 统一 Content Contract SPEC 的 R1 章节碎片；与 R2/R3/R5/R6/R7/R8/R9/R11 章节的接缝见 `docs/evidence/2026-11-30-r01-content-architecture/cross-research-register.md`。
- 规范级别：**PROPOSED**。字段名、目录名、路径为候选（Issue #15 冻结约束：候选 ≠ 已批准）；决策点 D1–D8 见研究报告 §11。
- 证据：`docs/evidence/2026-11-30-r01-content-architecture/`（PoC + 日志）。基线锚点：Product `9df2a1a`、Firefly `5de25c40`、Astro 7.4.13、Matrix v2 `ed769139`。

## CC-1 仓库与目录所有权

| 路径 | 所有者 | 规则 |
|---|---|---|
| `content/posts/**` | Site | 集合 posts；flat md 与 leaf bundle 并存 |
| `content/pages/**` | Site | 独立内容页（spec 语义） |
| `content/data/**` | Site | 结构化数据；`file()` loader |
| `public/**` | Site | Astro 原生语义 |
| `src/pages/**`、`src/components/**`、`src/styles/**` | Site | 扩展位；**不**作主题覆盖通道 |
| `src/content.config.ts`、`astro.config.mjs`、`package.json` | Site | 接线面：主题只以导出工厂被调用 |
| node_modules/suntory-theme/** | Theme | 升级即版本变更 |
| `dist/`、`.astro/`、`node_modules/.astro/` | Generated | 不入版本控制；主题不写 Site 目录 |

不变量 **INV-1**：任何主题生命周期（install/upgrade/rollback/dev/build）不得创建、修改、删除 `content/`、`public/`、`src/` 下 Site 文件（PoC 升级/回滚 SHA256 实测佐证）。
不变量 **INV-2**：无必需空目录；目录缺失=该能力缺席，不报错。
不变量 **INV-3**：同一内容树在 dev 与 build、单/多 locale、任意 `base` 下经同一契约渲染；差异仅 PROD 门控（CC-4）。

## CC-2 集合与 schema（posts 为锚，dynamic/projects/spec 同构推广）

接线（Site 侧，唯一允许形态）：

```ts
// src/content.config.ts
import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { postsCollection } from "suntory-theme/collections";

export const collections = {
  posts: defineCollection(
    postsCollection({ contentDir: "./content/posts", locales, defaultLocale }),
  ),
  links: defineCollection(file("content/data/links.json")),
};
```

主题侧工厂合同（PoC 实测约束）：
- loader 仅 `glob({ pattern:"**/*.{md,mdx}", base: contentDir, generateId })`；`generateId`：`data.slug` 优先 → 路径段 slug 化（kebab，`index` 剥离）→ 非默认 locale 根保留 `<locale>/` 前缀。
- schema 必须是 **context 函数**：`schema: ({ image }) => z.object({...})`；主题包代码**禁止 import `astro:content` 虚拟模块**（只许 `astro/zod`、`astro/loaders`）。
- 字段（候选集）：

```yaml
title: string            # 必填
published: datetime      # 必填；兼定时门（< now 才出现在任何出口）
updated: datetime?
expiresAt: datetime?     # 过期即全出口隐藏（构建时刻求值）
draft: bool = false      # dev 可见 / prod 全隐
unlisted: bool = false   # 有 URL，无发现（list/feed/sitemap/llms 全隐）
noindex: bool = false    # HTML meta robots 变更；sitemap 隐；feed/llms 极性 = D7
password: string = ""    # 客户端加密（保留 9df2a1a 机制）；派生面降级见 CC-5
lang: string?            # 显式覆盖 locale 根推导
slug: string?            # URL 别名；变更语义 = 路径变更（D6）
translationKey: string?  # 跨 locale 身份（默认=id 去 locale 根；R2 最终定名）
tags: string[] = []
image: image()?          # frontmatter 封面走 astro:assets 校验+优化（缺失=fatal）
description: string = ""
```

- 未知键：baseline 静默剥离；契约要求 validate 命令报告未知键（R3/R4 接口）。
- dynamic/projects/spec 保留为同构集合（Trim 属 #3 裁决，本契约不预删）。

## CC-3 身份、URL、资源解析

- **ID** = entry.id（集合内路径派生，含 locale 前缀）。**单源**：URL `/posts/<id>/`、feed `<guid>`、llms 链接、incremental cacheKey 全由它派生（PoC 实测链）。
- **冲突**：重复 id（同 slug 双路径/双 locale 同 slug）**必须 fatal**（D5，PoC 实测 Astro 仅 WARN 且非确定胜出）。
- **URL 前缀/分页/i18n 拓扑**：R5/R2/R8 管辖；本契约只锁定「id 不含扩展名、index 已剥离、locale 根显式保留」。
- **资源解析优先级**：`http(s)//` 外链原样 → `/`-rooted 走 `public/` 与部署 base → 相对路径按 entry `filePath` 解析进 `astro:assets`（正文图片与 `image()` 字段均实测）；主题资产仅包内 exports；**附件**解析规则待 D4（候选：build:done copy → `/posts/<id>/<file>`）。
- **缺失资源**：图片=构建期 fatal（`[ImageNotFound]`）；非图片链接=构建期告警清单（copy 方案落地后转 fatal，D4 联动）。

## CC-4 生命周期与出口资格（normative 摘要）

`renderable = ¬draft ∧ ¬(published>now) ∧ ¬(expiresAt≤now)`（prod）
`listed = renderable ∧ ¬unlisted`
`indexed = listed ∧ ¬noindex`
- HTML=renderable；RSS/Atom 与 LLM index（llms.txt/llms-full.txt）=listed（noindex 极性=D7）；Sitemap=indexed；Search 索引=HTML 可达 ∧ robots 允许。
- dev 全可见（草稿预览语义）。
- **保密性声明**：noindex/unlisted/robots 均非保密手段；`password` 为静态防君子机制（继承 safety.md），真敏感内容不入仓。

## CC-5 加密内容派生面（继承产品政策）

HTML 标题/日期可见、正文客户端解密；RSS/Atom 仅标题+日期（摘要空）；llms 摘要空或排除；OG/JSON-LD/meta description 用「受保护」提示语；sitemap 移除文章 URL（现产品值）；相册受保护页同理。**禁止**：派生面出现明文正文、口令、提示语之外的元数据。

## CC-6 输出面（HTML / Feed / Sitemap / Search / LLM）

所有出口必须消费 CC-4 同一过滤器与 CC-3 同一 URL 构造；禁止各出口自建可见性逻辑或路径拼接（PoC 四出口共享 `eligible()` 为参考实现）。llms 细节归 R7、feed 细节归 R8、Pagefind 归 R2/R6；本契约锁定接缝名称与极性。

## CC-7 扩展点（封闭列表）

1. Site 路由：`src/pages/**` 新增。
2. Site 集合：`src/content.config.ts` 追加（`glob`/`file`/自定义 loader）。
3. Site 数据：`content/data/**`。
4. Site CSS：主题 integration `styles` 选项（vite alias，实测；rolldown alias 值必须 string）。
5. Site i18n 字典 / 配置覆盖：R2/R3 契约。
6. （不做）模板 overlay、组件 monkey-patch、VFS、插件总线。

## CC-8 升级 / 回滚 / 迁移

- 主题状态=包版本；升级只动 node_modules（INV-1，PoC 0.1→0.2 与回滚实测）。
- schema 演进：加可选字段=minor；改名/删字段=major+validate 诊断+migration 指引（R3/R4/R9 接口）；主题不得静默改写 Site 文件。
- Firefly→本契约迁移：`src/content/posts` → `content/posts` 为路径平移；wiki-link 等扩展语法延续；Hugo 迁移=leaf bundle 直搬 + `_index.md`/ref-shortcode 写迁移指南（不做兼容层）。

## CC-9 部署契约

静态产物 `dist/` 自含可整树上传；无平台绑定；`base` 与绝对 URL 由 Astro `site`/`BASE_URL` 原生承担；scheduled/expired 的准点性依赖外部触发构建（cron/平台），本契约不承诺（D3）。无强制 CDN/网络依赖（PoC 全程仅 npm registry 访问）。

## CC-10 与禁止清单的对照

overlay engine ✗ / 自定义 VFS ✗ / Hugo compat layer ✗ / 自定义 content engine ✗ / plugin framework ✗ / ORM ✗ / 自定义 routing engine ✗ / 强制空目录 ✗ —— 本碎片全部机制均为 Astro 原生 API + 主题工厂胶水；唯一新增自研=重复 id fatal 检测、locale 根 generateId、共享资格过滤器、（候选）附件 copy 步骤，均有实测缺陷或需求依据。
