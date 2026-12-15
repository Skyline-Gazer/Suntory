# Bounded maintenance, 15 December 2026

Remote heads fell from ten to six. Open PRs fell from five to three. The retained heads below show the snapshot immediately before this report. Only the archive advances to publish this record. Initial audit tip was ba53c0f67c9d1dc5ad707479d4783e9d91503cb9. Main and all Dependabot heads and PRs (#141, #151, #152) stayed unchanged. Routine upgrades remain deferred to Firefly 2.0 without waiving critical fixes or #154 runtime migration.

    86b5c9abcbdde0193e3471417b12a4ef5cf323fc	refs/heads/audit-and-analysis
    3a1d94490268b5d4647c6ff5297ad4f1798c9dce	refs/heads/dependabot-github_actions-github-actions-f61d1227a2
    53a92dffaea5b10c25604cfbf86c492c38f4bdc2	refs/heads/dependabot-npm_and_yarn-minor-updates-70be446ec1
    ddae2a8a6d1ec6e5b84b547df992f1edce9625f4	refs/heads/dependabot-npm_and_yarn-patch-updates-5255817363
    b6eec48002f4f186b0afa840c81d1a737a90c020	refs/heads/dev
    9df2a1a2ebe895c277ea267434476acff7758fd6	refs/heads/main

## Removed remote heads

- docs/archive-node24-baseline (e0977fd68ef81902a62806fef295f1549c1cbef2) merged as #163 aa51a81bc2e42593046f34d47b3e3fe6e9b06778.
- docs/require-remote-openspec-review-evidence (1c2aac56831c30b572abc8e765285747bcf22d19) merged as #164 b6eec48002f4f186b0afa840c81d1a737a90c020.

Both disappeared on GitHub after merge. Adjacent PR receipts record successful required checks and applicable reviews. Both resulting trees and parent pairs matched locally. The nonblocking #163 comment https://github.com/Skyline-Gazer/Suntory/pull/163#discussion_r4926690061 remains advisory about ruleset operator separation. The accepted design records the distinction. No accepted bytes were edited.

- verify/node24-negative-dev-b77f7d6f (#160) and verify/node24-negative-main-b77f7d6f (#161) were closed unmerged. See 50b7c61ee0955501f31d92c5061a0f2e5665eb34:docs/audit/node24-negative-controls-2026-12-15/receipts.json for heads, synthetic merges and failure evidence. GitHub receipt bytes and annotated pins were checked before deletion. Remote pins still resolved afterward.

- refs/tags/archive/attempt/node24-negative-dev-b77f7d6f/tested-merge-2026-12-15 → ca92c1b15ceb6decad0dd3c1f4a3e0ddc02f7910
- refs/tags/archive/attempt/node24-negative-dev-b77f7d6f/tip-2026-12-15 → 4a39d763f417f60519cab1a6400a1922de27cbbc
- refs/tags/archive/attempt/node24-negative-main-b77f7d6f/tested-merge-2026-12-15 → 929a086fca6456920b97b0ceeab7b44fa68b9c4e
- refs/tags/archive/attempt/node24-negative-main-b77f7d6f/tip-2026-12-15 → 1d5283bec15b588501dda3bdeed4f17d6b1c8ec9

## Local inventory

Three persistent worktrees and branches became one. Stashes and tracked edits stayed at zero. No unpublished branch commits. Retired suntory-archive-verify (docs/streamline-agent-contracts e5c5eac4dfdee109c900e0e47f1d423628e830f6) and align-node24-baseline (docs/archive-node24-baseline at #163 head) after ancestry and file checks. Removed approved generated Python bytecode and obsolete CodeGraph cache without backup. Standard worktree removal cleared ignored dependencies/build output. Pruned stale origin/chore/align-node24-baseline and origin/docs/archive-node24-baseline. Detached archive staging worktree excluded from persistent counts, pending removal after publication.

Canonical dev fast-forwarded from 599e1e37468e6d06ba908e3171834166ea23eec4. Nine untracked OpenSpec files matched #163 byte for byte and are now tracked. Canonical CodeGraph and six untracked #154 files remain local. External Node 24 scratch evidence retained.

## #154 reconciliation

Compared 846b1fe79fca6178ae8c4431265a37987e243bdd to b6eec48002f4f186b0afa840c81d1a737a90c020 (tree 12a1dcdfd74375906357e23fb3cd3f72faf45722). Only the nine OpenSpec paths and AGENTS.md changed. The synchronized node-runtime-compatibility spec hashes to fabf933400bb157f7ba7a7d0ff1bb85d7a88c3641386f16a056207184a84f6ab. Use this base and publish subsequent approval revisions under #164. Product and workflow inputs are unchanged. No qualification replay.

Revision 1 and independent review remain at c85992d3c5769a13de42dd68e141be72974fad22:docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/ with individual digests in the master index. All seven GitHub files matched the archive and all six local planning files matched their snapshot. REVISION_REQUIRED remains in force. No Apply or gate acceptance.
