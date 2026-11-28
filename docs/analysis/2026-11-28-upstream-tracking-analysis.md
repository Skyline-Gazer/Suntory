# Upstream Tracking — Selective Adoption Register

- **Status:** REVIEW (tracking design, seven active sources, first exact source mirror; no adoption approved)
- **Created:** 2026-11-28
- **Updated:** 2026-11-28
- **Baseline:** `923da07e4b897c3b0040c3647809bf9b6f302f09` (Suntory main)
- **Project:** [Suntory Development #3](https://github.com/users/markd3ng/projects/3)
- **Task:** [#15 — Upstream Tracking](https://github.com/markd3ng/Suntory/issues/15)
- **Related:** [Baseline Findings Triage](2026-11-28-baseline-findings-triage-analysis.md)

## 1. Purpose and boundaries

Suntory evolves according to its own product requirements. Track direct upstream and selected reference repositories without automatically synchronizing, cherry-picking, copying or adopting their changes. A new upstream commit, tag or release is a research signal, not authorization to change the product. Follow product AGENTS.md, rules/project-rules.md §13, license obligations and normal PR/CI/CodeRabbit gates.

## 2. Registry and initial observations

Verified using GitHub repository metadata, default-branch refs and current Suntory README/AGENTS.md at the baseline above. The observed HEAD is not necessarily reviewed or adopted.

| Source | Relationship | Branch | License (GitHub metadata) | Tracked scope |
| --- | --- | --- | --- | --- |
| [LyraVoid/Shirone](https://github.com/LyraVoid/Shirone) | Direct fork upstream | main | MIT | Source changes, fixes, security, releases, Astro/Svelte/Swup compatibility |
| [LyraVoid/Shirone-Content](https://github.com/LyraVoid/Shirone-Content) | Related content template | main | MIT | Content tree, configuration, migration, asset/data conventions |
| [yCENzh/shirones](https://github.com/yCENzh/shirones) | Actual external packaging/validation dependency | main | NOT_VERIFIED (no SPDX returned) | Build/pack, CLI, consumer validation, toolchain and F-96 |
| [saicaca/fuwari](https://github.com/saicaca/fuwari) | Historical source and reference | main | MIT | Shared defects, simpler architecture, relevant feature and engineering patterns |
| [matsuzaka-yuki/Mizuki](https://github.com/matsuzaka-yuki/Mizuki) | Active reference (parent LyraVoid/Mizuki archived) | master | Apache-2.0 | Content, theme configuration, UI, performance and engineering patterns |
| [CuteLeaf/Firefly](https://github.com/CuteLeaf/Firefly) | Active reference | master | MIT | Feature design, interactions, performance and engineering patterns |
| [markd3ng/KIRARI](https://github.com/markd3ng/KIRARI) | Active reference | main | MIT | Content architecture, package/deployment, caching, GitHub cards and engineering |

| Source | Latest observed (2026-11-28) | Last reviewed | Adopted / pinned baseline |
| --- | --- | --- | --- |
| Shirone | `2a91f32510384f7c26dfa5984ab47721a836ecf2` | NOT_VERIFIED (no comprehensive change review this setup) | Product source equivalent to observed revision; Suntory adds governance |
| Shirone-Content | `5460070fec4acd2c7b0de80b966941d55a88d0b8` | NOT_VERIFIED | No exact adoption revision established |
| shirones | `4a7fffb37c8acf384754c383d6e5ddee2dd7594c` | NOT_VERIFIED | `4291a59d63b3aa3e4b9a5e954c9b518598573724` (existing CI pin; different from observed head, relationship/diff not yet reviewed) |
| Fuwari | `6d39b0dec41282e7852e23e032998a5789abee28` | NOT_VERIFIED | Historical lineage, exact revision NOT_VERIFIED |
| Mizuki | `14da4262d8aa1d93dc8cff11705f14918ed7369f` | NOT_VERIFIED | No adoption established |
| Firefly | `5de25c40cf3778451107dd2508e869536dac27ad` | NOT_VERIFIED | No adoption established |
| KIRARI | `5700bcdeb965de87a1818d5d9aec6bf8e227523d` | NOT_VERIFIED | No adoption established |

All seven sources are active tracking subjects as directed by Owner. Reference status does not imply product dependency or automatic permission to copy implementations. Verify actual licenses/NOTICE and assets before redistribution or adoption.

## 3. Exact Git source tracking

Use separate `upstream/<source>` refs, not a single branch that merges unrelated source histories. Each mirror ref must equal the actual remote commit SHA and preserve original tree and ancestry. The registry records review/adoption decisions, not substitute source snapshots. No Suntory-specific commits, documentation, rebasing, or merge commits on mirror branches.

| Source | Desired mirror | Status |
| --- | --- | --- |
| Shirone | `upstream/shirone` | CREATED and verified at `2a91f32510384f7c26dfa5984ab47721a836ecf2` |
| Shirone-Content | `upstream/shirone-content` | Pending native Git fetch/push and safety review |
| shirones | `upstream/shirones` | Pending native Git fetch/push; license not verified, do not publicly mirror until redistribution allowed |
| Fuwari | `upstream/fuwari` | Pending native Git fetch/push and safety review |
| Mizuki | `upstream/mizuki` | Pending native Git fetch/push and safety review |
| Firefly | `upstream/firefly` | Pending native Git fetch/push and safety review |
| KIRARI | `upstream/kirari` | Pending native Git fetch/push and safety review |

For each source, use a named Git remote and explicit refspec for its default branch. Native Git must fetch foreign commit objects before pushing a branch to Suntory; the current GitHub connector can create refs to existing objects but has no general cross-repository Git object transfer. Never synthesize a commit or point at Suntory main and label it as an upstream mirror. If public mirror rights or safe workflow execution cannot be established, retain source via local remote-tracking refs and exact upstream permalink, record remote mirror BLOCKED, and do not push it.

Before publishing any external source branch, verify license/NOTICE and redistribution constraints, including bundled assets; inspect source workflow triggers and repository Actions/deployment integration for unintended execution. Branch updates must be fast-forward only by default; stop on upstream history rewrite and review divergence. Do not modify mirrored files to make checks pass. Keep workflows/deploys on product refs only, using repository-level controls if necessary. Do not fetch or push all tags or all branches. No automatic merges into main. Do not delete inherited branches as part of this task.

Use source mirror refs for reproducible git log/diff and targeted source inspection. Reviewed cursors advance only after inspecting changes; adopted revisions/individual commits advance only after validated PR integration. Observe actual current upstream head separately when a mirror is blocked or stale.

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
| None reviewed in this setup | — | — | — | — | — |

Do not create one issue per upstream commit. Use existing batch or architecture issue for applicable fixes; create a focused issue only for actionable work without a suitable owner. Ordinary dependency updates remain with Dependabot and existing dependency governance. Store detailed research and evidence on audit-and-analysis, linked here when necessary. Maintain this one registry rather than duplicating state in several systems.

## 6. Incoming and outgoing contribution linkage

Current batch issues #9–#14 use normal PR reviews and upstream contribution. Record upstream PR, source commit, local PR/merge SHA and adoption disposition in the existing triage/contribution register; do not recreate a locally merged fix after upstream accepts it. Upstream acceptance is not automatic permission to merge the whole source branch. For security-sensitive fixes, follow coordinated disclosure; no public sensitive reproduction data.

## 7. Remaining

- Link #15 to existing Project #3; connector does not provide Projects V2 mutations.
- Review the actual pinned-to-observed shirones diff and F-96 relevance; do not infer the latest revision fixes it.
- Determine initial last-reviewed cursors from actual change review, not observed metadata alone.
- Complete exact source mirror setup for the six remaining active sources using native Git, subject to license and workflow safety; report actual refs and SHA equality.
- Evaluate a read-only scheduled GitHub Actions report only after the manual workflow is proven; if adopted, it should update a digest or open a review PR, never auto-merge source.
- Direct Shirone mirror ref was created; no product source changes, tests, other mirror pushes, automation, release or deployment performed in this setup.
