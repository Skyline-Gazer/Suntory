## Batch 10 处理结果

共 30 项：**28 项修复落地，2 项延期（F-7、F-15）**，延期理由见最终报告（#1）。全部修复带回归测试，随模块 PR 合并（CI 全绿 + CodeRabbit 线程解决）。
## 处理结果（Batch 10）

| Finding | 状态 | 落地 | 备注 |
| --- | --- | --- | --- |
| F-3 | FIXED | PR #28 `269ecb44` | |
| F-4 | FIXED | PR #28 `269ecb44` | |
| F-5 | DONE | PR #34 `0ac3487d` | |
| F-6 | FIXED | PR #25 `6dc10bdb` | |
| F-7 | DEFERRED（契约/外部依赖） | — | Category interpolated unslugified into permalink; URL contract is R2 #3 |
| F-8 | FIXED | PR #27 `2fb3d480` | `reservePermalinkSlug(slug, entryId)` registry called from both post pages' getStaticPaths; duplicate custom permalink throws naming both entries (normalized slashes); prerenderCon |
| F-9 | FIXED | PR #27 `2fb3d480` | |
| F-10 | FIXED | PR #27 `2fb3d480` | `isSitemapPageAllowed` matches the exact first URL segment against `getDisabledPages()` (new `getSegmentsAfterBase`/`getPageRootSegment` helpers) — `/posts/about/` no longer filter |
| F-15 | DEFERRED（契约/外部依赖） | — | Defer to Owner; throwing contract is a product decision (R2 #3) |
| F-16 | FIXED | PR #25 `6dc10bdb` | |
| F-18 | FIXED | PR #28 `269ecb44` | |
| F-19 | DONE | PR #26 `308a000e` | |
| F-48 | FIXED | PR #27 `2fb3d480` | |
| F-49 | FIXED | PR #28 `269ecb44` | |
| F-50 | FIXED | PR #37 `c33c2abd` | FIXED（follow-up PR #37） |
| F-51 | FIXED | PR #25 `6dc10bdb` | |
| F-52 | FIXED | PR #25 `6dc10bdb` | |
| F-107 | FIXED | PR #28 `269ecb44` | |
| F-108 | FIXED | PR #28 `269ecb44` | |
| F-109 | FIXED | PR #28 `269ecb44` | |
| F-111 | FIXED | PR #28 `269ecb44` | |
| F-112 | DONE | PR #34 `0ac3487d` | |
| F-113 | FIXED | PR #28 `269ecb44` | |
| F-120 | FIXED | PR #28 `269ecb44` | |
| F-121 | FIXED | PR #27 `2fb3d480` | Hidden albums (`info.json hidden: true`) excluded from sitemap via `getHiddenAlbumIds()`; hidden-album pages emit `<meta name="robots" content="noindex">` |
| F-122 | FIXED | PR #28 `269ecb44` | |
| F-123 | FIXED | PR #27 `2fb3d480` | Integration `updateConfig` sets `prerenderConflictBehavior: "error"` — route conflicts fail the build instead of being silently dropped |
| F-124 | FIXED | PR #27 `2fb3d480` | `Layout`/`MainGridLayout` accept optional `canonical` prop; post pages pass `canonical={getPostUrl(entry)}` (permalink route); `<link rel="canonical">`, `og:url`, `twitter:url`, JS |
| F-125 | FIXED | PR #27 `2fb3d480` | 3da49ced |
| F-126 | FIXED | PR #25 `6dc10bdb` | |
