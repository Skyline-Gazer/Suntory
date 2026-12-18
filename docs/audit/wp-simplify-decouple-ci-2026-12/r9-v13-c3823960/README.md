# #154 R9 v1.3 prospective activation and candidate c3823960

Recorded by Codex GC on 2026-12-18. This package preserves the Owner-authorized prospective activation of R9 delta v1.3, the exact activation record, independent review, Gate activation readiness, and the resulting candidate identity.

## Candidate

- Candidate: `c3823960f381f29bdc0872d8e7395d9d0e66e93a`
- Tree: `07bfa020e585cd38e7d05002a8e9f17fe4a4e084`
- Parent: `ed25a772ad103a0a26cbc3b964306b3af0a224a2`
- Pre-activation delivery candidate: `57579463a7b72a82cf66c1a3466f5973d5ea1685`, tree `b4f60fa73221e7962dcefbb68f558c9a0ef7ed59`
- Branch: `ci/s154-delivery`
- Draft PR: #175, unmerged
- Implementer: Singer / Cursor Composer 2.5 only
- Independent Reviewer: Kierkegaard
- Sole Gate Owner: Euclid for `GATE-SIMPLIFY-DECOUPLE-CI`

## Exact contract identities

- R9 v1.3 approved bytes: `docs/wp-l5-r9-contract-delta-v1.3.md`, SHA-256 `9dec5309660603800c0b36033c7ddff04e93cc4f05e548ddd78718a5ac03cde9`
- Active R9 v1.2 bytes: `docs/wp-l5-r9-contract-delta-v1.2.md`, SHA-256 `232bba2168bf7efc4ed0bd26964cc773b83385e1c0d8804f9acc888b4c28995a`
- Activation record: `docs/contract-activation-r9-v1.3-2026-12-18.md`, SHA-256 `260c329d96e9fc0fce96d071ec8c64e3d2be922a3c8425b3c03f9d4aaa90c75d`
- Frozen R9 base: `docs/wp-l5-r9-contract.md`, SHA-256 `c09e5e8187162d81fe08657c33f8ed37273a25d049ebd329a7d4fe7659db146c`

The activation record uses three layers:

- **Layer A:** v1.3 is the prospective adjudication rule from the record commit forward, with no retrospective credit.
- **Layer B:** candidate acceptance requires independent QA and Euclid's sole `GATE-SIMPLIFY-DECOUPLE-CI` verdict under activated v1.3 plus preserved v1.2 obligations.
- **Layer C:** integration, cutover and deletion of the stronger guarded invocation require separate exact-tuple Owner authorization, verified parity and rehearsed rollback.

## Review chain

- Initial Singer activation candidate `ed25a772` was not READY because its prerequisite heading mixed activation with candidate acceptance and it cited only `GATE-L5-R9`.
- Reviewer and Euclid required a README correction, layer separation and #154 Gate authority correction.
- Successor `c3823960` resolves those findings.
- Independent Reviewer verdict: `PASS` for the activation-record candidate, with candidate acceptance and final Gate verdict still open.
- Euclid activation-record disposition: `READY`; no remaining activation-record corrections. This is not the final WP verdict.

After the candidate-bound hosted run completed, the final independent
dispositions were:

- Kierkegaard, `independent-review-final.md`:
  `HOLD_PENDING_OWNER_P07_AND_GATE`; candidate-bound mechanical evidence
  and R9 Layer B are `PASS`, P-07 is `OPEN_LIMITATION`, performance is
  `PERFORMANCE_MISS`, and Task 5.2 cannot close.
- Euclid, `gate-final.md`: `GATE-SIMPLIFY-DECOUPLE-CI` is
  `FAIL (fail-closed)` for candidate `c3823960`; Task 5.2 remains
  `OPEN`. The controlling predicate is P-07 under active DEP-COMPAT v3
  §9–11.

The unified record is `qualification-report.md`. It preserves the
independent documents and records one consolidated Owner decision for
P-07 only. GC did not substitute for either independent signature.

## Preserved boundaries

All historical FAIL, MISS, UNVERIFIED and OPEN LIMITATION records remain. No retrospective v1.3 credit is granted. `GATE-L5-R9` historical authority and receipts remain intact. No merge, cutover, ruleset change, contract relaxation, target change, release, deployment or Stage-2 unlock is authorized.

## Candidate-bound hosted evidence

The completed pull-request workflow is run `50264692131`
(`https://github.com/Skyline-Gazer/Suntory/actions/runs/50264692131`), created
`2026-12-18T09:17:15Z` and updated `2026-12-18T09:47:43Z`, with conclusion
`success`.

