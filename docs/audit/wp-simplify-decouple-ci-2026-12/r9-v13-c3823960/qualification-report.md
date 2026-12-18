# #154 unified qualification report — candidate c3823960

Prepared by Codex GC on 2026-12-18 for `WP-SIMPLIFY-DECOUPLE-CI` and
`GATE-SIMPLIFY-DECOUPLE-CI`. This report records the candidate-bound
evidence and the independent dispositions. It does not replace either
independent signature.

## 1. Candidate and authority

- Candidate commit:
  `c3823960f381f29bdc0872d8e7395d9d0e66e93a`
- Candidate tree:
  `07bfa020e585cd38e7d05002a8e9f17fe4a4e084`
- Branch: `ci/s154-delivery`
- Draft PR: #175, unmerged
- Delivery worktree is clean.
- OpenSpec strict validation passes.
- OpenSpec progress remains `12/26`. Task 5.2 remains open.

Roles remain isolated:

- GC: Codex, coordination and evidence only
- Implementer: Singer, mandatory model `cursor/composer-2.5`
- Independent Reviewer: Kierkegaard, mandatory model
  `cursor/composer-2.5`
- Sole Gate Owner: Euclid, mandatory model `cursor/composer-2.5`

The role routing record, session identifiers, routing-file hashes and
runtime model evidence are retained in `role-routing.json`. The failed
historical quota sessions remain preserved. No fallback was used.

## 2. Contract state

- Approved R9 v1.3:
  `docs/wp-l5-r9-contract-delta-v1.3.md`,
  SHA-256
  `9dec5309660603800c0b36033c7ddff04e93cc4f05e548ddd78718a5ac03cde9`
- Preserved R9 v1.2:
  `docs/wp-l5-r9-contract-delta-v1.2.md`,
  SHA-256
  `232bba2168bf7efc4ed0bd26964cc773b83385e1c0d8804f9acc888b4c28995a`
- Activation record:
  `docs/contract-activation-r9-v1.3-2026-12-18.md`,
  SHA-256
  `260c329d96e9fc0fce96d071ec8c64e3d2be922a3c8425b3c03f9d4aaa90c75d`
- Frozen R9 base:
  `docs/wp-l5-r9-contract.md`,
  SHA-256
  `c09e5e8187162d81fe08657c33f8ed37273a25d049ebd329a7d4fe7659db146c`

R9 v1.3 applies prospectively. No retrospective credit is assigned to
`57579463` or run `50248032352`. Layer C integration, cutover and removal
of the stronger guarded invocation remain unauthorized.

## 3. Candidate-bound hosted CI

Primary run `50264692131` completed with conclusion `success`.

- URL:
  `https://github.com/Skyline-Gazer/Suntory/actions/runs/50264692131`
- Pull-request test merge:
  `f8e6e74ad73357c1a70f34e73ba0ab97ee3be1a6`
- Merge parents:
  `b6eec48002f4f186b0afa840c81d1a737a90c020` and
  `c3823960f381f29bdc0872d8e7395d9d0e66e93a`
- Checked-out tree:
  `07bfa020e585cd38e7d05002a8e9f17fe4a4e084`

| Job | Result | Observed duration |
| --- | --- | ---: |
| `scope` | success | 9 s |
| `audit / audit` | success | 8 s |
| `qualification / qualification` | success | 1523 s |
| `Astro Check for Node.js 24` | success | 38 s |
| `Astro Build for Node.js 24` | success | 277 s |
| `quality_release` | skipped for PR | n/a |

Required sibling runs also succeeded:

- Code quality run `50264692122`, job `155031678762`
- Asset provenance run `50264692211`, job `155031679550`

The qualification job completed:

- I4C/I4D: `22/22`
- Base path and llms: `16/16`
- Package boundary: `27/27`
- Content publication: `9/9`
- R9-02 npm and pnpm consumer checks
- R9-03 npm and pnpm transition checks

The Build job completed:

- Packaged DEP-COMPAT suite: `24/24`
- Packed R8 checks: `6/6` and `7/7`
- Product behavior: `66/66`
- Content identity and private rejection: `17/17`
- Scheduled discovery, schema and navigation checks
- Playwright: `71 passed`
- Production build, performance-budget check and consecutive-build
  comparison

No mandatory assertion was reported skipped.

## 4. R9 v1.3 adjudication

Independent QA found:

- Layer A activation record: `PASS`.
- Layer B candidate execution under activated v1.3 with preserved v1.2
  obligations: `PASS`.
- Qualification delegation and the Build dependency on successful
  qualification satisfy the prospective invocation requirement.
- Layer C remains unauthorized.

The original historical `GATE-L5-R9` receipts and prior failures remain
unchanged.

## 5. P-15 proof and graph reconciliation

The P-15 proof outcome is `EXECUTED`, exit code `0`, source commit
`c3823960f381f29bdc0872d8e7395d9d0e66e93a`, and source tree
`07bfa020e585cd38e7d05002a8e9f17fe4a4e084`.

- Test summary: `24/24`, zero failed, cancelled, skipped or todo
- Mandatory plans: `M01` through `M22`
- Proof bundle gzip SHA-256:
  `2f8c295d84b021c25046307c58722fabedee9d592f913ca236d691f2428c2564`
- Gzip bytes: `370779`
- Raw bytes: `2213174`
- Chunks: `25`
- Tarball SHA-256:
  `c5f5402e8d8173e8a6e604083a717a8fbd3efb58763c85e4afa2db08939736b7`

