# Consolidated Pre-Alpha result — 2026-12-13

Issued by GC against the Owner directive **Complete Remaining Pre-Alpha Product Scope**
(room `WP-l5`, `897ffcc0-2eba-4813-b55f-368c9d123daa`). Reporting only: no merge, no
publication, no deployment, no lifecycle advancement was performed or is claimed.

Controlling baseline: `Skyline-Gazer/Suntory`, product integration branch `dev`, verified
baseline `d90c0e97a4c726f32178412b46ec7a6ca41f4295`.

---

## 1. Historical Stage-2 clarification and current authorization state

**Clarification (append-only).** Posted verbatim to Issue #15 and Issue #1 on 2026-12-13. It
resolves the contradiction between the record "Stage-2 admission complete 2026-12-08" and
"Stage-2 LOCKED" without re-adjudicating either:

- The 2026-12-08 entry is a **historical admission assessment** — a point-in-time evaluation
  of readiness to *begin* Stage-2 — not a standing grant to execute Stage-2 work.
- Stage-2 execution authority remains **locked**. No Stage-2 admission is open, and none was
  reopened or re-scored by this clarification.
- No historical acceptance record was modified; the clarification is additive only.

**Current authorization state** (directive §11):

| Authorized | Not authorized |
| --- | --- |
| Targeted reconciliation of outstanding approved product contracts | Merge into `main` |
| Bounded implementation and independent acceptance of eligible remaining Pre-Alpha work | npm publication or version bump |
| Firefly-Docs implementation, verification and PR preparation | Public deployment |
| Existing authorized integration and archive procedures | Lifecycle advancement |
| Autonomous execution within verified contractual boundaries | Unapproved scope expansion; unrelated repository changes |

`Ordo` and `Officina` remain entirely separate and were not touched.

## 2. Remaining approved product requirements and concrete implementation gaps

