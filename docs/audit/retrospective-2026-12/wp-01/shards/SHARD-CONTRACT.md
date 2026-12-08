# REA-WP-01 shard contract (REA-OD-10)

Read this before writing anything. You are a producing subagent for one shard of REA-WP-01.

## Frozen context
- Audit WP: `REA-WP-01`; gate `REA-G01`; contract https://github.com/Skyline-Gazer/Suntory/issues/115 (REA Revision 4).
- Baseline B: `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd` (tree `9a91e06e1928f55a2088b42f379e4abb22a133a6`).
- Cutoff UTC: `2026-12-08T14:56:40Z`. Records with event time after this are post-cutoff; flag them, do not use them as baseline verdicts.
- Source repository: `https://github.com/Skyline-Gazer/Suntory`.
- WP root: `/home/ian/workspace/rea/Suntory-rea-audit/docs/audit/retrospective-2026-12/wp-01`

## Hard rules
1. Write ONLY inside your own shard directory. Never write parent outputs, other shards, shared JSONL/TSV, git refs/index, or commits.
2. Never run git commands that mutate refs/index; set `GIT_OPTIONAL_LOCKS=0` for any git read.
3. Do not invent evidence. Every matrix row must cite a raw source file + key and, where applicable, an immutable SHA.
4. Preserve FAIL/UNVERIFIED rows explicitly; never drop them.
5. IDs are collision-free and namespaced. Stable source IDs are not renamed.
6. Report actual counts; if you cannot complete an assigned ID, mark it UNVERIFIED with a reason.

## Required outputs in your shard dir
- `shard-matrix.tsv` — one row per assigned ID, header row, tab-separated.
- `shard-evidence.jsonl` — one JSON object per evidence item (schema below).
- `shard-report.md` — method, coverage numerator/denominator, exceptions, limitations.
- `shard-manifest.json` — shard_id, wp, assigned_ids count, completed count, input files with sha256, output files with sha256, exceptions. (Principal will re-verify and may regenerate authoritative digests.)

## Evidence JSONL schema (minimum)
```json
{"evidence_id":"EV-WP01-<SHARD>-0001","audit_wp":"REA-WP-01","audit_gate":"REA-G01",
 "source_id":"<stable id>","source_repository":"Skyline-Gazer/Suntory",
 "commit_sha":"<full sha or empty>","path":"<repo path or API path>","line_range":"<a-b or empty>",
 "expected":"<what should be true>","observed":"<what is true>","verdict":"VERIFIED_STATIC|VERIFIED_RUNTIME|UNVERIFIED|FAIL|NOT_APPLICABLE",
 "verification_type":"inventory|api-snapshot|git-object|classification",
 "raw_source_file":"<file path under dispatch/expected-ids or evidence/...>","raw_source_sha256":"<sha256>",
 "github_ref":"<issue/comment/PR/run reference or empty>","notes":"<optional>"}
```
Verdicts: `VERIFIED_STATIC` (confirmed from source/API snapshot), `VERIFIED_RUNTIME` (executed), `UNVERIFIED` (missing anchor), `FAIL` (contradiction), `NOT_APPLICABLE` (justified).

## Matrix conventions
- First column is the stable source ID.
- Include a `verdict` column using the same vocabulary.
- Include `evidence_id` linking to `shard-evidence.jsonl`.
- Do not put free-form prose in place of rows.

## Determinism
- Sort rows by stable ID.
- Generate rows with a script you keep in your shard dir; report the exact command.
- No network access beyond what is already snapshotted under `dispatch/expected-ids/`.