The PR test merge is `f8e6e74ad73357c1a70f34e73ba0ab97ee3be1a6`. Its parents
are base `b6eec48002f4f186b0afa840c81d1a737a90c020` and head
`c3823960f381f29bdc0872d8e7395d9d0e66e93a`; its tree is
`07bfa020e585cd38e7d05002a8e9f17fe4a4e084`, equal to the candidate tree.

| Job | Conclusion | Observed duration |
| --- | --- | ---: |
| `scope` | success | 9 s |
| `audit / audit` | success | 8 s |
| `qualification / qualification` | success | 1523 s |
| `Astro Check for Node.js 24` | success | 38 s |
| `Astro Build for Node.js 24` | success | 277 s |
| `quality_release` | skipped for pull request | n/a |

Required sibling workflows also succeeded:

- Code quality run `50264692122`, job `155031678762`.
- Asset provenance run `50264692211`, job `155031679550`.

The qualification job completed I4C/I4D `22/22`, base-path and llms
`16/16`, package boundary `27/27`, content publication `9/9`, and both
R9-02 npm/pnpm and R9-03 npm/pnpm checks. No mandatory assertion was
skipped.

The Build job completed the packaged DEP-COMPAT suite `24/24`,
packed R8 checks `6/6` and `7/7`, product behavior `66/66`, content
identity and private rejection `17/17`, scheduled discovery, schema and
navigation checks, and Playwright with `71 passed`. The production
build, performance-budget comparison and consecutive-build comparison
also succeeded.

## P-15 proof and fresh strict graphs

The P-15 proof has outcome `EXECUTED`, exit code `0`, source commit
`c3823960f381f29bdc0872d8e7395d9d0e66e93a` and source tree
`07bfa020e585cd38e7d05002a8e9f17fe4a4e084`. The package test summary
is `24/24`, with zero failed, cancelled, skipped or todo tests, and
mandatory plans `M01` through `M22` are present.

The reconstructed proof bundle has the following retained identities:

- Gzip bundle SHA-256:
  `2f8c295d84b021c25046307c58722fabedee9d592f913ca236d691f2428c2564`
- Gzip bytes: `370779`
- Raw bytes: `2213174`
- Chunks: `25`
- Packed tarball SHA-256:
  `c5f5402e8d8173e8a6e604083a717a8fbd3efb58763c85e4afa2db08939736b7`

The fresh hosted strict consumers are:

| Consumer | Version | Nodes | Graph SHA-256 |
| --- | --- | ---: | --- |
| npm | `11.21.3` | `1643` | `310dc7ad3be330d587f8f20f68729bafad395913a88bc98f5bcd1330c900dbd3` |
| pnpm | `12.23.0` | `1550` | `8df761d6981b2ad3b4f290711632e11fcdb3920456734a6ac708cdb8a9361615` |

These graphs differ from the earlier `57579463` run despite the same
tarball. They are fresh candidate-bound observations and do not support
cross-run graph equivalence or inherited digests.

## Performance and peer limitations

- Documentation fixture run `50253468098` measured 87 s against the
  unchanged 60 s objective: `PERFORMANCE_MISS`, +27 s. Check and Build
  each installed the frozen graph, while Build ran no production build
  and no browser test.
- Routine fixture run `50253426841` measured 189 s against the
  unchanged 180 s objective: `PERFORMANCE_MISS`, +9 s. Build took
  135 s, including the production build, routine Chromium install and
  the `65/65` browser suite.
- Singer's implementation assessment remains `NO_SAFE_MINIMAL_FIX`.
  Performance targets remain unchanged.
- `@tailwindcss/typography@0.5.20` retains raw peer range
  `>=3.0.0 || >=4.0.0 || insiders`. The full range is not Node-semver
  parseable, stable arms resolve independently, and actual npm/pnpm
  runtime and build evidence succeeds. P-07 remains
  `OPEN_LIMITATION`; active DEP-COMPAT provides no waiver or
  `PASS_WITH_LIMITATIONS` route.

The detailed assessments are retained in
`performance-deviation-docs.md`, `performance-deviation-routine.md` and
`p07-peer-assessment.md`.

## Role and model binding

The mandatory routing override applies to every #154 subagent. `Singer`,
the Independent Reviewer and the Gate Owner are isolated
`cursor/composer-2.5` sessions. Codex GC remains the sole coordinator
and does not implement product code. No fallback is permitted.

`role-routing.json` records the exact session IDs, routing-file hashes,
historical quota-failed sessions and fail-closed behavior. Subsequent
runtime evidence is checked against each session journal before and
after dispatch.