Fresh strict consumers:

| Manager | Version | Nodes | Graph SHA-256 |
| --- | --- | ---: | --- |
| npm | `11.21.3` | `1643` | `310dc7ad3be330d587f8f20f68729bafad395913a88bc98f5bcd1330c900dbd3` |
| pnpm | `12.23.0` | `1550` | `8df761d6981b2ad3b4f290711632e11fcdb3920456734a6ac708cdb8a9361615` |

These graph digests are fresh observations for `c3823960`. They are not
claimed equivalent to, or inherited from, the earlier `57579463` run.
The P-15 negative controls from the unchanged guarded workflow remain
preserved and no safeguard was weakened.

## 6. Peer semantics

The raw `@tailwindcss/typography@0.5.20` peer declaration is:

```text
>=3.0.0 || >=4.0.0 || insiders
```

Findings:

- The full raw range is not Node-semver parseable because `insiders` is
  not a semver token.
- The stable arms parse independently and accept the resolved
  `tailwindcss@4.3.5`.
- npm and pnpm strict consumers resolve `tailwindcss@4.3.5`, and the
  hosted consumer tests succeed.
- Active DEP-COMPAT Revision 3 makes P-07 mandatory, provides no waiver
  or `PASS_WITH_LIMITATIONS` route for P-07, and prohibits manufactured
  compatibility through metadata edits or suppression.

Both the Independent Reviewer and the Gate Owner classify P-07 as
`OPEN_LIMITATION` and do not claim a raw-range PASS.

Predicate P-06, P-08 and P-17 remain supported on the product-identical
candidate. P-13, P-14 and NC-1 through NC-3 retain their existing
evidence with module/tree rebind where applicable.

## 7. Performance deviations

The contractual performance targets remain Docs `<= 60 s` and Routine
`<= 180 s`.

| Path | Evidence run | Observed | Target | Disposition |
| --- | ---: | ---: | ---: | --- |
| Documentation | `50253468098` | 87 s | 60 s | `PERFORMANCE_MISS` (+27 s) |
| Routine | `50253426841` | 189 s | 180 s | `PERFORMANCE_MISS` (+9 s) |

Docs performed no production build and no browser test. Check and Build
each installed the frozen dependency graph, causing duplicate install
work. Build still executed the mandatory P-15 capture and finalize path.

Routine Build took 135 s, including the production build, Chromium
install and the `65/65` Playwright run. Check and Build again installed
the frozen graph independently.

Singer's implementation assessment remains `NO_SAFE_MINIMAL_FIX`.
Neither reviewer nor Gate authorized removing checks, browser coverage,
P-15 safeguards or assertions to recover the latency. The targets are
unchanged, and the misses remain recorded.

## 8. Independent dispositions

Independent Reviewer Kierkegaard, session
`01a28861-75c1-7990-b0bf-7373bea51f02`, returned:

```text
INDEPENDENT_QA_VERDICT: HOLD_PENDING_OWNER_P07_AND_GATE
MECHANICAL_CANDIDATE_BOUND: PASS
R9_LAYER_B_c3823960: PASS
P-07: OPEN_LIMITATION
PERFORMANCE: PERFORMANCE_MISS (docs + routine)
TASK_5_2_CLOSE: NO
GATE_VERDICT: NOT_ISSUED
```

The complete independent document is `independent-review-final.md`.

Sole Gate Owner Euclid, session
`01a28861-7670-7471-a6ea-8316019b7e72`, issued:

```text
GATE-SIMPLIFY-DECOUPLE-CI: FAIL (fail-closed)
TASK_5_2: OPEN
CONTROLLING_BLOCKER: P-07 OPEN_LIMITATION
```

The complete Gate document is `gate-final.md`. GC did not substitute for
either independent signature.

## 9. Consolidated Owner decision

Only one policy choice remains for closing #154. The Gate Owner requires
the Owner to answer the following question:

> For candidate `c3823960` / tree `07bfa020`, may
> `GATE-SIMPLIFY-DECOUPLE-CI` and Task 5.2 close by treating DEP-COMPAT
> P-07 as a documented upstream raw-declaration `OPEN_LIMITATION` for
> #154 only, using stable-arm and strict-consumer evidence, while not
> claiming DEP-COMPAT v3 §11 `P-01..P-26 PASS` or closing
> `GATE-L5-DEP-COMPAT`?

This is one Owner decision. It does not authorize a target relaxation,
contract edit, suppression, upstream metadata change, merge, cutover,
ruleset change, release, deployment or Stage-2 unlock.

- If the Owner answers **yes**, Euclid alone may reconsider the #154 Gate
  verdict on this exact candidate while retaining `PERFORMANCE_MISS` and
  all historical records.
- If the Owner answers **no**, candidate `c3823960` remains fail-closed
  until full machine-verifiable P-07 evidence is available or a
  prospectively approved and activated contract amendment permits a
  different disposition.

No waiver is self-issued here.

## 10. Preserved records and locks

All prior FAIL, MISS, UNVERIFIED, OPEN LIMITATION, negative-control and
historical session/quota-error records remain preserved.

Locked:

- merge to `dev` or `main`
- formal CI cutover
- Ruleset changes
- contract relaxation or performance-target changes
- release and deployment
- Stage-2 unlock
- Layer C integration or deletion of the stronger guarded invocation
