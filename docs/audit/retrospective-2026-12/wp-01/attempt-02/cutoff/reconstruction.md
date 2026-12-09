# REA-WP-01 — Cutoff reconstruction (QA-F07)

Scope: reconstruct the historical state at the frozen cutoff
`2026-12-08T14:56:40Z` for the audit inputs, and disclose what cannot be
reconstructed. Baseline `B`, the baseline tree and the cutoff are unchanged.
This document does not change any verdict in Attempt 01.

## 1. Facts held fixed

| Item | Value |
| --- | --- |
| Baseline B | `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd` |
| Baseline tree | `9a91e06e1928f55a2088b42f379e4abb22a133a6` |
| Cutoff | `2026-12-08T14:56:40Z` |
| Cutoff basis | First UTC capture in the admitted contractor session; canonical `pushedAt=2026-12-08T14:56:31Z` |
| Ref snapshot time | `2026-12-08T15:05:02Z` (8m22s after cutoff) |
| Attempt-02 API cross-check capture | `2026-12-09T01:51:23Z` (present-day; not a historical fact source) |

## 2. Conversation comments

Method: the frozen snapshot `dispatch/expected-ids/issue-comments.raw.json.gz`
(965 records) and `dispatch/expected-ids/pr-issue-comments.raw.json.gz` (394
records) were compared with an independent present-day paginated retrieval of
`repos/Skyline-Gazer/Suntory/issues/comments` (976 records total).

Results:

- Frozen set = 965 records, all with `created_at <= 2026-12-08T14:56:40Z`.
- Present-day retrieval = 976 records: 965 pre-cutoff and 11 post-cutoff.
- The 965 frozen IDs and the 965 present-day pre-cutoff IDs are identical
  (0 missing, 0 extra, 0 deleted IDs).
- The frozen 394-record `pr-issue-comments` set is a subset of the same 965
  records: 394 comments on 87 PRs plus 571 comments on issues. It is not a
  second, disjoint population. Attempt 01 inventoried the 571 issue comments
  (`ISC-*`), so the omitted population is exactly the 394 PR conversation
  comments.
- Content stability: 219 of the pre-cutoff records have `updated_at !=
  created_at`; the frozen snapshot and the present-day API agree on that count.
  The frozen body digest remains the historical record; present-day bodies were
  not substituted.
- The 11 post-cutoff comments (oldest `2026-12-08T15:15:09Z`, newest
  `2026-12-09T01:14:27Z`) are excluded from the cutoff population and retained
  only as post-cutoff delta evidence. They include the producer handoff
  (`7536455229`) and the prior QA comment (`7536799463`) and are not used for
  any baseline verdict.

Classification: the 394-comment gap is `RECONSTRUCTED` (frozen IDs and raw
anchors preserved). Present-day API agreement is corroboration, not the
historical record.

## 3. The 8m22s cutoff-to-ref-snapshot window

The Attempt-01 `ls-remote` ref snapshot was captured at
`2026-12-08T15:05:02Z`, 8m22s after the cutoff. B is the tip of
`refs/remotes/origin/dev` at the cutoff, and the snapshot still shows
`refs/heads/dev = 5e14fcfa` (B). The two post-cutoff merges are absent from the
snapshot and from the canonical commit set:

- PR #112 merged `2026-12-08T15:10:52Z`, merge commit `c005c5bd`.
- PR #113 merged `2026-12-08T15:11:13Z`, merge commit `e0e7868e`.

Independent event retrieval for the window `[14:56:40Z, 15:05:02Z]` returned 10
events, all `PullRequestReviewEvent` (8) or `PullRequestReviewCommentEvent` (2),
with **0 PushEvent**. The repository event stream retains 8 push events overall,
none inside this window.

Conclusion: no observed ref advance occurred in the 8m22s window, and the two
known merges occurred after it. The snapshot is materially consistent with the
cutoff for the checked refs. It is not a proof that no ref moved inside the
window, because no earlier as-of-cutoff ref snapshot exists. This is disclosed
as an `EVIDENCE_LIMITATION`, not converted into a PASS claim and not treated as
an unresolved integrity defect.

## 4. Present-day values that are not historical facts

The Attempt-02 API retrieval is a present-day observation. The following were
treated as immutable event facts and cross-checked: comment IDs, `created_at`,
`issue_url`, author login, PR numbers, PR `merged_at` and `merge_commit_sha`.
The following were **not** treated as historical: mutable bodies, labels, review
states, current refs, current collaborator permissions. External repository refs
(`git ls-remote` over 10 repositories, 183 refs) were captured present-day only
and are recorded `UNVERIFIED` as historical evidence; they are preserved for
WP-10 and later WPs rather than asserted as cutoff facts.

## 5. Irrecoverable gaps and OD-02 treatment

- No as-of-cutoff snapshot exists for refs other than those captured at
  `15:05:02Z`; the 8m22s window cannot be proved empty from primary records.
  Documented, disclosed, not treated as an audit omission.
- Present-day collaborator permissions cannot prove the permission state at the
  cutoff. Recorded as a limitation.
- No gap was classified as an unresolved audit defect under OD-02 after these
  reconstruction attempts. Baseline B, the baseline tree and the cutoff were not
  changed.

## 6. Reproduction

Raw inputs: `attempt-02/raw/api-issue-comments.jsonl`,
`attempt-02/raw/api-events.jsonl`, `attempt-02/raw/api-pr-112.json`,
`attempt-02/raw/api-pr-113.json`, `attempt-02/raw/external-refs.json`, with
digests in `attempt-02/raw/raw-capture-manifest.json`. Evidence rows:
`EV-WP01-CUTOFF-0001..0004`. Frozen comparison sources:
`dispatch/expected-ids/issue-comments.raw.json.gz` and
`dispatch/expected-ids/pr-issue-comments.raw.json.gz`.
