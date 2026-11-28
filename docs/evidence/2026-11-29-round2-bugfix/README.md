# Round 2 Bugfix — Evidence Bundle (2026-11-29)

Owner directive: fix the 100 `DEFERRED_WITH_ISSUE` findings from the baseline audit
directly, one PR per module stream, with regression tests, merged only after CI green +
CodeRabbit review with all threads resolved; port shared defects upstream without
duplicating open PRs; defer only contract/external items.

Result: **92 fixed via 11 merged Suntory PRs, 8 deferred with recorded reasons,
56 findings ported upstream in 7 PRs** (`LyraVoid/Shirone#201–#207`).
Narrative: `docs/analysis/2026-11-29-round2-final-report.md`.

## Contents

| Path | What it proves |
|---|---|
| `logs/gate-<pr>[a-z].log` | One file per gate run: `gh pr checks --watch` transcript, then readback of head SHA / state / mergeable / unresolved thread count, then `gh pr merge --merge --match-head-commit` output. Suffix letters = retry rounds after fix pushes or transient GraphQL errors. Terminal lines are `MERGED`, `CHECKS_FAILED`, `NOT_MERGEABLE`, or `UNRESOLVED_THREADS`. |
| `logs/final-verify.log` | Final-head four-gate run on `main @ 443ab39f` (type-check exit 0 with only the 4 documented `TS9013`; biome exit 0). |
| `logs/node-test.log` | Full serial Node suite on `main @ 443ab39f`: 1052 tests / 1051 pass / 0 fail / 1 skipped / 0 cancelled. |
| `outcomes/<batch>.md`, `outcomes/comment-<batch>.md` | Per-issue outcome tables (source of truth for F→PR→SHA), normalized from `/tmp/deferred100.tsv` BATCH column; `comment-*` are the bodies posted to issues #10–#14. |
| `ports/upstream-ports.md` | Port ledger: group → upstream PR → findings ported → findings skipped with per-file dedupe reasoning against `shirone#193–#200`; verification bar and not-runnable checks per PR. |

## Key external evidence

- Suntory merges: #25 `6dc10bdb`, #26 `308a000e`, #27 `2fb3d480`, #28 `269ecb44`,
  #29 `77863d40`, #30 `52185944`, #31 `db67150f`, #33 `5ffa99ba`, #32 `443ab39f`,
  #34 `0ac3487d`, #37 `c33c2abd` (all on `main`, `gh pr view --json mergeCommit`).
- #33 failure forensics: run `46165840408` attempts 1+2 failed identically on
  Style shard 2 (`toHaveCount` Expected 37 / Received 19, job 141045808875) →
  deterministic defect per flake policy; root cause was a quoted fence alternation
  regex introduced in `156b6850`, fixed in `a62f4345` (derivation, not assertion).
- Upstream: `LyraVoid/Shirone#201–#207` open, fork-based off `2a91f325`, zero file
  overlap with #193–#200 and among each other; #207 head `1cdbab13`.

## Attribution note

`docs/audits/2026-11-28-baseline-quality-audit.md` remains the round-1 register
(126 findings). The Stage 0 run re-attribution fix landed in `b285c22b`
(`docs/analysis/2026-11-28-baseline-remediation-report.md` + correction comment on
Suntory issue #1); this bundle supersedes the earlier run citations.

## Reproduction

Gate contract used for every merge (rerunnable):

```sh
gh pr checks <N> --repo markd3ng/Suntory --watch
gh pr view <N> --repo markd3ng/Suntory --json headRefOid,state,mergeable
gh api graphql  # unresolved reviewThreads → unresolved count must be 0
gh pr merge <N> --repo markd3ng/Suntory --merge --match-head-commit <sha>
```
