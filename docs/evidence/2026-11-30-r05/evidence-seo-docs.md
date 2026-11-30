> **RECONSTRUCTED（2026-11-30）**：首次 heredoc 写入因 /tmp 配额事故丢失；依据会话内 scout 原文转录重写。来源/核验方法见 `closeout/evidence-closeout.md`「RECONSTRUCTED 标记」；不冒充原始构建日志。
# 权威 SEO 文档证据（R5）— 采集 2026-11-30（Google/Bing/OGP 官方一手文档）

> 等级：VERIFIED_STATIC。所有引用为原文摘录，URL 为当前有效地址（旧 URL 404 亦如实记录）。注：本文件曾因磁盘异常丢失，2026-11-30 由会话内原文重写，内容与 scout 采集一致。

## 核心裁定 1：query URL 可索引性

**结论：query URL 可被索引，且 Google 文档明确设想了对 faceted/query URL 建索引的场景——"query URL 无法被 SEO 索引"是错误断言；但 query URL 也不是默认独立页面。**

- Faceted navigation（现址 https://developers.google.com/crawling/docs/faceted-navigation ；旧址 /search/docs/specialty/faceted-navigation 404）：
  - "its most common implementation, which is based on URL parameters, can generate infinite URL spaces"（危害=Overcrawling/Slower discovery crawls）。
  - "If you need the faceted navigation URLs potentially indexed, ensure that the URLs follow our best practices…" —— 官方承认可以索引。
  - "Return an HTTP `404` status code when a filter combination doesn't return results."
  - rel=canonical 示例：`…?products=fish&color=…&size=…` → `…?products=fish`；"Using rel="canonical" … may, over time, decrease the crawl volume of non-canonical versions"。
- Pagination 文档（https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading）："include a `?page=n` query parameter, as URLs in a paginated sequence are treated as separate pages by Google."
- URL structure（https://developers.google.com/search/docs/crawling-indexing/url-structure）："Overly complex URLs, especially those containing multiple parameters, can cause problems for crawlers by creating unnecessarily high numbers of URLs that point to identical or similar content."
- E-commerce URL 设计（developers.google.com/search/docs/specialty/ecommerce/designing-a-url-structure-for-ecommerce-sites）：path segment（`/t-shirt/green`）与 query param（`/t-shirt?color=green`）皆为变体表达；"if optional query params identify variants, use the URL with the query parameter omitted as the canonical URL."

## 核心裁定 2：百分号编码 CJK

**结论：无任何官方"惩罚"。百分号编码是 Google 要求/推荐的合规形态。**
- URL structure："Google Search supports URLs as defined by IETF STD 66. Characters defined by the standard as reserved must be percent encoded."；"characters in the non-ASCII range should be percent encoded"（范围限定于链接 href）；正面示例 `https://example.com/ペパーミント`（可读 IRI）+ 推荐编码 `/%E6%9D%82%E8%B4%A7/%E8%96%84%E8%8D%B7` vs 不推荐裸非 ASCII。
- "Use words in your audience's language in the URL"（官方鼓励本地语言词入 URL）。
- Sitemaps 协议（https://www.sitemaps.org/protocol.html §Entity escaping）："all URLs … must be URL-escaped"；文件必须 UTF-8；`<loc>` < 2048 字符；单主机。
- 大小写敏感："Google Search's URL handling is case sensitive"，`/APPLE` 与 `/apple` 为不同 URL。
- 连字符 vs 下划线（官方明确）："we recommend using hyphens (`-`) instead of underscores (`_`) to separate words in your URLs"。
- **官方未声明**：raw vs encoded 是否同一 URL；编码与否是否影响排名。任何"CJK URL 被惩罚"的说法均无文档支持。

## rel=canonical 规则（https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls）

- 强度序："Redirects … A strong signal"；"`rel="canonical"` link annotations … A strong signal"；"Sitemap inclusion … A weak signal"。canonical 是 hint not rule（…/canonicalization 页："indicating a canonical preference is a hint, not a rule."）。
- "Use absolute paths rather than relative paths"；"**Do** include a rel="canonical" link on the canonical page itself (self-referential canonical)"；"**Don't** specify different URLs as canonical for the same page using different canonicalization techniques"；fragment 不可作 canonical。
- canonical 指向 query 变体：文档自带示例（gclid 参数合并）——合法。
- 与 hreflang："If you're using hreflang elements, make sure to specify a canonical page in the same language"；Google "prefers URLs that are part of hreflang clusters"。
- **"同域"与"目标必须可索引"不是当前 Google 文档的硬性要求**（仅 robots/noindex 警告）。canonical link 的 hreflang/lang/media/type 属性不参与 canonicalization。

## hreflang 规则（https://developers.google.com/search/docs/specialty/international/localized-versions）

- "Each language version must list itself **as well as** all other language versions."（集合每页相同）
- "Alternate URLs must be fully-qualified, including the transport method"；"Alternate URLs do not need to be in the same domain."
- 互惠："If two pages don't both point to each other, the tags will be ignored."（Missing return links 为 Common Mistakes）
- x-default："The reserved `x-default` value is used when no other language/region matches the user's browser setting."
- query-string hreflang：**官方未禁止也未背书**；真实约束是循环的——若所有 query 变体 canonical 到同一 URL，它们就不是独立 alternate，hreflang 与 canonical 信号冲突。
- URL-exact matching：要求 fully-qualified 全 URL + 每页同一集合；无 wildcard/模式匹配描述。

## 分页规则（pagination-and-incremental-page-loading）

- rel=prev/next 已废弃："Google no longer uses these tags, although these links may still be used by other search engines."；2011 博客横幅："rel=prev/next is not an indexing signal anymore."；2019 博客 URL（…/blog/2019/03/rel-prev-next）404。
- "**Give each page a unique URL**"；"**Don't use the first page of a paginated sequence as the canonical page. Instead, give each page its own canonical URL.**"（逐页自 canonical）
- 分页序列各页可用相同 title/description（纠正"必须唯一标题"的误解）。
- 每页含下一页的 `<a href>`；Google 忽略 fragment；避免索引 filter/sort 变体（noindex 或 robots）。

## Bing（https://www.bing.com/webmasters/help/webmaster-guidelines-30fba23a）

- "Avoid … Outputting excessive or low-value URLs, such as duplicate content or URLs with numerous parameters."；"Use canonical URLs, parameter controls, and consistent URL structures to consolidate signals."；"Preserve URL Stability: Avoid unnecessary URL changes."；"Excessive low-value URLs, duplication, or crawl waste can: Delay indexing of important content."
- 非 ASCII/编码：**无官方声明**（不记录为允许或禁止）。

## Open Graph（https://ogp.me/ §Basic Metadata）

- `og:url` 为四个必需属性之一："The canonical URL of your object that will be used as its permanent ID in the graph"。OGP 官方未定义与 rel=canonical 的关系。
