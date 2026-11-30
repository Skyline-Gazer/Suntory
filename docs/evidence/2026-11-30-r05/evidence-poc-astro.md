# Astro PoC 运行时证据（R5）— 2026-11-30

> 环境：`astro@7.4.13`（npm registry `latest` + 本地 `npx astro --version` 双确认）+ `@astrojs/sitemap@3.7.6`，Node v24.22.3，`npm install` 干净安装。夹具随证据归档 `poc/astro-poc/`（无 node_modules；复现：`npm install && npx astro build`）。
> 等级：VERIFIED_RUNTIME。> **Closeout 注（D2/D5/D7）**：本文件为 v1 隔离 PoC；默认语言 tags 路由未过滤 locale 的缺陷已由 `closeout/poc-astro-v2/` 修正，v1 的 query-redirect 负测试由 `closeout/neg-query-redirect/` 独立复现。以 `closeout/evidence-closeout.md` 的 35 条断言结果为准。

## 夹具设计

- 内容：6 篇 posts（zh/en/ja `lang` front matter + tags + category），标签含 ASCII（`ai`/`ml`/`web-dev`）、显式 Unicode slug（`Unicode 漢字`）、跨语言同一 slug（`ai`）。
- 注册表 `src/data/taxonomy-registry.ts`：identity → `{slug, labels: {zh,en,ja}, aliases[]}`；**构建期显式碰撞检测**（同 norm slug 两个 identity → throw）。
- 路由：`tags/[tag]/[...page].astro`（zh 根）+ `en/tags/[tag]/[...page].astro` + `ja/tags/[tag]/[...page].astro`（locale 目录，按 `lang` 过滤成员）；`categories/[category].astro`；`archive/[year]/[month].astro`。
- 配置：`i18n{locales:[zh,en,ja], defaultLocale:'zh', routing:{prefixDefaultLocale:false}}`；`trailingSlash:'always'`；`build.format:'directory'`；sitemap `i18n:{defaultLocale:'zh', locales:{zh:'zh-CN',en:'en',ja:'ja'}}`；`redirects` 两条（静态路径 + query 负测试）。

## 运行时结论（10 条）

1. **独立静态 term 页原生可行**：`dist/tags/ai/index.html`（3 篇成员）+ `/tags/machine-learning/` + `/categories/tech/` + `/archive/2026/01/`…`/06/` 全部构建期生成；无任何查询串路由。20 页构建 1.5s（6 篇夹具）。
2. **嵌套分页官方模式工作**：`/tags/ai/`（页 1）+ `/tags/ai/2/`（`page.url.prev/next`、`rel=prev`、canonical=`…/tags/ai/2/` 自指向）。`page.url.current` 直接给出 canonical 所需值。
3. **路由同形碰撞静默**：`[tag].astro` 与 `[tag]/[...page].astro`（rest 页 1）都声明 `/tags/ai/` 时，Astro 无警告地让 `[tag].astro` 胜出（初版实测；页 1 内容取简单模板、无 canonical/prev-next）。→ 契约应**只用** `[tag]/[...page].astro` 单一路由；Astro 对重复路径生成不做构建期诊断（对照 Hugo `--printPathWarnings` 至少可警告）。
4. **非 ASCII slug**：`params.tag='Unicode 漢字'` → 磁盘目录 `dist/tags/Unicode 漢字/`（原始字符）；**sitemap `<loc>` 输出百分号编码** `https://example.com/tags/Unicode%20%E6%BC%A2%E5%AD%97/`（sitemaps.org 合规）。页面 HTML 内部链接（`/posts/post-03/`）与标题正常。Astro 不对路径做 slug 化——**slug 策略完全由契约层（注册表）决定**。
5. **i18n locale 目录路由**：`/en/tags/ai/`、`/ja/tags/ai/` 独立生成，成员按 locale 过滤（en 页只含 en 文章——locale 隔离）；`prefixDefaultLocale:false` 下 zh 路由无前缀。`routing` 形状为对象 `{prefixDefaultLocale}`（文档修正：无 `prefix-other-locales` 枚举）。
6. **sitemap i18n hreflang**：12 个同 slug 跨 locale tag URL 各自携带 3 条 `xhtml:link rel=alternate hreflang`（en/ja/zh-CN，自引用含内，全量互惠）——共 36 条。**前提是各 locale 路径仅前缀不同**：@astrojs/sitemap 按「URL 中 locale 段」配对 alternates（docs 原文 "key is used to look for a locale part in a page path"）。**若跨语言术语用不同 slug（zh `rengong-zhineng` vs en `ai`），原生 sitemap i18n 无法配对** → 需自定义 serialize/自建 sitemap 层（契约决策点）。分页页 `/tags/ai/2/` 进 sitemap 但不进 hreflang 集群（正确行为）。
7. **静态重定向**：`redirects:{'/tags/web-dev-legacy/':'/tags/web-dev/'}` → `dist/tags/web-dev-legacy/index.html`：`<meta http-equiv="refresh" content="0;url=/tags/web-dev/">` + `<meta name="robots" content="noindex">` + canonical 指向目标。静态站形态与 Hugo alias 一致。
8. **query 重定向不可行（负测试）**：`redirects:{'/archive/?tag=web-dev/':'/tags/web-dev/'}` 的 key **query 被静默剥离**，产物落在 `dist/archive/index.html`（meta-refresh 页）——即 Astro 把 `/archive/?tag=…` 当作路径 `/archive/` 处理。本 PoC 中 `/archive/` 恰无文件路由故未覆盖真实页面；若存在文件路由则按优先级文件胜出、重定向静默丢弃。→ **SSG 原生无法表达 query-string 301**；legacy `/archive/?tag=x` 重定向只能靠 (a) 主机规则（Vercel/CF redirects），(b) JS 客户端跳转，或 (c) 放弃 query URL 的索引（robots+canonical 已是基线行为）。与 Brief「no assumption SSG can issue HTTP 301 for arbitrary query strings」一致并升级为实证。
9. **redirect 别名可由数据驱动**：Astro `redirects` 配置本身是静态对象，不能从内容生成 → term 改名批量 alias 需 (a) `astro:build:done` 钩子写 meta-refresh 文件，或 (b) rest-param catch-all 路由渲染 redirect 桩页（getStaticPaths 返回 alias 列表）。两者均为原生机制，无需新依赖。
10. **碰撞检测是注册表职责**：Astro 原生无 slug 碰撞诊断（两 getStaticPaths 返回同 params 不告警）；本 PoC 注册表 `Map` 去重 + throw 演示构建期失败（contract 要求）。未注册术语 fallback：`slugOf()` 返回 null → 隐式路径（raw 标签 percent-encode），对应 Brief「low-friction implicit authoring path」。

## 复现命令

```
cd poc/astro-poc && npm install && npx astro build
grep -o 'hreflang="[^"]*" href="[^"]*"' dist/sitemap-0.xml | head    # hreflang 集群
cat dist/archive/index.html                                          # query 重定向负测试产物
cat "dist/tags/Unicode 漢字/index.html"                              # 非 ASCII slug
```
