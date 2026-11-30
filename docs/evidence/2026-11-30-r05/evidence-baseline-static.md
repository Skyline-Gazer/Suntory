# 基线静态证据（R5）— Suntory 9df2a1a / Firefly 5de25c40 / main 923da07e

> 采集 2026-11-30。等级：VERIFIED_STATIC（SHA:path:symbol）。产品固定点 = Matrix v2 基线 `Skyline-Gazer/Suntory@9df2a1a`；上游 `CuteLeaf/Firefly@5de25c40cf3778451107dd2508e869536dac27ad`；当前 main `923da07e`。

## 1. URL 生成器（两侧一致）

- `9df2a1a:src/utils/url-utils.ts:42-55`
  - `getTagUrl(tag)` → `url("/archive/?tag=${encodeURIComponent(tag.trim())}")`；空标签 → `/archive/`
  - `getCategoryUrl(category)` → `url("/archive/?category=${encodeURIComponent(...)}")`；空/「未分类」（i18n 匹配）→ `/archive/?uncategorized=true`
- Firefly `5de25c40:src/utils/url-utils.ts:42-55` 逐字节同一实现（`git show` 比对）。
- main `923da07e:src/utils/url-utils.ts:87-92` 仍为相同 query 方案（R5 问题域在 main 未消失）。
- 搜索：`getSearchUrl(query)` → `/search/?q=...`（同模式）。
- 消费方：`ButtonTag.astro`（侧栏/文章标签）、`widget/Tags.astro:29`（`getTagUrl(t.name)`）、`layout/CategoryBar.astro`（`/archive/` 高亮）、`pages/categories/index.astro:28`（`category.url`）、main 新增 `pages/tags.astro`（chip → `getTagUrl`）。

## 2. Archive 页与客户端过滤

- `9df2a1a:src/pages/archive.astro`：`<MainGridLayout title={i18n(archive)}><ArchivePanel /></MainGridLayout>`；单一路由 `/archive/`。
- `9df2a1a:src/components/controls/ArchivePanel.astro`：
  - SSR：`getSortedPostsList()` 全量按年分组直出（注释原文「筛选（?tag=/?category=/?uncategorized）与年份折叠由客户端脚本处理——数据本身在构建期已全部就绪」）。
  - 客户端 `is:inline` 脚本：`URLSearchParams` 读 `tag`/`category`/`uncategorized`（多值 `getAll`），按 `row.dataset.tags`/`dataset.category` 隐藏行、重算年份计数、填充筛选头（`#archive-filter-header`）、`linkEl.href` 指向 `/tags/` 或 `/categories/`。
  - **无 `<noscript>` 回退**：禁 JS 时 query URL 显示全部文章，筛选头不渲染。
  - 行数据 `data-tags='["…"]'` JSON 序列化原文标签。
- 无任何 term 路由文件：`git ls-tree 9df2a1a -- src/pages/` 无 `tags/[...]`、无 `categories/[...]`；Firefly 上游亦仅有 `tags/index.astro`、`categories/index.astro`（标签总览页 → `getTagUrl(t.name)`，仍是 query URL）。
- **术语总览页存在**（`git ls-tree` 修正）：`9df2a1a:src/pages/tags/index.astro`（标签云 + Top10 排行，chip → `getTagUrl(t.name)` query URL）与 `src/pages/categories/index.astro`（分类列表 → query URL）。**缺失的是 term 级独立路由**（无 `tags/[tag].astro`、无 `categories/[category].astro`）。Firefly 上游同为 `tags/index.astro` + `categories/index.astro`。
- 运行时确认（VERIFIED_RUNTIME，本机 `pnpm build` @ 9df2a1a，92s）：`dist/tags/index.html`（297KB）与 `dist/categories/index.html`（307KB）存在；`dist/tags/<term>/` 不存在；HTML 内 CJK 标签链接为 `/archive/?tag=%E4%B8%BB%E9%A2%98` 百分号编码形态；`/archive/` canonical = `https://…/archive/`（query 已剥离）；`sitemap-0.xml` 32 个 `<url>`，无 term 页、无 query URL；`robots.txt` 与静态观察一致。

## 3. Metadata / canonical / OG

- `9df2a1a:src/layouts/Layout.astro:205` `<link rel="canonical" href={canonicalUrl} />`；`:208` `og:url` 同值。
- `9df2a1a:src/utils/url-utils.ts:75-84` `getCanonicalUrl()`：仅对 `/archive/` 与 `/search/` **剥离查询串**自 canonical 到 path-only；其余原样。→ 所有 `?tag=`/`?category=`/`?q=` 变体 canonical 指向 `/archive/`（与 Google canonicalize-to-unfiltered 建议一致）。
- **无 hreflang**（`git grep hreflang 9df2a1a -- src/` 零命中）；`og:locale` 存在（`getOgLocale(lang)`）。
- Feed autodiscovery `Layout.astro:499-507`：`href={`${Astro.site}rss.xml`}`、`atom.xml` —— **base path 缺陷候选**：`base≠"/"` 时缺 base 前缀（R8 域，登记为跨 R 事实）。
- 无 rel=prev/next（分页路由本身缺失，见 §5）。

