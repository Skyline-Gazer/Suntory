# Upstream Tracking — Selective Adoption Register

- **Status:** REVIEW (tracking design and initial observed revisions; no adoption approved)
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

| Source | Latest observed (2026-11-28) | Last reviewed | Adopted / pinned baseline |
| --- | --- | --- | --- |
| Shirone | `2a91f32510384f7c26dfa5984ab47721a836ecf2` | NOT_VERIFIED (no comprehensive change review this setup) | Product source equivalent to observed revision; Suntory adds governance |
| Shirone-Content | `5460070fec4acd2c7b0de80b966941d55a88d0b8` | NOT_VERIFIED | No exact adoption revision established |
| shirones | `4a7fffb37c8acf384754c383d6e5ddee2dd7594c` | NOT_VERIFIED | `4291a59d63b3aa3e4b9a5e954c9b518598573724` (existing CI pin; different from observed head, relationship/diff not yet reviewed) |
| Fuwari | `6d39b0dec41282e7852e23e032998a5789abee28` | NOT_VERIFIED | Historical lineage, exact revision NOT_VERIFIED |

Potential references (not yet active): other Astro blog themes such as Mizuki, Firefly, Kirari; first verify exact repository identity, license, specific capability and product relevance. Do not assume a project is used just because it is being considered. Track only repositories with a concrete reason.

## 3. Tracking lifecycle

Suggested cadence: weekly and before major integration/release/architecture review; during current remediation check upstream before each shared fix or contribution. No scheduled job has been created.

1. Fetch actual default-branch HEAD, release/tag metadata and relevant commit/PR history. Compare against the last reviewed revision, not just the newest release. Check ancestry before selecting a comparison range; if history diverged, establish a merge base and record the limitation. For reference projects, review only tracked capabilities and relevant paths.
2. Classify changes: security, correctness, compatibility, feature, architecture, engineering, documentation or irrelevant. For an adopted source, record candidate changes and affected files/functions; for reference sources, record design evidence rather than proposing a merge.
3. Compare to Suntory current HEAD, existing issues, all audit Finding IDs, R1–R6, and existing outgoing upstream PRs. Check for equivalent behavior or duplicate patches.
4. Decide ADOPT_CANDIDATE, EVALUATE, SKIP, DEFER, ALREADY_PRESENT, or BLOCKED_WITH_EVIDENCE. Record why, risks, exact source revision/PR and local task (if actionable). An upstream bug fix may be evaluated promptly without starting Phase 2. Product decisions need Owner approval.
5. Advance reviewed cursor only for the actually inspected range; preserve pending candidates and prior decisions. Advance adopted/pinned revision only after actual validated integration. Selectively adopted commits may not form a contiguous upstream range; record their individual provenance.
6. Implement only authorized changes in isolated product branches. Validate affected source/package modes, regression tests, CI and CodeRabbit on final HEAD; merge only under existing authorization. No automatic source merge, dependency pin update, publication or deployment.

## 4. Change record (append as meaningful changes are reviewed)

| Source / exact SHA or PR | Change summary | Relevance / Finding IDs | Decision and rationale | Local issue / PR | Validation / provenance |
| --- | --- | --- | --- | --- | --- | --- |
| None reviewed in this setup | — | — | — | — | — |

Do not create one issue per upstream commit. Use existing batch or architecture issue for applicable fixes; create a focused issue only for actionable work without a suitable owner. Ordinary dependency updates remain with Dependabot and existing dependency governance. Store detailed research and evidence on audit-and-analysis, linked here when necessary. Maintain this one registry rather than duplicating state in several systems.

## 5. Incoming and outgoing contribution linkage

Current batch issues #9–#14 use normal PR reviews and upstream contribution. Record upstream PR, source commit, local PR/merge SHA and adoption disposition in the existing triage/contribution register; do not recreate a locally merged fix after upstream accepts it. Upstream acceptance is not automatic permission to merge the whole source branch. For security-sensitive fixes, follow coordinated disclosure; no public sensitive reproduction data.

## 6. Remaining

- Link #15 to existing Project #3; connector does not provide Projects V2 mutations.
- Review the actual pinned-to-observed shirones diff and F-96 relevance; do not infer the latest revision fixes it.
- Determine initial last-reviewed cursors from actual change review, not observed metadata alone.
- Assess candidate reference projects when product needs justify them.
- Evaluate a read-only scheduled GitHub Actions report only after the manual workflow is proven; if adopted, it should update a digest or open a review PR, never auto-merge source.
- No source changes, tests, upstream sync, automation, release or deployment performed in this setup.
