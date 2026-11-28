# Baseline Remediation Report

- **Status:** REVIEW
- **Created:** 2026-11-28
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Product baseline:** `923da07e4b897c3b0040c3647809bf9b6f302f09` (= upstream `2a91f32510384f7c26dfa5984ab47721a836ecf2`)
- **Audit snapshot:** `fbd974949be1a2085ba0d2fbda60b3c99d961ae3`
- **Triage register:** [`4d62498a82`](2026-11-28-baseline-findings-triage-analysis.md)
- **Remediation target:** `main` after [PR #24](https://github.com/markd3ng/Suntory/pull/24) — `11b78c149c8677d3b83ca0658edae8ffd440d2e1`
- **Related:** [Audit](../audits/2026-11-28-baseline-quality-audit.md) · [Triage](2026-11-28-baseline-findings-triage-analysis.md) · [Upstream tracking](2026-11-28-upstream-tracking-analysis.md) · [Evidence](../evidence/2026-11-28-baseline-quality/README.md) · [Remediation evidence](../evidence/2026-11-28-baseline-remediation/README.md)

## A. Purpose, inputs, and method

This report closes the remediation round the Owner authorized for [Issues #9–#14](https://github.com/markd3ng/Suntory/issues/9): every one of the 126 historical finding IDs now carries a disposition, every fix that was authorized is merged with its own verification record, every authorized upstream port is open, and the residue is named as tracked deferrals instead of silence.

Inputs, all retained in the repository:

| Input | Reference |
| --- | --- |
| Audit snapshot (126 findings, coverage matrix, dynamic verification) | `fbd974949be1a2085ba0d2fbda60b3c99d961ae3` |
| Triage register (classification, batch, severity) | `4d62498a82` |
| Owner authorization for this round | Triage §"Owner decisions" |
| Upstream-tracking analysis | `docs/analysis/2026-11-28-upstream-tracking-analysis.md` |

Method:

1. **Re-verify before fixing.** Every finding was re-read against `main` at `bda2de2fc413135b749e02c1848c23955ec2bddb` (after Stage 0, [PR #16](https://github.com/markd3ng/Suntory/pull/16)) in a dedicated worktree, with file/line evidence recorded per finding. Eight verdict tables were produced and retained; the 126 rows in §E derive from them.
2. **Verdict vocabulary.** `CONFIRMED` (defect reproduces as described, possibly with corrected line numbers), `CHANGED` (part of the claim holds; the recorded sub-claims say which), `REFUTED` (claim does not reproduce at the current baseline), `DUPLICATE`, `EXTERNAL`.
3. **One concern per PR.** Each authorized fix is its own branch, its own PR, its own test, and its own merge SHA. No batch PRs, no test weakening, no assertion deletion.
4. **Gate discipline.** A PR merged only when every required check — including the automated review — was green **on the exact final head** and no review thread was unresolved; the merge used `--match-head-commit` with the full 40-character head. No force-merge, no bypass. Where a reviewer had commented on an earlier head, its own check re-ran green on the final head.
5. **Disposition, not necessarily a fix.** Findings outside the authorized fix set are dispositioned `DEFERRED_WITH_ISSUE`, `DUPLICATE`, `INVALIDATED`, `VERIFIED_NO_DEFECT`, or `EXTERNAL` with the reason recorded. The Owner's rule holds: no unapproved SPEC/PLAN was implemented.

## B. Delivered fixes

Nine PRs, all merged to `main`, each mapping to one finding or one coherent finding cluster.

| Finding(s) | Defect | PR | Head | Merge commit |
| --- | --- | --- | --- | --- |
| F-31, F-32, F-33 | `type-check` depended on generated artifacts; never ran in CI; `pnpm test` collected Node tests as browser specs | [#16](https://github.com/markd3ng/Suntory/pull/16) | `b102d8db` | `e2c893a51c12646be4012ddd1b78bfde1884a6c4` |
| F-38 | `new-post` pasted the title into YAML frontmatter raw | [#17](https://github.com/markd3ng/Suntory/pull/17) | `122d05cd` | `5ff645321967057f941450ba34af58b4e7fefca0` |
| F-55, F-56, F-99 | `init` wrote/backed up before validating every input, leaving half-initialized trees | [#18](https://github.com/markd3ng/Suntory/pull/18) | `7af69d8d` | `e3b7693f40f9e46876de6b4a5a7a19c4dfdc3169` |
| F-97 | Content sync pruning claimed root files and deleted user `public/` entries | [#19](https://github.com/markd3ng/Suntory/pull/19) | `96f7604c` | `a0b8d1db03a38eb0baae9febd0aafab2aa0c51de` |
| F-63 | JSON-LD was emitted through `set:html`, so a title could close the script block | [#20](https://github.com/markd3ng/Suntory/pull/20) | `a788e51b` | `ba49caa662c37be07d718b6f1668b2c5da7e07f1` |
| F-98 | Schema generation parsed `.vscode/settings.json` as JSON and rewrote the whole file on failure | [#21](https://github.com/markd3ng/Suntory/pull/21) | `35e75421` | `bda2de2fc413135b749e02c1848c23955ec2bddb` |
| F-23 | pnpm-workspace rewriting duplicated keys for flow-style and anchored values | [#22](https://github.com/markd3ng/Suntory/pull/22) | `b8c698f8` | `d4d90ed7f8458dd14a909a2ba63f6f8a1a0005b0` |
| F-95 | `package-skills --force` deleted a destination directory it did not own | [#23](https://github.com/markd3ng/Suntory/pull/23) | `62807028` | `11b78c149c8677d3b83ca0658edae8ffd440d2e1` |
| F-21 | `init` treated any `.astro`-adjacent starter as its own and overwrote user assets | [#24](https://github.com/markd3ng/Suntory/pull/24) | `5ca57764` | `61eb570b0a19dac8db1ad4987f38cb18935ec643` |

Fix shape, in one line each:

- **F-31/F-32/F-33** — declared the generated-artifact dependency, gave CI a real `type-check` step, and scoped the browser runner to `tests/site/`.
- **F-38** — YAML-safe quoting of the title when writing frontmatter.
- **F-55/F-56/F-99** — every input validated (including BOM-tolerant `package.json` and `tsconfig`) before the first write or backup, so a rejection leaves the tree untouched.
- **F-97** — the empty leading segment no longer counts as a content-owned path; root-level files copy without claiming the root.
- **F-63** — JSON-LD is serialized and escaped for the script context instead of injected as HTML.
- **F-98** — `.vscode/settings.json` is edited with `jsonc-parser` (comments and formatting preserved); unparseable input refuses instead of overwriting, and the effective mapping is checked after the edit.
- **F-23** — a flow value the rewriter cannot normalize (continuation lines, YAML anchor) is reported as unexpanded and skipped instead of duplicated.
- **F-95** — `--force` removed; output ownership is proven by marker as the exact first token; a symlinked ZIP destination is refused; containment compares whole path segments so `..draft` is a child.
- **F-21** — starter ownership is proven by sha256 of the shipped bytes (CRLF folded); non-matching assets are preserved with a warning; an unreadable path warns and is left alone.

## C. Verification evidence

Per-fix, on the final head of each PR (Node v26.13.0, `CI=1`, `ASTRO_TELEMETRY_DISABLED=1`):

| Fix | Command | Result |
| --- | --- | --- |
| F-31/32/33 | `pnpm type-check` in a clean worktree; `pnpm exec astro check`; CI declaration run | `[type-check] ✓ no errors beyond the documented exception` (4 × TS9013 only); `0 errors, 0 warnings, 1 hint` |
| F-38 | `node --test tests/new-post.test.mjs` | 9/9 pass |
| F-55/56/99 | `node --test tests/cli-package-init.test.mjs` | 26/26 pass |
| F-97 | `node --test tests/content-*.test.mjs` (sync + status) | 29/29 pass |
| F-63 | `npx playwright test tests/site/banner.spec.ts` | 23 passed, 2 skipped |
| F-98 | `node --test tests/generate-config-schemas.test.mjs` | 9/9 pass |
| F-23 | `node --test tests/cli-package-init.test.mjs` | 26/26 pass |
| F-95 | `node --test tests/package-skills.test.mjs` | 10/10 pass |
| F-21 | `node --test tests/cli-package-init.test.mjs` | 29/29 pass |

Every PR additionally passed the full required CI set on its final head — changed-path detection, code quality (Biome), diagnostics and tests, Windows path regressions, build, the full `shirones` package validation pipeline, the four comment fixtures, the four style-regression shards and their aggregate, comment regressions, and the automated review. `./node_modules/.bin/biome ci` was run read-only on every changed file.

Post-merge state of `main` at `11b78c149c8677d3b83ca0658edae8ffd440d2e1` (CI: [run 46133955695](https://github.com/markd3ng/Suntory/actions/runs/46133955695), 17/17 jobs green on this SHA; an earlier citation in the evidence README pointed at the Stage 0 run and was corrected 2026-11-28):

| Check | Command | Result |
| --- | --- | --- |
| Astro check | `pnpm exec astro check` | `306 files: 0 errors, 0 warnings, 1 hint` (exit 0) |
| Node tests | `node --test tests/*.test.mjs` | `tests 581 / pass 581 / fail 0 / skipped 0` (21 suites, exit 0; 546 at the audit baseline) |
| Type check | `pnpm type-check` | `[type-check] ✓ no errors beyond the documented exception` (4 × TS9013, exit 0) |
| Biome (changed files) | `./node_modules/.bin/biome ci <changed>` | `biome ci ./src` exit 0, 3 pre-existing warnings; changed files clean in every PR |

Dynamic verification limits are stated in §H, not implied away: the remediation round did not re-run the browser suite, the tarball-install consumer check, or the full package-mode pipeline locally for every individual fix; it relied on the per-PR CI runs that do exactly those, on the exact heads listed above.

## D. Disposition summary

All 126 IDs are dispositioned exactly once.

| Disposition | Count |
| --- | ---: |
| FIXED | 13 |
| DEFERRED_WITH_ISSUE | 100 |
| DUPLICATE | 7 |
| VERIFIED_NO_DEFECT | 2 |
| INVALIDATED | 3 |
| EXTERNAL | 1 |
| Total | 126 |

| Batch | Issue | Findings | FIXED | Deferred | Other |
| --- | --- | ---: | ---: | ---: | ---: |
| A | [#9](https://github.com/markd3ng/Suntory/issues/9) | 10 | 10 | 0 | 0 |
| B | [#10](https://github.com/markd3ng/Suntory/issues/10) | 30 | 0 | 30 | 0 |
| C | [#11](https://github.com/markd3ng/Suntory/issues/11) | 25 | 0 | 21 | 4 |
| D | [#12](https://github.com/markd3ng/Suntory/issues/12) | 16 | 0 | 15 | 1 |
| E | [#13](https://github.com/markd3ng/Suntory/issues/13) | 28 | 3 | 20 | 5 |
| F | [#14](https://github.com/markd3ng/Suntory/issues/14) | 17 | 0 | 14 | 3 |

Re-verification verdicts behind those dispositions (114 re-read rows; the 10 merged fixes were verified by their own tests, and F-1/F-69 were already invalidated by the audit):

| Verdict | Count |
| --- | ---: |
| CONFIRMED | 101 |
| CHANGED | 3 |
| REFUTED | 6 |
| DUPLICATE (verdict) | 3 |
| EXTERNAL | 1 |

`CHANGED` rows are not cosmetic: F-20 (most sub-claims real, font-script premise dead, line numbers stale), F-34 (`aria-modal`/initial focus now present; illegal `role="dialog"` on `<aside>` and missing focus trap/restore remain), F-72 (a real CI build exists; the subpath test still passes silently when `dist` is absent).

`REFUTED` never denotes a live defect. F-42, F-43, and F-75 were refuted on their merits. F-31, F-32, and F-33 read `REFUTED` because their re-read happened at `bda2de2fc413135b749e02c1848c23955ec2bddb`, after Stage 0 (PR #16) had merged the fix: for those three the verdict confirms the fix, which is why their disposition is `FIXED` and not `INVALIDATED`.

## E. Complete disposition register

Every finding, its re-verification verdict, its assessed fix size (S ≤ one function, M ≤ one file/subsystem, L > that), and its final disposition with the reason. Provenance: the eight retained verdict tables from the `bda2de2fc413135b749e02c1848c23955ec2bddb` re-read, kept at [`docs/evidence/2026-11-28-baseline-remediation/verdicts/`](../evidence/2026-11-28-baseline-remediation/verdicts/).

| ID | Finding | Verdict | Size | Disposition | Reason |
| --- | --- | --- | --- | --- | --- |
| F-1 | [该改] Lighthouse 脚本的 preview 永不返回 | INVALIDATED | — | INVALIDATED | Audit disproof of the Lighthouse preview-hang claim; not reproducible at the baseline. |
| F-2 | Bangumi 单类别抓取失败被吞，同步以部分数据成功退出 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Provider swallows failures; partial snapshot indistinguishable from success, CLI exit 0. |
| F-3 | RSS 正文用裸 MarkdownIt 渲染 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Feed renders raw MarkdownIt, bypassing remark/rehype pipeline and its plugins |
| F-4 | 字段改写器会改写 fenced code 里的 `::: field` | CONFIRMED | S | DEFERRED_WITH_ISSUE | Field opener regex ignores code fences, corrupting examples |
| F-5 | 代码树按位置配对文件，忽略已打好的索引 | CONFIRMED | S | DEFERRED_WITH_ISSUE | File/panel pairing is positional; precomputed per-file index is ignored |
| F-6 | 标签不 trim，归档精确匹配 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Untrimmed tag key vs trimmed archive query; taxonomy contract is R2 #3 |
| F-7 | `%category%` 不做 slug 化 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Category interpolated unslugified into permalink; URL contract is R2 #3 |
| F-8 | permalink 无冲突检测，且全站没有 canonical | CONFIRMED | M | DEFERRED_WITH_ISSUE | Duplicate permalinks unguarded, no canonical link; R2 #3 URL architecture |
| F-9 | `SeriesCard` 在 permalink 模式下产出非规范链接 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Series links non-canonical under permalink mode; R2 #3 URL architecture |
| F-10 | sitemap 过滤用子串匹配 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Substring match over-filters sitemap; disabled-path contract is R2 #3 |
| F-11 | 搜索无请求时序控制 | CONFIRMED | S | DEFERRED_WITH_ISSUE | No request token; slower stale response overwrites newer results. |
| F-12 | 循环里逐个 `client:load` | CONFIRMED | S | DEFERRED_WITH_ISSUE | `client:load` on decorative Tooltip per link; anchors need no JS. |
| F-13 | `allowRemoteText: true` 与类型契约相反 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Default `true` violates type contract; gate exists, so flip one value. |
| F-14 | Source pack size and actual distribution boundary | CONFIRMED | L | DEFERRED_WITH_ISSUE | No `files` whitelist; package shape is R5 #6 redesign, defer to Owner. |
| F-15 | Calendar date / site time-zone contract | CONFIRMED | S | DEFERRED_WITH_ISSUE | Defer to Owner; throwing contract is a product decision (R2 #3) |
| F-16 | i18n key 被放宽成 `string`，没有回退 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Missing key yields undefined, silently, even when `en` has it |
| F-17 | 图片网格序号是模块级变量 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Module-level counter drifts across files and repeat builds in one process. |
| F-18 | 围栏正则会用更短的围栏闭合 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Fence regex lacks backreference, mis-tokenizing nested code blocks |
| F-19 | 分页大小无校验 + 性能脚本缺 `error` 监听 | CONFIRMED | S | DEFERRED_WITH_ISSUE | pageSize unnormalized on main list; perf spawn ENOENT uncaught |
| F-20 | 死代码与过期文档（约 -400 行） | CHANGED | M | DEFERRED_WITH_ISSUE | Most sub-claims real; font-script dead premise and line numbers stale. |
| F-21 | Starter file ownership / unsafe backup | CONFIRMED | M | FIXED | Ownership proven by starter digest, unreadable paths preserved; PR #24 (merge 61eb570b0a19dac8db1ad4987f38cb18935ec643). 29/29. |
| F-22 | 字体子集缓存键不含源文件身份 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Charset-only stamp misses changed font source file. |
| F-23 | 只认块式 YAML，流式写法会写出重复键 | CONFIRMED | S | FIXED | Unnormalizable flow values are skipped and reported, anchors preserved; PR #22 (merge d4d90ed7f8458dd14a909a2ba63f6f8a1a0005b0). 26/26. |
| F-24 | 配置监听未规范化路径 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Config-cache invalidation skips normalisation, inconsistent with sibling handler. |
| F-25 | `fonts: fonts as never` 无条件注入 | CONFIRMED | S | DEFERRED_WITH_ISSUE | `as never` cast instead of conditional spread; defer broader redesign. |
| F-26 | 瀑布流 `ResizeObserver` 每次导航泄漏 | CONFIRMED | S | DEFERRED_WITH_ISSUE | No disconnect path; observer leaks on every Swup navigation. |
| F-27 | 解密后 TOC 双绑，一次点击两条历史 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Re-init duplicates capture listener; two `pushState` per anchor click. |
| F-28 | Umami 内联脚本的 document 监听无幂等守卫 | CONFIRMED | S | DEFERRED_WITH_ISSUE | No idempotency flag on listeners; re-execution premise inferred, not repo-proven. |
| F-29 | 代码树弹窗跨导航存活，滚动锁泄漏 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Dialog lives outside Swup containers; navigation leaves scroll locked and modal orphaned. |
| F-30 | `storeMode` 裸写 localStorage | CONFIRMED | S | DEFERRED_WITH_ISSUE | Throwing `setItem` aborts effect before dispatch and flip. |
| F-31 | `type-check` 依赖未声明的生成物：干净 worktree 直接跑报 10 errors | REFUTED | S | FIXED | Sync ordered before tsc; fixed by PR #16 |
| F-32 | `type-check` 从不在 CI 执行 | REFUTED | S | FIXED | Type-check step present in CI; fixed by PR #16 |
| F-33 | `pnpm test` 会把 82 个 node 单测当浏览器用例收集 | REFUTED | S | FIXED | Browser runner scoped to site specs; fixed by PR #16 |
| F-34 | `<aside role="dialog">` 非法，抽屉缺少对话框语义 | CHANGED | S | DEFERRED_WITH_ISSUE | `aside role=dialog` persists; trap and focus-return still missing. |
| F-35 | 100 条 `svelte-check` 警告中混有真实状态与样式缺陷 | CONFIRMED | M | DEFERRED_WITH_ISSUE | `state_referenced_locally` and deprecated slots remain; CSS half already gone. |
| F-36 | 唯一 lint 门禁是 advisory，永远绿 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Lint failures remain non-blocking in CI |
| F-37 | `tests/fixtures/*` 只触发评论套件，样式套件被静默跳过 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Fixture-only changes skip the style suite |
| F-38 | `new-post` 把标题原样拼进 YAML | CONFIRMED | S | FIXED | Title is YAML-quoted when written; PR #17 (merge 5ff645321967057f941450ba34af58b4e7fefca0). `node --test tests/new-post.test.mjs` 9/9. |
| F-39 | Lighthouse 阈值存在但从未执行 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Budgets configured but never executed in CI |
| F-40 | Playwright 失败 trace 不留存 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Failure traces are discarded with the runner |
| F-41 | Windows 门禁只覆盖 4/82 个单测 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Windows leg covers only four named unit tests |
| F-42 | 硬编码 `test.skip(true)` 的死用例 | REFUTED | S | INVALIDATED | Skip is provider-conditional and the waline leg executes it |
| F-43 | a11y 只在 comment-tests 的 disabled 腿运行 | REFUTED | S | VERIFIED_NO_DEFECT | a11y spec already runs in the style suite |
| F-44 | TOC 初始化无幂等守卫，同一元素重复 init 会翻倍监听 | CONFIRMED | S | DUPLICATE | Identical root cause to F-27; keep separate acceptance criterion. |
| F-45 | 代码树关闭动画期间的二次打开会让新弹窗永久无法关闭 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Deferred restore clears successor's state; second modal becomes unclosable. |
| F-46 | 两处 `swup:enable` 绑定既无 `{ once }` 也无幂等旗标 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Unguarded hook/observer re-registration if `swup:enable` re-fires; dispatch count unverified |
| F-47 | Umami 一次请求失败即永久标记为已加载 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Failure marks root loaded; scheduler never retries stats. |
| F-48 | `postIdMap` 缓存永不失效，dev 新增文章编号陈旧 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Stale `%post_id%` cache, silent 0; identity contract is R2 #3 |
| F-49 | RSS `<language>` 未转义 | CONFIRMED | S | DEFERRED_WITH_ISSUE | RSS language interpolated without escaping, can break XML |
| F-50 | 用户 `sitemapFilter` 覆盖漏导出时，构建期才以 `TypeError` 崩溃 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Optional user config export invoked unguarded; user-copy contract is R3 #4 |
| F-51 | 重复标签会触发 Svelte keyed each 重复键 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Duplicate tag yields duplicate keyed each key |
| F-52 | 标签页副标题把多标签文章重复计数 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Tag counts summed as article count in subtitle |
| F-53 | `is-hidden` / `is-page-hidden` 与 `hidden` 两套可见性机制并存 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Two visibility vocabularies coexist; first-paint-hidden widgets carry both until first toggle |
| F-54 | `themePeers()` 只读 `peerDependencies`，源码仓库态恒为空 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Peer source reads a field this package does not declare. |
| F-55 | 多配置文件时先备份再早退，留下半修改状态 | CONFIRMED | M | FIXED | Inputs validated before any write/backup; PR #18 (merge e3b7693f40f9e46876de6b4a5a7a19c4dfdc3169). `node --test tests/cli-package-init.test.mjs` 26/26. |
| F-56 | 裸 `JSON.parse` 包在 `init` 主流程里，坏 `package.json` 半初始化 | CONFIRMED | M | FIXED | `package.json` pre-checked (BOM-tolerant) before the flow starts; PR #18 (merge e3b7693f40f9e46876de6b4a5a7a19c4dfdc3169). |
| F-57 | `src/pages` 冲突检查只看顶层 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Non-recursive leftover scan misses nested template pages. |
| F-58 | `uncertain` 配置后仍打印 `Done.` 且退出 0 | CONFIRMED | S | DEFERRED_WITH_ISSUE | `uncertain` never propagates; success banner prints anyway. |
| F-59 | `version-range` 遇 `\\|\\|` 直接判为不可读，永不校验 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Unreadable range silently treated as intersecting. |
| F-60 | 不兼容的 devDependency 被搬进 `dependencies` | CONFIRMED | S | DEFERRED_WITH_ISSUE | Bump always moves package into `dependencies`, dropping dev origin. |
| F-61 | 硬编码 `node_modules` 解析主题路径 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Theme `src` resolved by hardcoded node_modules layout. |
| F-62 | `check-package-manifest` 依赖 cwd 且手写 JSONC 剥离 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Cwd-dependent root and hand-rolled tsconfig JSONC strip |
| F-63 | JSON-LD output encoding safety | CONFIRMED | S | FIXED | JSON-LD serialized and escaped for the script context; PR #20 (merge ba49caa662c37be07d718b6f1668b2c5da7e07f1). `npx playwright test tests/site/banner.spec.ts` 23 passed, 2 skipped. |
| F-64 | 音乐默认开启并每页 `client:load` 水合 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Music on by default and `client:load`-hydrated every page; Defer to Owner |
| F-65 | Umami 采集被 `shareUrl` 绑架，文档化的最小配置不生效 | CONFIRMED | S | DEFERRED_WITH_ISSUE | `shareUrl` gating drops visitor script silently. |
| F-66 | 配置文档声称音乐默认关闭，代码默认开启 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Docs state wrong defaults for music toggle and sidebar entry. |
| F-67 | `IconButton` 默认触控面 40×40，低于 44px 增强目标 | CONFIRMED | S | DEFERRED_WITH_ISSUE | 40 px meets WCAG 2.5.8 AA; 44 px is AAA enhancement / Owner design call |
| F-68 | 默认 `lang: "en"` 与示例中文内容不一致 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Language comment lists unsupported locales. |
| F-69 | [已撤销 / INVALIDATED] 原“CI action 非官方仓库”判断不成立 | INVALIDATED | — | INVALIDATED | "CI action not from an official repository" is not established; withdrawn with the audit. |
| F-70 | 主题引导脚本无 `try/catch`，禁用存储即整段失效 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Storage-denied browsers throw on first read, losing theme/hue/banner bootstrap |
| F-71 | 视觉回归 spec 在 CI 永不执行，基线也不入库 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Visual regression never runs in CI |
| F-72 | Subpath test may pass without matching build | CHANGED | S | DEFERRED_WITH_ISSUE | Build job exists; subpath test still silently passes |
| F-73 | 条件式 `test.skip` 让布局与音乐契约静默消失 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Conditional skips silently drop layout and music contracts |
| F-74 | Playwright 夹具直接写产品源码树，中断后残留 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Interrupted runs leave fixture routes/content in tracked `src/` |
| F-75 | 加密文章的会话存储安全契约只断言“非 null” | REFUTED | S | VERIFIED_NO_DEFECT | Claimed missing password-absence assertion already present |
| F-76 | a11y 扫描全局禁用 `page-has-heading-one` | CONFIRMED | S | DEFERRED_WITH_ISSUE | H1 structure rule disabled globally for every route |
| F-77 | 测试期望值硬编码内容数量 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Content counts hardcoded across multiple spec files |
| F-78 | `http://localhost:4321` 字面量散布在断言与权限授予中 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Port literal duplicated in nine spots including permission origins |
| F-79 | Swup 导航后复制链接的异步竞态与子串断言 | CONFIRMED | S | DEFERRED_WITH_ISSUE | No success-state wait; substring assert hides real mismatch |
| F-80 | 浏览器测试中 45 处固定 `waitForTimeout` 后裸读 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Fixed sleeps precede bare reads; flaky on slow runners |
| F-81 | `dryRun` 测试先写受版本控制的 `src/user/user-config.ts` | CONFIRMED | M | DEFERRED_WITH_ISSUE | SIGKILL/OOM leaves fixture in tracked theme config |
| F-82 | 契约测试断言源码文本而非渲染行为 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Contracts assert source text, not rendered behavior |
| F-83 | `locale-utils` 用默认 `Intl` 输出作基准，测的是 ICU 数据 | CONFIRMED | S | DEFERRED_WITH_ISSUE | ICU/CLDR change can red suite independent of code |
| F-84 | 代码树操作按钮使用未定义的 `--m3e-space-7` | CONFIRMED | S | DEFERRED_WITH_ISSUE | Guaranteed-invalid width/height; code-tree action button not a fixed square |
| F-85 | 12 个无 `src` 的 `@font-face` 让 KaTeX `swap` 声明失效 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Twelve src-less @font-face rules are dead; documented swap override never applies |
| F-86 | Fancybox 背景变量名不存在 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Theme sets a non-existent variable name; intended backdrop colour never applied |
| F-87 | VSCode 未推荐 YAML/Front Matter 扩展，32 个 schema 在干净安装下失效 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Settings target YAML/Front Matter extensions not recommended; 32 schemas unused. |
| F-88 | Markdown 样式文档描述了两条不存在的导入，且 160 行死样式无人引用 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Doc's stylesheet import chain and file names are fictional. |
| F-89 | 组件数量与动效时长文档已过期 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Stale duration constant and three conflicting atom counts vs manifest truth. |
| F-90 | 默认 favicon 是 1.18 MB webp，15 KB 的 PNG 集被覆盖成死代码 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Default favicon set is dead; single webp favicon lacks metadata. |
| F-91 | 图片网格演示单篇携带 10.98 MB 原图，正文图片不发 `srcset` | CONFIRMED | M | DEFERRED_WITH_ISSUE | No srcset for body/grid images; 10.98 MB demo payload is content/asset-pipeline work |
| F-92 | 入门文章的两段表格演示不渲染，且含两个不可达链接 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Demo tables render as plain paragraphs, not tables. |
| F-93 | 已发布演示文章仍带 Fuwari 品牌和无关第三方仓库卡片 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Upstream Fuwari demo metadata published as non-draft content. |
| F-94 | 音乐封面两套字节相同的副本，`public` 那套无引用 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Public cover duplicates are unreferenced dead assets. |
| F-95 | `package-skills --force` 会先删目标目录再写入，可删掉非本工具生成的目录 | CONFIRMED | M | FIXED | `--force` removed, ownership proven by marker, symlink destination refused; PR #23 (merge 11b78c14). `node --test tests/package-skills.test.mjs` 10/10. |
| F-96 | 固定提交的外部打包流水线把 daemon 化 dev server 当作“提前退出” | EXTERNAL | M | EXTERNAL | Failing validator lives upstream; needs external contribution or documented blocker. |
| F-97 | 内容同步裁剪把根级文件当作内容仓所有，静默删除用户 `public/` 根文件 | CONFIRMED | S | FIXED | Empty leading segment excluded from owned paths; PR #19 (merge a0b8d1db03a38eb0baae9febd0aafab2aa0c51de). content sync+status 29/29. |
| F-98 | 生成配置 schema 用 `JSON.parse` 读 `.vscode/settings.json`，失败即整文件覆写 | CONFIRMED | M | FIXED | `jsonc-parser` edit with refuse-on-unparseable and post-edit verification; PR #21 (merge bda2de2fc413135b749e02c1848c23955ec2bddb). `tests/generate-config-schemas.test.mjs` 9/9. |
| F-99 | `init` 只预校验 tsconfig；带 BOM 的 `package.json` 在已搬走内容后才崩栈 | CONFIRMED | M | FIXED | Same preflight now covers `package.json`; PR #18 (merge e3b7693f40f9e46876de6b4a5a7a19c4dfdc3169). |
| F-100 | dev 监听器两处路径前缀比较漏了 `normalisePath`，Windows 下热更新不生效 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Two watcher branches compare unnormalised paths; `:519` shared with F-24. |
| F-101 | Issue 模板把新 issue 自动指派给上游作者，并把仓库 owner 写成 `@saicaca` | CONFIRMED | S | DEFERRED_WITH_ISSUE | Issue templates assign upstream maintainer, not this repo's owner. |
| F-102 | a11y 与组件规范仍要求往已删除的 `tests/atoms/` 补测试 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Rules point contributors at test files that no longer exist. |
| F-103 | 文档把 `pnpm format` 定为提交前唯一强制步骤，CI 却按 lint 规则拦截 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Contributor docs omit lint step CI enforces. |
| F-104 | Dependabot 只覆盖 npm，全部 GitHub Actions 靠 SHA 固定且跨大版本漂移 | CONFIRMED | S | DEFERRED_WITH_ISSUE | No automated action bumps; same actions split across majors |
| F-105 | `FONT_MAX_*_BYTES` 传带单位的值时预算校验静默失效 | CONFIRMED | S | DEFERRED_WITH_ISSUE | `Number("8MB")`=NaN makes both budget checks pass silently |
| F-106 | 部署示例与 pitfalls 中 3 个仓库内路径不存在 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Two wrong doc paths plus claim about nonexistent icon dir. |
| F-107 | llms.txt 的代码块保护不认属性型 info string，围栏内容被后续清洗误伤 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Fence info string rejects attributes; code body rewritten |
| F-108 | Atom/RSS 正文用裸 markdown-it 渲染，`:::` 指令容器原样进订阅输出 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Bare markdown-it renders container syntax literally in feed |
| F-109 | `.mdx` 的 feed 清洗在代码围栏内删除 `import`/`export` 行，示例变为空块 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Fence-unaware import/export stripping mangles code examples |
| F-110 | 非法 `hue` 存储值被规范化为字符串 `"NaN"` 并持久化 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Bad stored hue becomes sticky `"NaN"`, breaking every `oklch(… var(--hue))` colour |
| F-111 | 比例冒号转义在缩进代码块与 autolink 中泄漏反斜杠 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Indented code and autolinks get escaped colon |
| F-112 | code-tree 容器硬编码中文标签，对应 i18n 键无人消费 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Chinese labels hardcoded; i18n keys exist but unconsumed |
| F-113 | option-groups：`@tab C#` 使整组标签页降级为原文，`@tab Issue #5` 标题被截断 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Trailing-hash tab title falls back to raw marker text |
| F-114 | `--m3e-space-7` 未定义，代码树操作按钮尺寸失效 | CONFIRMED | S | DUPLICATE | Same defect as F-84; tracked separately only for acceptance |
| F-115 | 12 条无 `src` 的 `@font-face` 被整条丢弃，注释宣称的 KaTeX `font-display: swap` 从未生效 | CONFIRMED | S | DUPLICATE | Same defect as F-85; tracked separately only for acceptance |
| F-116 | `--fancybox-bg` 在 Fancybox v6 中不存在，灯箱背景覆盖静默失效 | CONFIRMED | S | DUPLICATE | Same defect as F-86; tracked separately only for acceptance |
| F-117 | `.vscode` 注册 32 个 YAML schema，却不推荐提供该能力的扩展 | DUPLICATE | S | DUPLICATE | Same defect as F-87; triage says see primary. |
| F-118 | `docs/markdown-extensions.md` §3 的样式入口与实际按需加载链路相反 | DUPLICATE | S | DUPLICATE | Same defect as F-88; triage says see primary. |
| F-119 | 设计文档里的原子计数与动效时长与真源不符 | DUPLICATE | S | DUPLICATE | Same defect as F-89; triage says see primary. |
| F-120 | llms 代码块还原用字符串替换，代码里的 `$&`/`$$` 被当成替换模式 | CONFIRMED | S | DEFERRED_WITH_ISSUE | String replace interprets dollar patterns in restored code |
| F-121 | `hidden: true` 只从列表隐藏：详情页仍进 sitemap，且全站无 `noindex` | CONFIRMED | M | DEFERRED_WITH_ISSUE | Hidden album in sitemap; no noindex anywhere |
| F-122 | `llmsConfig.enable=false` / `generateFull=false` 仍产出静态文件，线上是 200 + “Not Found” | CONFIRMED | S | DEFERRED_WITH_ISSUE | Non-empty 404 body still written; config promises no file |
| F-123 | 自定义 `permalink`/`alias` 无唯一性校验，冲突时构建成功但静默丢页 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Astro drops duplicate path after warn; no uniqueness validation |
| F-124 | permalink 双路由且全站无 `<link rel="canonical">`，同文两份都可索引 | CONFIRMED | M | DEFERRED_WITH_ISSUE | No canonical link; permalink duplicate indexable |
| F-125 | 12 个 feature 页用 `Astro.redirect` 关闭，静态产物是 200 + meta-refresh 空壳 | CONFIRMED | M | DEFERRED_WITH_ISSUE | Body redirect emits 200 stub; guard belongs in getStaticPaths |
| F-126 | `/tags/` 顶部统计把多标签文章重复计数 | CONFIRMED | S | DEFERRED_WITH_ISSUE | Same tag-count duplication as F-52 |

## F. Invalidated, duplicate, and verified-no-defect findings

| Finding | Disposition | Reason |
| --- | --- | --- |
| F-1 | INVALIDATED | Audit disproof of the Lighthouse preview-hang claim; no reproducible hang at the baseline. |
| F-42 | INVALIDATED | The skip is provider-conditional; the waline leg executes the assertion. |
| F-69 | INVALIDATED | "CI action not from an official repository" is not established; withdrawn with the audit. |
| F-43 | VERIFIED_NO_DEFECT | The a11y spec already runs in the style suite. |
| F-75 | VERIFIED_NO_DEFECT | The claimed missing password-absence assertion is already present. |
| F-44 | DUPLICATE of F-27 | Identical root cause; kept as a separate acceptance criterion only. |
| F-114 / F-115 / F-116 | DUPLICATE of F-84 / F-85 / F-86 | Same defects, tracked separately for acceptance. |
| F-117 / F-118 / F-119 | DUPLICATE of F-87 / F-88 / F-89 | Same defects, tracked separately for acceptance. |

Duplicates stay in the register with their own ID so acceptance criteria are not lost.

## G. Upstream tracking

Rule followed: revalidate against upstream `main` (`2a91f32510384f7c26dfa5984ab47721a836ecf2`), port the shared fix only, open a PR from a fork branch, and never merge upstream. Every fix below is `UPSTREAM_PR_OPENED` and awaiting upstream review.

| Finding(s) | Upstream PR | Branch | Head |
| --- | --- | --- | --- |
| F-31, F-32, F-33 | [#193](https://github.com/LyraVoid/Shirone/pull/193) | `upstream-fix/ci-validation-entrypoints` | `e6ce6f35` |
| F-38 | [#194](https://github.com/LyraVoid/Shirone/pull/194) | `upstream-fix/new-post-title` | `25828256` |
| F-55, F-56, F-99 | [#195](https://github.com/LyraVoid/Shirone/pull/195) | `upstream-fix/cli-init-preflight` | `ec92a57f` |
| F-97 | [#196](https://github.com/LyraVoid/Shirone/pull/196) | `upstream-fix/content-prune-root` | `55114372` |
| F-98 | [#197](https://github.com/LyraVoid/Shirone/pull/197) | `upstream-fix/schema-settings-jsonc` | `4aa26caa` |
| F-23 | [#198](https://github.com/LyraVoid/Shirone/pull/198) | `upstream-fix/pnpm-workspace-flow` | `c922d073` |
| F-95 | [#199](https://github.com/LyraVoid/Shirone/pull/199) | `upstream-fix/package-skills-force-gate` | `6842f096` |
| F-21 | [#200](https://github.com/LyraVoid/Shirone/pull/200) | `upstream-fix/starter-asset-ownership` | `db97cdf0` |
| F-96 | `UPSTREAM_BLOCKED` — external issue [yCENzh/shirones#14](https://github.com/yCENzh/shirones/issues/14) "Keep Astro dev in the foreground during package validation" | — | — |

Porting notes that affect review:

- #194–#196 and #198 are cherry-picks: the upstream files are byte-identical at the base, so the fix applies unchanged.
- #197 copies the file instead of cherry-picking: upstream `scripts/content/generate-config-schemas.mjs` diverges. Its pre-existing body fails `biome ci format` at the base commit itself; the PR body states this so it is not mistaken for fallout.
- #199 and #200 carry the review-fix commits (`62807028c3`, `5ca5776400`) on top of the original patch; #200's conflict in `tests/cli-package-init.test.mjs` was resolved by keeping the starter-asset test.
- Biome on a path that does not exist upstream (`tests/package-skills.test.mjs` for #199/#200) reports "Checked 0 files … Found 1 error"; that is a missing-file artifact, not a formatting failure of the change.

## H. Remaining uncertainty, residual risk, and Phase 2 inputs

Tracked deferrals: 100 findings, each with a reason in §E, grouped by batch in §D. They are deferred because they need an owner decision, an architecture-dependent design (R1–R6), a larger refactor than the authorized minimal fix, or they are demo/docs cleanups. They are not forgotten, and no code change was made for them.

Residual risk carried by this round:

1. **Static re-verification.** The 114 verdict rows are source-level re-reads with cited locations, not runtime reproductions. A `CONFIRMED` verdict means the described defect is present in the source at `bda2de2fc413135b749e02c1848c23955ec2bddb`, not that it was triggered in a browser during this round.
2. **F-96 stays external.** The failing validator lives outside this repository; the fix is the external issue above. Until it lands, the "daemonized dev server looks like an early exit" behavior persists by design of the external pipeline.
3. **Upstream is unmerged.** All eight ports are open PRs; they can stall. Local fixes are unaffected, but this fork and upstream remain divergent on exactly these nine findings until review happens.
4. **F-98 in-value comment loss.** Comments that live *inside* a value are rewritten when the value changes; `jsonc-parser`'s edit preserves structure and surrounding comments, not intra-value ones. Documented with a `shortcut:` comment at the call site.
5. **Per-fix browser coverage.** Only F-63 has a browser-level regression test (`tests/site/banner.spec.ts`). The other fixes are Node/CLI level, which matches their surfaces, but a site-level smoke of them relies on the per-PR CI runs.

Phase 2 inputs:

- The `DEFERRED_WITH_ISSUE` rows in §E are the candidate backlog, each with a size estimate; R2-#3 (URL/permalinks), R5-#6 (package distribution), and R1 (component layering) remain the architecture-dependent clusters.
- The unified content architecture SPEC/PLAN stays unapproved and unimplemented; nothing in this round presupposes it.
- F-15 (calendar/site-timezone contract) remains an owner contract decision, not a bug.

## I. Contribution summary, register state, and acceptance verdict

| Item | State |
| --- | --- |
| Findings dispositioned | 126/126 |
| Fixes merged | 9 PRs (#16–#24), nine finding clusters |
| Upstream ports open | 8 (#193–#200) |
| Upstream merges performed | 0 (not authorized) |
| Tests added | 35 net new Node tests (546 at the audit baseline → 581 after the fixes), plus one CLI fixture pair |
| Register ([#15](https://github.com/markd3ng/Suntory/issues/15)) | Updated with this round's milestone; digest stays `REVIEW` — no numeric threshold is authorized |
| Project #3 | Batch A `Done` and closed (all ten findings fixed); Batches B–F `In Progress`, each carrying its own deferral register; register #15 `In Progress` |

Acceptance against [#1](https://github.com/markd3ng/Suntory/issues/1):

| Criterion | State |
| --- | --- |
| Coverage matrix complete, no silent omissions | Met by the audit snapshot `fbd97494`; this round adds no new subsystem. |
| Evidence statuses tied to command/SHA/retained output | Met — per-fix commands and merge SHAs in §B/§C; verdict provenance in §E. |
| Dynamic verification set executed | Met. The audit ran install, Astro/TypeScript/Svelte checks, Biome, manifest checks, all Node tests, Playwright (513/517 before the job timeout), build and `npm pack`. The consumer legs (tarball install, Source/Package Mode) are proven by CI [run 46133955695](https://github.com/markd3ng/Suntory/actions/runs/46133955695) on `main` at `11b78c149c8677d3b83ca0658edae8ffd440d2e1`: all 17 jobs green, `Shirones full package validation` included — per the Owner's 2026-11-28 clarification, actual CI evidence replaces a local duplicate. Per-fix runs are listed in §C. |
| Failures reported, not hidden | Met — pre-existing upstream Biome failure, missing upstream test file, and F-96 external blocker are reported rather than papered over. |
| Verdict declared | `AUDIT_COMPLETE` for the audit snapshot (with residual `NOT_VERIFIED` listed there); this remediation report is `REVIEW` until the Owner accepts the deferral mass. |
| No fixes authorized by the audit task itself | Met — remediation ran under the separate owner authorization. |
| Phase 2 handoff section | §H supplies it. |

The remediation of #9–#14 is disposed. What remains open is Owner acceptance of the 100 deferrals, the Gate ruling on the consumer-leg provenance, and upstream review of the eight ports, none of which this round can grant itself.