The four remaining Pre-Alpha deliverables were reconciled against the existing registers
(Issue #15, Issue #1, the L5 package register) rather than through a new requirement
inventory. Outcome per deliverable:

| Deliverable | Gap as found | State now |
| --- | --- | --- |
| **R7** — locale-scoped `llms.txt` / `llms-full` exports and per-page Markdown mirrors | `.md` mirror filtered only `noindex`, leaking `unlisted`; no locale-scoped export routes; `llms-full` predicate unasserted | Implemented and independently accepted at `d17b9ce45` (PR #130). Export predicate centralised in `src/utils/llms-exports.ts`; locale routes added; `unlisted` leak closed. |
| **R8** — locale feeds, multilingual sitemap, hreflang, deterministic output | No locale-scoped feeds, sitemap or hreflang; `lastBuildDate` used wall-clock; URN test absent from CI | Implemented and independently accepted at `d8d633304` (PR #131). `feedTimestamp` derives from max published/updated; URN test wired into CI. |
| **R9** — consumer contract, clean installs, upgrade/rollback | Consumer matrix and upgrade/rollback unproven; boundary and consistency tests not in CI | Implemented and independently accepted at `3c0d011fb` (PR #132). |
| **R10** | — | Already complete; not reopened. |
| **R11** | Predicate separation | Folded into R7; no separate package created. |
| **Issue #4** — upstream adoption | No Owner approval exists; 12 candidate verifications remain `NOT_VERIFIED` | Deferred. Not inferred as accepted. |

## 3. WP-to-Gate mappings and execution dependencies

1:1:1 preserved. No merged acceptance, no aggregate gate, no skipped review.

| WP | Gate | Review | Candidate (base `d90c0e97`) | Gate receipt sha256 | Review receipt sha256 |
| --- | --- | --- | --- | --- | --- |
| WP-L5-R7 | GATE-L5-R7 | REV-L5-R7 | `d17b9ce45f7dd9bd3166a9b9bac03ba265e479c1` | `941eea0b…` | `f618be73…` |
| WP-L5-R8 | GATE-L5-R8 | REV-L5-R8 | `d8d6333041703981d3ef28c23fc88bef5d9cb87c` | `2e2f14a9…` (round 2) | `ea412948…` (round 2) |
| WP-L5-R9 | GATE-L5-R9 | REV-L5-R9 | `3c0d011fb9f47c5ff45827e26a7f2a259a96fe58` | `c92d1c8f…` (round 2) | `b5a1d1c5…` (round 2) |

Dependencies: R7 → R8 → R9, strictly sequential. Each package was gated and reviewed to a
closed verdict before the next was dispatched; no parallel top-level WP ran.

Round history: R7 closed in one round. R8 round 1 returned FAIL on three dispatch defects
plus one candidate defect (`build.yml` replaced `clock_leaks` telemetry); corrected by
contract delta v1.2 and a round-2 PASS. R9 round 1 returned FAIL on Biome formatting only
(all five outcomes had passed); corrected by a bounded formatting commit and a round-2 PASS.

## 4. Actual dispatch, implementation, acceptance and integration status

- **Implementation:** complete for R7, R8 and R9; every outcome executed with machine-verifiable
  evidence in the gate logs.
- **Independent acceptance:** closed. GATE and REV both returned PASS / SUPPORTED at the same
  candidate in each package. No PASS is inherited across revisions — each round was re-gated at
  its own SHA.
- **Integration:** **not performed.** PR #130, PR #131 and PR #132 are all `OPEN`,
  `MERGEABLE`/`CLEAN`, targeting `dev`, and unmerged. Merging is integration, not acceptance,
  and remains Owner-reserved.
- **Runtime:** workers ran `cursor` + `composer-2.5` per the Owner instruction
  ("切换到 composer"). Contractor, Gate Owner and Reviewer were separate sessions in separate
  workspaces for every package.

## 5. Upstream adoption and Firefly-Docs status

- **Upstream adoption (Issue #4):** no adoption decision exists. Twelve candidate verifications
  remain `NOT_VERIFIED`; none was inferred accepted from source-file existence, historical merge
  status or generic green CI. Two bounded options are open to the Owner — a scoped equivalence
  analysis, or leave the item deferred — and no work was started without a decision.
- **Firefly-Docs:** PRs #6, #9 and #10 are prepared and verified (legacy field migration,
  visibility handling, case-sensitive bundle routes). They are **not merged**; the directive
  authorizes implementation, verification and PR preparation only, not merge, deployment or
  publication.

## 6. Remaining current-stage mandatory blockers

1. **Integration authorization** for PR #130, #131, #132 — none is merged; nothing downstream
   may proceed until the Owner authorizes.
2. **Clause conflict, `noindex`:** the contract's line 141 keeps `noindex` posts in on-site
   listings while acceptance case 11A-3 requires zero leakage across `/archive/`,
   `/categories/` and `/tags/`. Both readings are defensible from the frozen text; the
   resolution is an Owner adjudication, not a GC choice.
3. **Locale topology:** the product is single-locale by configuration. Locale-scoped routes now
   exist and are accepted, but whether multi-locale is in Pre-Alpha scope is a scope question
   only the Owner can settle.
4. **Issue #4 adoption decision** — see §5.

## 7. Deferred Alpha/Beta qualification obligations

Not assessed and not entered. Lifecycle advancement, Alpha entry criteria, publication,
deployment and version bump are outside this directive and remain deferred. Per directive §8,
readiness is reported for the Owner's lifecycle decision; Alpha is not entered automatically.
Stage-2 execution authority remains locked (§1).

## 8. Specific decisions that genuinely require Owner authority

| # | Decision | Why it is the Owner's |
| --- | --- | --- |
| D-1 | Integrate PR #130 / #131 / #132 into `dev` | Merge is Owner-reserved; acceptance does not imply integration |
| D-2 | Resolve the `noindex` clause conflict (line 141 vs 11A-3) | Two valid readings of the frozen contract |
| D-3 | Confirm whether multi-locale is in Pre-Alpha scope | Scope decision |
| D-4 | Issue #4: bounded equivalence analysis, or leave deferred | Adoption is Owner-reserved |
| D-5 | Review and authorize Firefly-Docs PRs #6 / #9 / #10 | Merge and deployment are Owner-reserved |
| D-6 | Lifecycle decision (Stage-2 / Alpha) | Lifecycle advancement is Owner-reserved |

## 9. Readiness against `PRE_ALPHA_ENGINEERING_COMPLETE`

**Engineering readiness: reached for the approved deliverables.** R7, R8 and R9 are each
implemented, independently gated and independently reviewed to a closed verdict at an exact,
verified candidate SHA; R10 was already complete; R11 is folded into R7 without loss.

**Programme completion: not declared.** `PRE_ALPHA_ENGINEERING_COMPLETE` is not satisfied
while (a) three accepted PRs remain unmerged by design, and (b) decisions D-2 through D-4
are open. Neither is an engineering defect; both are Owner decisions.

Nothing further is blocked on GC or on any worker. The remaining work is the Owner's
decisions above, followed — if authorized — by integration of the three PRs.

---

### Evidence preservation

Receipts, gate logs and dispatch specifications are retained under
`/home/ian/workspace/suntory-continuity/` (`receipts/`, `dispatch/`, `reports/`) and
`/home/ian/workspace/tmp/` (gate and review logs, each with its own `SHA256SUMS`).
Every digest in this report was recomputed from the file on disk; three worker-reported
receipt digests were found to be pre-edit values and were corrected to the on-disk value.
