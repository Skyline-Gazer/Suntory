# Upstream Tracking — Selective Adoption Register

- **Status:** REVIEW — revised dual-source strategy pending PoC and owner base decision; existing tracking remains active.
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
| [LyraVoid/Shirone](https://github.com/LyraVoid/Shirone) | Direct fork upstream | main | MIT | Source changes, fixes, security, releases, Astro/Svelte/Swup compatibility |
| [LyraVoid/Shirone-Content](https://github.com/LyraVoid/Shirone-Content) | Related content template | main | MIT | Content tree, configuration, migration, asset/data conventions |
| [yCENzh/shirones](https://github.com/yCENzh/shirones) | Actual external packaging/validation dependency | main | No redistribution grant found in tracked history | Build/pack, CLI, consumer validation, toolchain and F-96 |
| [saicaca/fuwari](https://github.com/saicaca/fuwari) | Historical source and reference | main | MIT | Shared defects, simpler architecture, relevant feature and engineering patterns |
| [matsuzaka-yuki/Mizuki](https://github.com/matsuzaka-yuki/Mizuki) | Active reference (parent LyraVoid/Mizuki archived) | master | Apache-2.0, `LICENSE.MIT`, and `THIRD_PARTY_NOTICES.md` | Content, theme configuration, UI, performance and engineering patterns |
| [CuteLeaf/Firefly](https://github.com/CuteLeaf/Firefly) | Active reference | master | MIT | Feature design, interactions, performance and engineering patterns |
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
| Firefly | `refs/remotes/firefly/master` | `upstream/firefly` | Absent (not required) | Historical publication concern: README attributes some artwork to miHoYo. Redistribution rights for that artwork and deployment settings remain unverified |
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

Do not create one issue per upstream commit. Use existing batch or architecture issue for applicable fixes; create a focused issue only for actionable work without a suitable owner. Ordinary dependency updates remain with Dependabot and existing dependency governance. Store detailed research and evidence on audit-and-analysis, linked here when necessary. Maintain this one registry rather than duplicating state in several systems.

## 6. Incoming and outgoing contribution linkage

Current batch issues #9–#14 use normal PR reviews and upstream contribution. Record upstream PR, source commit, local PR/merge SHA and adoption disposition in the existing triage/contribution register; do not recreate a locally merged fix after upstream accepts it. Upstream acceptance is not automatic permission to merge the whole source branch. For security-sensitive fixes, follow coordinated disclosure; no public sensitive reproduction data.

## 7. Remaining

- Keep #15 open as the tracker. No further mirror expansion or blanket media-rights review is required for this bugfix phase. Check redistribution and execution controls only for a proposed actual publication.
- Review reference-source changes when an owned remediation or research task needs them. Record the inspected range and decision in this register.
- **Automation proposal (REVIEW).** Revisit when manual tracking demonstrates recurring maintenance cost and Owner authorizes it. Use a single job from the default branch with `contents: read` and no secrets. On a weekly schedule or manual dispatch, query default-branch commits, tags and releases for the seven sources. Compare against the recorded reviewed SHA for each source. Match commit and PR URLs and equivalent changes against this register, triage owners and outgoing PRs. Emit one job summary with changed ranges, matches and unmatched candidates. Exit successfully on no change and create zero issues. A human reviews the digest and updates the register through the existing process.
