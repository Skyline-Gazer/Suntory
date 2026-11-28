## Batch 12 处理结果

共 15 项：**14 项修复落地，1 项延期（F-14）**，延期理由见最终报告（#1）。全部修复带回归测试，随模块 PR 合并（CI 全绿 + CodeRabbit 线程解决）。
## 处理结果（Batch 12）

| Finding | 状态 | 落地 | 备注 |
| --- | --- | --- | --- |
| F-2 | DONE | PR #26 `308a000e` | |
| F-13 | DONE | PR #26 `308a000e` | |
| F-14 | DEFERRED（契约/外部依赖） | — | No `files` whitelist; package shape is R5 #6 redesign, defer to Owner. |
| F-22 | FIXED | PR #29 `77863d40` | Subset cache stamp keyed on `sha256(source bytes) + "\n" + charset` in `src/integration/fonts.ts`; source bytes read before cache check so a swapped font file under the same basena |
| F-24 | FIXED | PR #29 `77863d40` | |
| F-25 | FIXED | PR #29 `77863d40` | `buildFontDeclarations` returns `Promise<NonNullable<AstroConfig["fonts"]>>`; `src/integration/index.ts` spreads `fonts` only when non-empty. No `as never` needed — typed spread co |
| F-47 | FIXED | PR #29 `77863d40` | UmamiRuntime failure path now `delete root.dataset.umamiLoaded;` — `"loading"` is truthy to the loaded filter, so any value set (not just "true") permanently excluded a failed root |
| F-54 | FIXED | PR #29 `77863d40` | `src/integration/peer-ranges.mjs` (+ `.d.mts`) shared by `verify-peers.ts` and `cli.mjs`: `requiredRanges` reads peerDependencies → dependencies → devDependencies (first-wins). `cl |
| F-57 | DONE | PR #26 `308a000e` | |
| F-58 | DONE | PR #26 `308a000e` | |
| F-59 | DONE | PR #26 `308a000e` | rangesIntersect per-candidate |
| F-60 | DONE | PR #26 `308a000e` | |
| F-61 | DONE | PR #26 `308a000e` | |
| F-65 | FIXED | PR #29 `77863d40` | `resolveUmamiOptions` returns non-null for tracking-only config (`websiteId`+`scriptUrl`, no `shareUrl`). Gates split: tracking script = websiteId+scriptUrl (unchanged); oddmisc ru |
| F-100 | FIXED | PR #29 `77863d40` | Scripts-dir and override-registry watchers in `src/integration/index.ts` normalised the same way via `isPathUnder`. |
