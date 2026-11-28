# Upstream Tracking — Selective Adoption Register

- **Status:** REVIEW — dual-source strategy verified by the 2026-11-28 Track C native Git read-back; `upstream/firefly` publication deferred with recorded reasons (Section 8); owner base decision remains gated on #35 and #36.
- **Created:** 2026-11-28
- **Updated:** 2026-11-28
- **Baseline:** `923da07e4b897c3b0040c3647809bf9b6f302f09` (Suntory main)
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Task:** [#15 — Upstream Tracking](https://github.com/markd3ng/Suntory/issues/15)
- **Related:** [Baseline Findings Triage](2026-11-28-baseline-findings-triage-analysis.md)
- **Evidence:** [Git refs, mirror safety and F-96](../evidence/2026-11-28-upstream-tracking/README.md)

## Current direction (2026-11-28) — Firefly candidate, dual-source strategy

This direction supersedes the earlier Shirone-only product-base assumption; the original observations and contribution history below remain historical evidence. Firefly is the preferred candidate product/presentation upstream, not yet the approved base. Shirone remains the actual ancestor of current Suntory main and the proposed future Theme Integration/Component Override technical upstream. The five other sources remain tracked references/dependencies. Retain upstream/shirone; plan an exact upstream/firefly mirror using native Git, only publish after checking applicable redistribution and execution safety. Existing local Firefly remote tracking suffices if publication cannot be safely completed. No other public mirrors required.

Three parallel research tracks now run independently of current Shirone Bugfix (#1, #10–#14): [#35 Firefly Full Audit](https://github.com/markd3ng/Suntory/issues/35), [#36 Integration Research & PoC](https://github.com/markd3ng/Suntory/issues/36) (reuses R1–R6 #2–#7), and [#15 Upstream Strategy](https://github.com/markd3ng/Suntory/issues/15). Review results before approving the base, trim list or implementation. Subsequent order: Firefly Trim Down -> integration into Suntory -> integrated bugfix/stabilization -> Feature Test (including Shirone #191) -> deployment/upgrade -> product acceptance. No main switch, release or deployment authorized by this planning change.

Plan independent reviewed cursors and per-port provenance for both primary sources; route contributions to the originating project. Record CORE/OPTIONAL/REMOVE/REPLACE/EVALUATE boundaries and reject reintroduction of deliberately removed features. Maintain one existing register; no extra governance system or automated merges. Agent C owns GitHub Project #3 reconciliation and Git migration strategy (preserve both actual ancestry and existing work where feasible; no force-push). Read-only digest is a proposal, not authorized automation.

## 1. Purpose and boundaries

Suntory evolves according to its own product requirements. Track direct upstream and selected reference repositories without automatically synchronizing, cherry-picking, copying or adopting their changes. A new upstream commit, tag or release is a research signal, not authorization to change the product. Follow product AGENTS.md, rules/project-rules.md §13, license obligations and normal PR/CI/CodeRabbit gates.

## 2. Registry and initial observations

GitHub confirmed repository identity. Native Git confirmed that each source's symbolic `HEAD`, default-branch tip and local remote-tracking commit agree. The [ref evidence](../evidence/2026-11-28-upstream-tracking/metrics/git-refs.tsv) includes full tree IDs.

| Source | Relationship | Branch | License inspection at the observed revision | Tracked scope |
| --- | --- | --- | --- | --- |
| [LyraVoid/Shirone](https://github.com/LyraVoid/Shirone) | Actual Git ancestor of Suntory; future Theme Integration / override technical upstream | main | MIT | Source changes, fixes, security, releases, Astro/Svelte/Swup compatibility |
| [LyraVoid/Shirone-Content](https://github.com/LyraVoid/Shirone-Content) | Related content template | main | MIT | Content tree, configuration, migration, asset/data conventions |
| [yCENzh/shirones](https://github.com/yCENzh/shirones) | Actual external packaging/validation dependency | main | No redistribution grant found in tracked history | Build/pack, CLI, consumer validation, toolchain and F-96 |
| [saicaca/fuwari](https://github.com/saicaca/fuwari) | Historical source and reference | main | MIT | Shared defects, simpler architecture, relevant feature and engineering patterns |
| [matsuzaka-yuki/Mizuki](https://github.com/matsuzaka-yuki/Mizuki) | Active reference (parent LyraVoid/Mizuki archived) | master | Apache-2.0, `LICENSE.MIT`, and `THIRD_PARTY_NOTICES.md` | Content, theme configuration, UI, performance and engineering patterns |
| [CuteLeaf/Firefly](https://github.com/CuteLeaf/Firefly) | Preferred candidate product/source/UI upstream; base not yet approved | master | MIT (root). Tree includes artwork attributed to miHoYo in README; that grant is not established | Product/presentation review, feature design, interactions, performance and engineering patterns |
| [markd3ng/KIRARI](https://github.com/markd3ng/KIRARI) | Active reference | main | MIT | Content architecture, package/deployment, caching, GitHub cards and engineering |

| Source | Observed default-branch revision (2026-11-28) | Reviewed revision and last review | Adopted / pinned baseline | Pending changes |
| --- | --- | --- | --- | --- |
| Shirone | [`2a91f32510384f7c26dfa5984ab47721a836ecf2`](https://github.com/LyraVoid/Shirone/commit/2a91f32510384f7c26dfa5984ab47721a836ecf2) | `2a91f32510384f7c26dfa5984ab47721a836ecf2`, 2026-11-28. Suntory delta and #13 workflow paths only | Product source equivalent at the baseline. Suntory adds governance | Recheck relevant upstream ranges with #9–#14 |
| Shirone-Content | [`5460070fec4acd2c7b0de80b966941d55a88d0b8`](https://github.com/LyraVoid/Shirone-Content/commit/5460070fec4acd2c7b0de80b966941d55a88d0b8) | NOT_VERIFIED | No exact adoption revision established | Template changes relevant to #4 and #5 |
| shirones | [`4a7fffb37c8acf384754c383d6e5ddee2dd7594c`](https://github.com/yCENzh/shirones/commit/4a7fffb37c8acf384754c383d6e5ddee2dd7594c) | `4a7fffb37c8acf384754c383d6e5ddee2dd7594c`, 2026-11-28. Pin-to-HEAD delta and F-96 startup only | `4291a59d63b3aa3e4b9a5e954c9b518598573724` (current CI pin) | F-96 external fix under #12 and R4 #5 |
| Fuwari | [`6d39b0dec41282e7852e23e032998a5789abee28`](https://github.com/saicaca/fuwari/commit/6d39b0dec41282e7852e23e032998a5789abee28) | NOT_VERIFIED | Historical lineage, exact revision NOT_VERIFIED | Shared fixes on demand |
| Mizuki | [`14da4262d8aa1d93dc8cff11705f14918ed7369f`](https://github.com/matsuzaka-yuki/Mizuki/commit/14da4262d8aa1d93dc8cff11705f14918ed7369f) | NOT_VERIFIED | No adoption established | Relevant content, configuration and performance changes on demand |
| Firefly | [`5de25c40cf3778451107dd2508e869536dac27ad`](https://github.com/CuteLeaf/Firefly/commit/5de25c40cf3778451107dd2508e869536dac27ad) | NOT_VERIFIED | No adoption established | Relevant interaction and engineering changes on demand |
| KIRARI | [`5700bcdeb965de87a1818d5d9aec6bf8e227523d`](https://github.com/markd3ng/KIRARI/commit/5700bcdeb965de87a1818d5d9aec6bf8e227523d) | NOT_VERIFIED | No adoption established | Relevant content architecture and package validation changes on demand |

All seven sources are active tracking subjects as directed by Owner. Reference status does not imply product dependency or automatic permission to copy implementations. Verify actual licenses/NOTICE and assets before redistribution or adoption.

## 3. Exact Git source tracking

Keep `upstream/shirone` as an exact mirror of the direct upstream. The other six sources use named Git remotes, exact source commits and upstream permalinks; public mirror branches are optional, not acceptance criteria. Independent forks may be used for contributions. The table below retains the original observed refs and historical publication concerns, not current blockers.
| Source | Local remote-tracking ref | Suntory mirror branch | Mirrored revision | Publication decision |
| --- | --- | --- | --- | --- |
| Shirone | `refs/remotes/shirone/main` | `upstream/shirone` | `2a91f32510384f7c26dfa5984ab47721a836ecf2` | Existing branch. Live source, local and destination commit/tree match |
| Shirone-Content | `refs/remotes/shirone-content/main` | `upstream/shirone-content` | Absent (not required) | Historical publication concern: Deployment settings and bundled media rights unverified |
| shirones | `refs/remotes/shirones/main` | `upstream/shirones` | Absent (not required) | Historical publication concern: No redistribution grant found in tracked history. Deployment settings unverified |
| Fuwari | `refs/remotes/fuwari/main` | `upstream/fuwari` | Absent (not required) | Historical publication concern: Deployment settings unverified. Demo asset history not cleared |
| Mizuki | `refs/remotes/mizuki/master` | `upstream/mizuki` | Absent (not required) | Historical publication concern: Media rights and deployment settings unverified. Manual workflow requests `contents: write` |
| Firefly | `refs/remotes/firefly/master` | `upstream/firefly` | Absent — DEFER_PUBLICATION (2026-11-28 Track C, Section 8) | Reinspected 2026-11-28: root MIT grants code redistribution, but the exact upstream tree also carries miHoYo-attributed artwork with no established grant, Firefly's own `deploy.yml` (push filter `master` plus `workflow_dispatch`, `pages: write`) and `vercel.json`/`wrangler.jsonc` while the third-party Git-integration gate in the evidence README is still NOT_VERIFIED. Native remote tracking is sufficient and non-blocking; revisit publication after #35 asset findings and owner confirmation of provider branch controls |
| KIRARI | `refs/remotes/kirari/main` | `upstream/kirari` | Absent (not required) | Historical publication concern: Bundled media rights and deployment settings unverified. `.ads` gitlink tracked without fetching the submodule |

For each source, use a named Git remote and explicit default-branch refspec. Fetch when reviewing a relevant fix; record exact source SHA. No public mirror is needed for reference tracking. If a future actual redistribution is proposed, check license/NOTICE, assets and execution safety for that specific action. Never synthesize a mirror or merge unrelated source histories.

Current priority is bugfix: verify, fix, test, open a Suntory PR, pass required CI and final-head CodeRabbit review, resolve actionable threads and merge locally; submit a focused upstream PR for shared defects. Upstream review is asynchronous and does not block local work. No publication or deployment authorized.

Use local remote-tracking refs or the direct-upstream mirror for reproducible git log/diff and targeted source inspection. Reviewed cursors advance only after inspecting changes; adopted revisions/individual commits advance only after validated PR integration. Observe actual current upstream head separately when a mirror is blocked or stale.

## 4. Tracking lifecycle

Suggested cadence: weekly and before major integration/release/architecture review; during current remediation check upstream before each shared fix or contribution. No scheduled job has been created.

1. Fetch actual default-branch HEAD, release/tag metadata and relevant commit/PR history. Compare against the last reviewed revision, not just the newest release. Check ancestry before selecting a comparison range; if history diverged, establish a merge base and record the limitation. For reference projects, review only tracked capabilities and relevant paths.
2. Classify changes: security, correctness, compatibility, feature, architecture, engineering, documentation or irrelevant. For an adopted source, record candidate changes and affected files/functions; for reference sources, record design evidence rather than proposing a merge.
3. Compare to Suntory current HEAD, existing issues, all audit Finding IDs, R1–R6, and existing outgoing upstream PRs. Check for equivalent behavior or duplicate patches.
4. Decide ADOPT_CANDIDATE, EVALUATE, SKIP, DEFER, ALREADY_PRESENT, or BLOCKED_WITH_EVIDENCE. Record why, risks, exact source revision/PR and local task (if actionable). An upstream bug fix may be evaluated promptly without starting Phase 2. Product decisions need Owner approval.
5. Advance reviewed cursor only for the actually inspected range; preserve pending candidates and prior decisions. Advance adopted/pinned revision only after actual validated integration. Selectively adopted commits may not form a contiguous upstream range; record their individual provenance.
6. Implement only authorized changes in isolated product branches. Validate affected source/package modes, regression tests, CI and CodeRabbit on final HEAD; merge only under existing authorization. No automatic source merge, dependency pin update, publication or deployment.

## 5. Change record (append as meaningful changes are reviewed)

| Source / exact SHA or PR | Change summary | Relevance / Finding IDs | Decision and rationale | Local issue / PR | Validation / provenance |
| --- | --- | --- | --- | --- | --- | --- |
| `LyraVoid/Shirone` `2a91f325…` → Suntory `923da07e…` | Suntory is one commit ahead and zero behind. Only `AGENTS.md` and `rules/project-rules.md` differ | #13 Stage 0 (F-31, F-32, F-33) | `ALREADY_PRESENT` for current upstream product source. Governance delta only | [#13](https://github.com/markd3ng/Suntory/issues/13). Local fix PR and merge SHA pending | Native Git ancestry and tree diff |
| `yCENzh/shirones` `4291a59d…` → `4a7fffb3…`, [#12](https://github.com/yCENzh/shirones/pull/12), [#13](https://github.com/yCENzh/shirones/pull/13) | Two commits ahead, zero behind. Identical tree and validator | F-96, R4 | `EXTERNAL`. Startup failure reproduced in agent mode. Foreground control serves HTTP successfully | [#12](https://github.com/markd3ng/Suntory/issues/12), [R4 #5](https://github.com/markd3ng/Suntory/issues/5). Fix PR and merge SHA pending | [Static and runtime evidence](../evidence/2026-11-28-upstream-tracking/README.md#f-96) |
| `CuteLeaf/Firefly` `5de25c40cf3778451107dd2508e869536dac27ad` | Observed default-branch tip (master). `merge-base` against `shirone/main`, `fuwari/main` and Suntory `main` is empty: Firefly carries no shared Git ancestry despite its fuwari-derived copyright header | #35 audit, #36 PoC, base decision | `DEFER` — no product adoption yet; tracked as primary candidate with an independent reviewed cursor; mirror publication deferred (Section 8) | [#35](https://github.com/markd3ng/Suntory/issues/35), [#36](https://github.com/markd3ng/Suntory/issues/36) | Native Git fetch, `ls-remote --symref` and `merge-base` checks, 2026-11-28 Track C pass |

Do not create one issue per upstream commit. Use existing batch or architecture issue for applicable fixes; create a focused issue only for actionable work without a suitable owner. Ordinary dependency updates remain with Dependabot and existing dependency governance. Store detailed research and evidence on audit-and-analysis, linked here when necessary. Maintain this one registry rather than duplicating state in several systems.

## 6. Incoming and outgoing contribution linkage

Current batch issues #9–#14 use normal PR reviews and upstream contribution. Record upstream PR, source commit, local PR/merge SHA and adoption disposition in the existing triage/contribution register; do not recreate a locally merged fix after upstream accepts it. Upstream acceptance is not automatic permission to merge the whole source branch. For security-sensitive fixes, follow coordinated disclosure; no public sensitive reproduction data.

## 7. Remaining

- Keep #15 open as the tracker. No further mirror expansion or blanket media-rights review is required for this bugfix phase. Check redistribution and execution controls only for a proposed actual publication.
- Review reference-source changes when an owned remediation or research task needs them. Record the inspected range and decision in this register.
- **Automation proposal (REVIEW).** Revisit when manual tracking demonstrates recurring maintenance cost and Owner authorizes it. Use a single job from the default branch with `contents: read` and no secrets. On a weekly schedule or manual dispatch, query default-branch commits, tags and releases for the seven sources. Compare against the recorded reviewed SHA for each source. Match commit and PR URLs and equivalent changes against this register, triage owners and outgoing PRs. Emit one job summary with changed ranges, matches and unmatched candidates. Exit successfully on no change and create zero issues. A human reviews the digest and updates the register through the existing process.

## 8. Track C — dual-source execution record (2026-11-28)

### 8.1 Git read-back verification

All seven source remotes were fetched and `HEAD` symrefs resolved. Every symbolic `HEAD`, default-branch tip and local remote-tracking SHA matched this pass: `firefly/master 5de25c40`, `shirone/main 2a91f325`, `shirone-content/main 5460070f`, `shirones/main 4a7fffb3`, `fuwari/main 6d39b0de`, `mizuki/master 14da4262`, `kirari/main 5700bcde`. `upstream/shirone` on origin still equals `2a91f325`. Observed product state: Suntory `origin/main 269ecb44` (baseline remediation PRs merged past the `923da07e` register baseline); the eight Shirone ports [#193–#200](https://github.com/LyraVoid/Shirone/pulls) remain OPEN and MERGEABLE, pending maintainer review only.

Ancestry facts relevant to migration: `shirone/main` and `fuwari/main` share merge-base `9b68fd1b86ecab0ce32e6e042945c470e06e394d`; Firefly shares no merge-base with Shirone, Fuwari or Suntory. Any unified Firefly graph therefore requires an explicit unrelated-history join or provenance trailers — there is no silent common ancestor.

### 8.2 upstream/firefly mirror decision

`DEFER_PUBLICATION`, native remote tracking retained (allowed by Owner policy; non-blocking for other tracks). Specific reasons: (1) the exact tree republishes miHoYo-attributed artwork whose redistribution grant is not established — MIT covers only the code copyright lines; (2) the mirror commits carry Firefly's `deploy.yml` (`pages: write`, push filter `master` plus `workflow_dispatch`); a branch named `upstream/firefly` never matches the push filter, but manual dispatch against that ref inside markd3ng/Suntory stays possible until the third-party Git-integration gate (Vercel/Cloudflare, NOT_VERIFIED in the evidence README) is cleared; (3) `vercel.json`/`wrangler.jsonc` in the tree signal deployment-integration expectations. Preconditions to revisit: #35 asset/license findings, owner confirmation that no external integration builds `upstream/*`, and Pages/dispatch posture recorded. No mirror was created this round; `upstream/shirone` is retained unchanged.

### 8.3 Base migration strategy (planning only, no switch executed)

Option A — normal PR migration on current Suntory history (default recommendation during PoC). Cut `integration/firefly-*` branches from current `main`; bring Firefly content through selective ports: clean single-purpose commits use `git cherry-pick -x` from the fetched `firefly` remote (objects exist locally despite unrelated history; the `-x` trailer records the true source SHA), mixed ports are transplanted as minimal equivalent patches with `Adopted-from: CuteLeaf/Firefly <sha>` provenance. Preserves every current bugfix linearly, fabricates no ancestry, is reviewable per commit, rolls back with a normal revert, needs no force-push, and matches the selective-adoption rule against wholesale absorption of mixed commits.

Option B — ancestry-preserving candidate integration branch (only if the owner approves wholesale base adoption after #35/#36). Create a PR branch merging `firefly/master` into an integration branch cut from `main` with `git merge --allow-unrelated-histories`: one join commit, both real ancestries retained in the graph, no graft or history rewrite, no force-push, the full fix history preserved as one merge parent. After the join, subsequent Firefly updates merge normally with a real common ancestor. Cost: a single very large reviewable diff and permanent dual-root history; it conflicts with mixed-commit selective adoption unless the owner accepts the whole tip tree first.

Rejected: rewriting Suntory `main` onto Firefly or synthesizing a fake merge-base (falsifies ancestry, rewrites history); silent whole-branch merge during the tracking phase (the Section 3 rule governs tracking/mirror maintenance, not a later owner-approved Option B integration PR). Both surviving options satisfy: no bugfix loss, no fabricated ancestry, traceable Firefly and Shirone origins, normal PR + CI + final-head CodeRabbit gates, revertability, no forced rewrite of `main`.

### 8.4 Dual-source selective adoption cursors

Firefly and Shirone each keep independent Observed / Reviewed / Adopted cursors per Section 2 and the Section 4 lifecycle; a cursor advances only for the actually inspected range. Categories: `ADOPT` (cherry-pick `-x` or minimal equivalent port with provenance), `EVALUATE`, `SKIP`, `DEFER`, `ALREADY_PRESENT` (plus `EXTERNAL` / `BLOCKED_WITH_EVIDENCE` already in use). Mixed commits that bundle kept features with trimmed features are never absorbed whole — the applicable hunk is extracted and recorded as an adapted port with source attribution; presenting upstream-derived implementations as original Suntory work is prohibited. Adopted-commit rows append to Section 5.

### 8.5 Trim-down compatibility and anti-regression

Track A owns the single Firefly feature inventory; this register records only the per-feature boundary decision `CORE / OPTIONAL / REMOVE / REPLACE / EVALUATE` with a link, never a duplicate list. After an approved trim: upstream review skips changes that touch only removed surfaces, but changes in shared files (config schema, build pipeline, routing, dependencies) are still screened for security and correctness fixes. Reintroduction prevention reuses existing gates instead of a new framework: PR review must show the diff introduces no removed route, runtime, dependency, asset or config surface; `pnpm.cmd check:manifest` and `check:package-manifest` guard package/marker drift; targeted `tests/site/*.spec.ts` regressions (including `a11y.spec.ts`) are the executable boundary; a `REMOVE` entry may change state only through a normal owner-approved PR recorded in Section 5. No removal list was decided this round.

### 8.6 Contribution routing

Firefly-native bug → PR to `CuteLeaf/Firefly` (fork `markd3ng/Firefly` when first needed; none exists; 2026-11-28 check: no prior Suntory-authored Firefly PR, so no duplicates; note community PRs such as #735/#736 when overlap-checking before filing). Shirone integration bug → PR to `LyraVoid/Shirone` via `shirone-fork`; ports #193–#200 stay open and must not be resubmitted — current Shirone bugfix batches #10–#14 keep their existing flow. Shared bug found primarily in another source → that source's repository (F-96 stays external via yCENzh/shirones#14). Suntory-only bug → Suntory PR with CI + CodeRabbit final-head review + merge. Maintainers control upstream merges; upstream latency never blocks the local merge.

### 8.7 Read-only digest workflow — still deferred

The Track C manual pass took roughly one minute of command wall-time (parallel fetches ~27 s plus read-backs) across seven remotes and GitHub metadata; two review rounds show no recurring maintenance cost. The Section 7 proposal (weekly/manual, `contents: read`, summary-only, zero issues, no auto-merge) remains `REVIEW` and uncreated; promote it only if digest-scale manual effort demonstrably recurs or the owner authorizes it.

### 8.8 Roadmap alignment and Project #3

Parallel now: Shirone baseline bugfix (#1, #10–#14), Firefly full audit (#35), integration research & PoC (#36, reusing R1–R6 #2–#7), dual-source upstream strategy (#15). Ordered follow-ups after combined review and owner base confirmation: Firefly feature inventory adjudication → Firefly trim down → integration into Suntory (Section 8.3) → integrated bugfix & stabilization → feature test (including Shirone #191) → deployment & upgrade experience → product acceptance & release. Later stages intentionally carry no premature Issues. Project #3 reconciliation performed this pass: added #35 and #36 as items and set both `In Progress` (their agents are dispatched concurrently with this track); #15 remains `In Progress` and open; #1 and #10–#14 keep their real `In Progress` states and stay open; #8 and #9 remain `Done` reflecting closed issues; #2–#7 remain project members understood as research inputs feeding #36. Remote read-back confirmed 17 items with those statuses. The superseded Shirone-only product-base assumption stays visible in Sections 2–3 as historical evidence rather than being rewritten.
