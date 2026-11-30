> **RECONSTRUCTED（2026-11-30）**：首次 heredoc 写入因 /tmp 配额事故丢失；依据会话内 scout 原文转录重写。来源/核验方法见 `closeout/evidence-closeout.md`「RECONSTRUCTED 标记」；不冒充原始构建日志。
# Astro 官方文档证据（R5）— 采集 2026-11-30

> 采集方式：scout agent 直读官方文档；版本事实与 npm registry 独立核对（本机 `npm view astro dist-tags.latest` = 7.4.13）。
> 等级：VERIFIED_STATIC（官方文档 + registry 双源）。注：本文件曾因磁盘异常丢失，2026-11-30 由会话内原文重写，内容与 scout 采集一致。

**版本事实**：`astro@7.4.13` 为 npm `latest`（registry JSON `_id: astro@7.4.13`，engines `node >=22.23.4`）；@astrojs/sitemap@3.7.6。docs 特性标记：Advanced routing `Added in: astro@7.0.0`；paginate `format` 选项 `Since v7.1.0`。

## 关键结论映射到 R5

1. **静态 taxonomy 路由是原生能力**：`src/pages/tags/[tag].astro` + `getStaticPaths()` 返回 `[{params:{tag},props:{...}}]`；"a dynamic route must export a getStaticPaths() that returns an array of objects with a params property"（routing guide §dynamic-routes / routing-reference #getstaticpaths）。
2. **嵌套分页官方先例**：`[tag]/[page].astro`（示例）+ `paginate(filteredPosts,{params:{tag},pageSize:10})`，URL `/red/1`、`/red/2`（§nested-pagination）。`[tag].astro` 与 `[tag]/[page].astro` 共存由优先级规则推断 → [INFERENCE]（PoC 实测 `[tag].astro` 胜出页 1，无警告）。
3. **canonical 所需字段**：`page.url.current` "useful for canonical URLs"；`url.prev/next/first/last`（4.12.0+）。
4. **i18n 路由**：`i18n:{locales,defaultLocale}` 必填；`routing:{prefixDefaultLocale,redirectToDefaultLocale,fallbackType}` 或 `"manual"`（**无** `prefix-other-locales` 字符串枚举——R5 需求文本中该写法过时）；`prefixDefaultLocale:false` 默认（默认语言无前缀）；localized folders："Create individual `/[locale]/` folders anywhere within `src/pages/`… folder names must match the items in `locales` exactly"；`astro:i18n` helpers（getRelativeLocaleUrl 等，3.5.0+）"reflect your i18n.routing configuration" 并考虑 base/trailingSlash/format/site；`routePattern`（5.14.0+）支持 getStaticPaths 中 locale 化段。
5. **redirects**：`redirects:{"/old":"/new"}`（2.9.0+；对象形式 `{status,destination}`）；静态站无 adapter → `<meta http-equiv="refresh">` 客户端跳转页，**不支持状态码**；SSR/静态 adapter 支持 301/308；"will always take lower precedence than an existing page file of the same name"；动态重定向要求新旧参数形状一致。
6. **canonical**：无 `Astro.canonicalURL`（eslint 规则 no-deprecated-astro-canonicalurl 存在；官方删除说明未读到 [UNCERTAIN]）。官方模式：`const canonicalURL = new URL(Astro.url.pathname, Astro.site)`。
7. **format/trailingSlash**：`build.format: 'file'|'directory'|'preserve'`（默认 directory）；`trailingSlash` 仅影响 dev/SSD 路由匹配，预渲染页尾斜杠由托管平台处理；官方配对 directory+always / file+never。
8. **sitemap**：@astrojs/sitemap 3.7.6 从静态路由（含 getStaticPaths）生成 sitemap-index.xml + sitemap-0.xml（entryLimit 默认 45000）；`filter(absoluteUrl)`、`serialize(item)`（可设 lastmod 等，返回 undefined 移除）；`i18n:{defaultLocale,locales}` 输出 `xhtml:link rel=alternate hreflang`，**与 astro.config i18n 相互独立（需配置两次）[INFERENCE，docs 无自动联动说明]**；要求 `site`。
9. **Unicode params**：params 必须 string 且 "encoded into the URL"；getStaticPaths 返回的 params **不被解码**（需 decodeURI，#decoding-params）；Astro v6 起 route pathname 可能部分解码（`Astro.url.pathname` 可能 ≠ `new URL(Astro.request.url).pathname`；upgrade-to/v6 + api-reference #url）。**链接 href 是否自动百分号编码：官方无声明 [NOT_VERIFIED]**（PoC 实测：sitemap `<loc>` 编码，HTML 内部链接保持 raw）。

## 原文摘录（英文）

- "Astro uses **file-based routing** to generate your build URLs based on the file layout of your project `src/pages/` directory." — https://docs.astro.build/en/guides/routing/#static-routes
- "An Astro page file can specify dynamic route parameters in its filename to generate multiple, matching pages… `src/pages/authors/[author].astro`" — #dynamic-routes
- getStaticPaths "executes in its own isolated scope once, before any page loads" — https://docs.astro.build/en/reference/routing-reference/#getstaticpaths
- "params are encoded into the URL, so only strings are supported as values" — #params；props 不编码 — #data-passing-with-props
- Nested pagination: "you would use nested pagination by creating a `/src/pages/[tag]/[page].astro` page"，URLs `/red/1` `/red/2` `/blue/1` `/green/1` — https://docs.astro.build/en/guides/routing/#nested-pagination
- paginate "assumes a file name of `[page].astro` or `[...page].astro`"；`[...page].astro` 第 1 页 URL 无编号 — routing-reference #paginate
- `page.url.current` "useful for canonical URLs" — routing-reference #pageurlcurrent
- i18n folders 规则与 helpers 错误行为（locale 不存在 throws）— internationalization #create-localized-folders、reference/modules/astro-i18n/
- redirects 静态态："For statically-generated sites with no adapter installed, this will produce a client redirect using a `<meta http-equiv="refresh">` tag and does not support status codes" — configuration-reference #redirects
- redirects 优先级："File-based routes take precedence over redirects" — routing guide
- canonical："Construct a canonical URL using your production domain: `new URL(Astro.url.pathname, Astro.site)`" — api-reference #url
- sitemap i18n："key is used to look for a locale part in a page path. The value is a language attribute … only English alphabet and hyphen allowed" — integrations-guide/sitemap #i18n
- params 不解码："params returned by a getStaticPaths() function are not decoded. Use decodeURI() when you need to decode parameter values." — routing guide #decoding-params
- v6 pathname："Since Astro v6, route pathnames may be partially decoded during route normalization." — upgrade-to/v6

## 文档勘误登记

- `https://docs.astro.build/en/guides/pagination/` 已 404；分页现居 `guides/routing/#pagination` + `reference/routing-reference/#paginate`。