## 4. Sitemap / robots

- `9df2a1a:astro.config.mjs:307-355` `sitemap({filter})`：按 `siteConfig.pages.*` 开关过滤 dynamic/gallery/friends/guestbook/booknav/bilibili/bangumi/vndb/mal/comments/sponsor；**未配置 i18n 选项**；`site: siteConfig.site_url`、`base:"/"`、`trailingSlash:"always"`（:262-266）。
- `9df2a1a:astro.config.mjs:68-135` `hideEncryptedFromSitemap()` 自定义集成：astro:build:done 后扫描 HTML `data-encrypted`/`data-slug`，从 `sitemap-*.xml` 正则删除受保护路径。
- `9df2a1a:src/pages/robots.txt.ts`：
  ```
  User-agent: *
  Disallow: /_astro/
  Disallow: /archive/?tag=
  Disallow: /archive/?category=
  Disallow: /archive/?uncategorized=
  Sitemap: ${new URL("sitemap-index.xml", import.meta.env.SITE).href}
  ```
  - robots `Disallow` 为**抓取指令非索引指令**；Google robots 规范按 path+query 前缀匹配（待 spec 复核标注）。与 canonical 剥离叠加：query 变体不被抓取、且若被抓取会 canonical 到 `/archive/` —— 双保险设计。
  - main robots/canonical delta 详见 §5。

## 5. 【已撤回】旁支历史差异（原误判为 main 回归；D1 更正）

- **【撤回】** 以下比较对象 `923da07e` 经 D1 核验为旁支历史 markd3ng（Shirone 血统）提交，与 canonical main `9df2a1a` 互不为祖先；差异仅作历史参考，不构成当前产品回归或 errata 依据。原记录（保留供审计追溯）：（`git diff 9df2a1a main -- src/pages/robots.txt.ts`、`src/layouts/Layout.astro` 实测）：
  1. `robots.txt.ts` 删除了全部三条 query Disallow（`/archive/?tag=` 等）→ query 筛选 URL 变为**可抓取**。
  2. `url-utils.ts` 的 `getCanonicalUrl()`（query 剥离）被整体移除（`git log -S getCanonicalUrl`）。
  3. `Layout.astro:60-62` canonical 构造改为 `new URL(Astro.url.pathname + Astro.url.search, Astro.site)`（**含查询串**），且仅用于 og:url/twitter:url（:129/:140）；**全 src/ 已无 `<link rel="canonical">` 元素**（`grep -rn 'rel="canonical"' src/` 零命中；历史引入于 ce99f650/d81f88f9，后被移除）。
  - 组合效果（main）：`/archive/?tag=X` 可抓取、自 canonical（无合并信号）、og:url 带查询串。对照 Google faceted-nav 文档（canonical 指向未过滤 URL 或 robots/noindex），main 两者的防重复机制都不在了。**该结论已撤回；9df2a1a 重验见 `closeout/evidence-closeout.md` D1。**
- `src/pages/posts/[...slug].astro:202` 与 `[...permalink].astro:195` 的 `canonicalPostUrl` 是统计组件的路径规范化（双路由归一），非 `<link rel=canonical>`。

## 6. 现有分页路由

- `9df2a1a:src/pages/[...page].astro`：首页分页（`paginate`，rest 参数）；`astro.config` 无 archive 年/月路由；`src/pages/archive.astro` 单页无分页 —— **archive 无分页路由，全量单页**（大型站点单页 HTML 线性增长；R6 依赖事实）。
- Firefly 上游同为 `[...page].astro` 首页分页 + 单页 archive。

## 7. main（923da07e）相对基线的 taxonomy 相关变化

- 新增 `src/pages/tags.astro`（标签总览，chip → query URL）、`src/pages/categories.astro`、`llms-full.txt.ts` 等；`series/[slug]/index.astro` 出现（series 有静态详情路由，**证明本仓库已有 getStaticPaths 静态术语页先例**：`series/[slug]`）。
- `robots.txt.ts` -5 行 delta（见 §4）。
- `a5f68008 fix(taxonomy): normalize tags for counting, filtering and grouping`（origin/upstream-fix/taxonomy-i18n 分支头）— 标签规范化修复候选，未进本基线。

## 8. i18n 基线事实（R5 跨界）

- 主题 UI i18n（`src/i18n/`）≠ 内容 i18n：基线无内容多语言路由（无 `[locale]/` 页面目录、无 astro.config i18n 配置块——`astro.config.mjs` 262-266 行仅 site/base/trailingSlash）。R2 详细研究；R5 只需 URL 拓扑接口兼容。
- `getTagUrl` 对 CJK 标签输出 `%E6%96%87...` 形态 query URL（`encodeURIComponent`）→ 搜索引擎收到的是编码形态；显示名与 URL 无解耦（标签即 URL 参数即显示名）。
