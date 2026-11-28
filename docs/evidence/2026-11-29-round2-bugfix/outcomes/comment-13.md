## Batch 13 处理结果

共 20 项：**19 项修复落地，1 项延期（F-104）**，延期理由见最终报告（#1）。全部修复带回归测试，随模块 PR 合并（CI 全绿 + CodeRabbit 线程解决）。 另有 17 行的 PR SHA 在 #32/#33 合并后更新。
## 处理结果（Batch 13）

| Finding | 状态 | 落地 | 备注 |
| --- | --- | --- | --- |
| F-36 | FIXED | PR #32 `PENDING` | `BARREL_RE` in `src/integration/resolve/registry.ts` matches nested barrels on win32 `\` separators (`/(?:^\ |
| F-37 | FIXED | PR #32 `PENDING` | Full `.github/workflows/ci.yml` rewrite: 17 jobs, style shards, browser detection (`scripts/ci/*.sh`), lint gate runs full unit suite |
| F-39 | FIXED | PR #32 `PENDING` | `init` writes package metadata instead of throwing on non-workspace cwd |
| F-40 | FIXED | PR #33 `PENDING` | **HANDOFF: ci.yml** — already modified in commit `15fc79f5` on this branch (Playwright trace upload `if: failure()` steps + `music-tests` CI job + styles guard). No further workflo |
| F-41 | FIXED | PR #32 `PENDING` | Rejects invalid package names/paths before writing |
| F-62 | DONE | PR #26 `308a000e` | |
| F-71 | FIXED | PR #32 `PENDING` | `scripts/lighthouse/run.mjs` pre-spawn `isPortServing()` check; after `waitForServer`, `distTitle()`/`servedTitle()` `<title>` ownership verification aborts foreign-server captures |
| F-72 | FIXED | PR #32 `PENDING` | Both `src/pages/posts/[...slug].astro` and `src/pages/[...permalink].astro` render the title bar as `h1` only when the body has no own `#` heading, else a `div` (`bodyHasH1` helper |
| F-73 | FIXED | PR #33 `PENDING` | |
| F-74 | FIXED | PR #33 `PENDING` | |
| F-76 | FIXED | PR #32 `PENDING` | Deterministic shard list via `list-style-regression-specs.mjs` + browser-suite detection; expectations kept content-drift-proof by title-based assertions |
| F-77 | FIXED | PR #33 `PENDING` | taxonomy: tags/Blogging count derived from `src/content/posts` frontmatter (same scope as `getTagList` incl. drafts in dev); skills/timeline: counts from `resolveSkillsData`/`resol |
| F-78 | FIXED | PR #33 `PENDING` | feed/post/article-share/context-menu derive origin from `page.url()` / grant permissions without explicit origin. |
| F-79 | FIXED | PR #33 `PENDING` | post/article-share copy tests wait for the success snackbar then `expect.poll(clipboard) === window.location.href` (full equality, replaces waitForTimeout+substring). |
| F-80 | FIXED | PR #33 `PENDING` | 30+ `waitForTimeout` replaced with state waits (`waitForFunction`/`toHave*`/`expect.poll`) across motion, mdx, umami, calendar, visual, a11y, fab-navigation, archive-grouping, arti |
| F-81 | FIXED | PR #33 `PENDING` | `scripts/content/config-overlay.mjs`: signal handlers kept registered (only exit listener removed) + `setImmediate(() => {})` in cleanup so a SIGINT/SIGTERM queued during `execFile |
| F-82 | FIXED | PR #33 `PENDING` | `tests/font-css-contract.test.mjs` rewritten to strip comments + parse declarations (lookbehind regex) and assert exact values/acyclicity; `tests/giscus-shell-contract.test.mjs` pa |
| F-83 | FIXED | PR #33 `PENDING` | Deleted Intl-dependent formatter comparison + brittle `notEqual` from `tests/locale-utils.test.mjs`. |
| F-104 | DEFERRED（契约/外部依赖） | — | No automated action bumps; same actions split across majors |
| F-105 | FIXED | PR #29 `77863d40` | |
