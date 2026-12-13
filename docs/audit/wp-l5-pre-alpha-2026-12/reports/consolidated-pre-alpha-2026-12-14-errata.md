# Errata — the archived Pre-Alpha closeout snapshot (2026-12-14)

Appended under the archive's append-only policy. Nothing already archived is modified or removed; this
record states which copy of the closeout is authoritative and why there are two.

## What happened

The Pre-Alpha closeout for 2026-12-14 was archived in commit
`6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4` as
`reports/consolidated-pre-alpha-2026-12-14.md`, sha256
`054047ac2a20024b185b326b143d9f1d5f1abbe4d010168258825791c1e27773`, 268 lines.

That copy was taken before two additions were made to the live report:

1. the paragraph recording PR #140's merge identity, the equality of its merge tree with the accepted
   candidate tree, the six required post-merge check conclusions and the integration regression counts;
2. the rewrite of §7 from "archive not yet complete" to the completed archive state, with the two
   commit SHAs and the `verify_index.py` result.

The ordering was mine to get right and I got it wrong: the archive copy was taken while the
integration's post-merge CI was still running, so the snapshot understates the evidence for the last
merge and describes the archive as unfinished at a point when it was about to finish.

## Which copy is authoritative

`reports/consolidated-pre-alpha-2026-12-14-corrected.md`, sha256
`cf98c03d76320ad9911a25b0f750dfbe7e4077b9942abd7d8fa39d7677fb7fe4`, 288 lines. It is the complete text, identical to the live report at
`/home/ian/workspace/suntory-continuity/reports/consolidated-pre-alpha-2026-12-14.md`.

The earlier file is retained unaltered because the archive is append-only and because a superseded
value should stay visible rather than be erased. Its factual content is not wrong — every identity and
digest in it holds — but it is incomplete on PR #140's post-merge verification and it states the
archive's status as of a moment that has passed.

Read the corrected copy for the round's conclusion; read the earlier one only to see what was archived
first.
