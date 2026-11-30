# Scope Closeout P4-C — Upstream Remapping Final Reconciliation (2026-11-30)

Branch `research/scope-closeout-p4-c`, base `422cf31e7aa0b4d5dda851062f13c31a34928b59`, independent worktree.
Frozen inputs: P1 `a4d32fbb38ef3912e0ba699d801bb1c8aa32f225`, P2 `b9f1d003f7cb9b44c2b26bace13abcc5592f423a`, P3 `6185a544d21481a48a83f7d33ac9fec4012d0236`.
Binding inputs read: #4 comments `7278943962` (P3 residual register), `7279645379` (D1–D7 re-review), `7279996046` (P3 FREEZE WITH BINDING ERRATA).

Status: **P4_C_REVIEW_READY** (37/37 validator checks PASS; double-run reproducibility proven). This records research reconciliation only — no adoption, no SEC fix/closure, no product code, no Issue/Project changes, no merge.

Evidence: `docs/evidence/2026-11-30-scope-closeout-p4-c/` (this report's sibling directory; all numbers below are computed there, none hard-coded).

## 1. P4-E-P3-01 — Reproducibility — CLOSED

Erratum: the frozen `generate-remapping.py` is stale relative to the frozen final TSVs (still contains `EXPECTED_ANCESTOR_VIA_UPSTREAM_BASELINE` line 300, old `security_fields`, `SHARED_FOUNDATION_REVIEW` early returns lines 432/448); its logic diverges from the frozen output.
Closure:

- `generate-p4c-transform.py` is an independent P4-C **transformation pipeline over the frozen TSVs as fixed input** (`frozen-inputs/`, byte-identical to `git show 6185a544...` blobs — verified per run, see `frozen-inputs/SHA256SUMS`).
- The stale generator is retained as evidence at `frozen-inputs/generate-remapping.py` and is **never executed**; nothing regenerates over frozen P3.
- `diff-frozen-vs-p4.tsv` records every changed cell between frozen and P4 outputs (398 cells after the C-F1 micro-correction, one row per cell with column, frozen value, P4 value, reason). All other cells are byte-identical (validator V-04/V-05/V-07).
- Two consecutive generate+validate cycles produce byte-identical `SHA256SUMS` (`verification/commands.log` TV-P4-04).
- Original data, derived rules and difference evidence are all preserved: frozen originals in `frozen-inputs/`, derived rules embedded and documented in the pipeline, differences in `diff-frozen-vs-p4.tsv`.

## 2. P4-E-P3-02 — Executable screening — CLOSED

Erratum: frozen `downstream-filters.tsv` `ADOPTION_CANDIDATE` used the nonliteral enum `RETAIN/OPTIONAL/SHARED` and excluded TRIM_RELATED retained subsets.

Closure (all counts computed from rows by the pipeline and independently re-derived by `validate-p4c.py` V-08..V-18):

- Corrected expression uses the literal applicability enum (`RETAIN_RELEVANT`/`OPTIONAL_RELEVANT`/`SHARED_FOUNDATION`) plus an explicit `retained_subset_adoption_candidate='Y' AND retained_subset_technical_disposition IN (GAP_FIX_CANDIDATE, PARTIAL_MISSING_PART)` clause (`downstream-filters-p4.tsv`).
- Computed result: **36 ordinary + 2 retained-subset (#641, #32) = 38 candidates; 34 GAP + 4 PARTIAL** — equal to the frozen provisional count, but now derived and per-item evidenced (`adoption-candidates-p4.tsv`, one row per candidate). Candidate ≠ adoption approval.
- COVERED/SUPERSEDED/OBSOLETE/NOT_APPLICABLE/UNKNOWN cannot enter default adoption (validator V-10 asserts none of the candidates carry those technical dispositions; technical gate `PASS_ADOPTION` only).
- Duties stay separated: `downstream-filters-p4.tsv` recomputes FIX_CANDIDATE 49 issues, SECURITY_REMEDIATION 31/32, REMOVAL_VERIFICATION 20/22, SUCCESSOR_CHECK 2/189, REFERENCE_ONLY 115/261, OPTIONAL_GATED 4/6, PLANTUML_LOCAL_RESEARCH 1/1, TARGETED_VERIFICATION 10/2, SHARED_FOUNDATION 22/263, NO_PRODUCT_ACTION 7/64 — every recomputed count equals the frozen count (V-17); scope × technical-disposition orthogonality preserved in the cross-tabs (`screening-cross-tab-pr-p4.tsv` reproduces the frozen 33-row/557-record cross-tab exactly, V-19; `screening-cross-tab-issues-p4.tsv` computed for the first time, 27 rows/184 records, V-20).
- The frozen per-record `downstream_filters` column is reproduced by the corrected expressions for all 741 records (V-18); the security reconciliation moved no filters.

## 3. P4-E-P3-03 — Security evidence precision — CLOSED

Erratum: direct-defect labels overclaimed for some SEC-record edges — PRs #348/#347/#346/#345 (comment background-image style/feature PRs) marked SEC-R11-11/11b/11c `DIRECT_DEFECT_EVIDENCE`; issue #715 (code-group tab comments) mapped to comment security. The provisional 70-record count was not confirmed direct-defect evidence.

Closure (`security-evidence-reconciliation.tsv`, one row per edge with source evidence, verdict and rationale):

- C-F1 micro-correction re-adjudicated the previously retained edges under the strict rule: **the same component, feature surface, or file path is not the same defect mechanism**, and no minimum retention is required. The 92 already-downgraded edges were not re-examined.
- All **107 frozen direct-defect edges over 70 records** (identified by the `(record_type, upstream_number, sec_id)` composite key — generator and validator both assert the full unique triple set; the deleted `or True` pseudo-assertion is replaced by a hard uniqueness check) were adjudicated: an edge stays `DIRECT_DEFECT_EVIDENCE` only when the record's frozen source evidence names the exact defect mechanism; feature intersection, title keywords, shared component or shared file path alone do not.
- **1 edge over 1 record retained**: PR #86 → SEC-R11-08e — the PR title/note name the exact mechanism (removal of the client-side MeiliSearch master key configuration).
- **106 edges downgraded**: 98 to `DIRECT_FEATURE_SECURITY_EXPOSURE` (incl. all #345–#348 and #715 edges on SEC-R11-11/11b/11c — SEC-R11-11 is GOOD_PRACTICE_RETAIN, not a confirmed defect; and every C-F1 focus edge: #623 on SEC-R11-01/03/14b/14c (paragraph-level feature gap, same EncryptedContent component, no body-fallback/decrypt/sessionStorage mechanism evidence), #540/#542 on SEC-R11-02 (VNDB page implementation, no path-traversal mechanism evidence), #592 on SEC-R11-05a (JSON-LD output existence, no unsafe-serialization evidence), #595/#596 on SEC-R11-06 (marked rendering adoption, no injection-defect evidence), #599/#600 on SEC-R11-06 (parent-filter functional bug/fix, not the injection mechanism), #606 on SEC-R11-01 (wiki-link description output, not the body-fallback mechanism), #81/#83 on SEC-R11-08e (generic index-script hardening, master-key mechanism not specifically evidenced)), 3 to `SHARED_DEPENDENCY_EXPOSURE` (#178, #2, #55 — record relation is SHARED_DEPENDENCY), 5 to `FEATURE_ASSOCIATED_RISK` (R11-10b records whose frozen relation is only SECONDARY). Downgrade class derives from the record's frozen relation to the SEC feature (validator V-24 verifies verdict↔relation consistency).
- **Recomputed statistics**: unique direct-defect records 70 → 1; per-SEC classes recomputed in `security-traceability-p4.tsv` (only SEC-R11-08e retains the `DIRECT_DEFECT_EVIDENCE` class; SEC-R11-11/11b/11c and SEC-R11-06 zero direct-defect — R11-06 now 0 defect + 13 direct-feature + 3 associated + 1 shared; SEC-R11-07 0 defect + 28 direct-feature; V-25).
- **All 35 SEC rows keep their original P2/P3 columns** — states, severities (`severity_note`), `p2_disposition`, obligations, acceptance phases — byte-identical (V-26). No re-adjudication of P2 states, no closure, no priority overwrite; multiple obligations per record retained; the 106 downgraded edges lose only the direct-defect *labeling*, not any obligation.
- Record-level security columns recomputed only where edges changed (V-04/V-05); `security_relevant`, surface/open/confirmed/tool refs, obligations, dispositions untouched (V-07). FEATURE_SEC_EXPOSURE/SHARED_SECURITY_EXPOSURE flags added where a downgrade changed the exposure class.

## 4. Provenance

`provenance.tsv` (PV-01..PV-10):

- Binds final P1 `a4d32fbb`, P2 `b9f1d003`, P3 `6185a544`; base `422cf31e`.
- P3 verification copy of `p1-proposal-owner-delta.tsv` vs final P1: wording-only differences in D-07 (F-44 rationale) and D-12 (F-55 two-state wording); delta identity fields identical. Final P1 SHA bound.
- P3 copy of the P2 residual ledger vs final P2 `residual-handoff.tsv`: final appends "synthetic legacy negative fixtures required in minimum PoC" to `p2_reason` of SEC-R11-01/03/06/13/14b/14c/15; 35 SEC IDs, `related_features`, dispositions, statuses identical; obligations unchanged (the addition strengthens negative-test requirements).
- P3 copy of `p2-optional-activation-register.tsv` vs final P2: **byte-identical**; the P3 source-manifest reference to `5876ccad` (file not present at that revision) is superseded — P4 pins the final accepted P2 SHA `b9f1d003` plus the copied-evidence SHA256.
- SEC-R11-11 wording (F-44/F-57 KEEP provider none, F-71 OPTIONAL) and F-55 activation mode/default-off/two-state: identical between P3 copy and final P1/P2.
- Preserved inventories: 184 issues / 557 PRs / 20 P1 deltas with historical aliases; original G3 status/evidence/note, buckets, keys; ancestry 6 `VERIFIED_ANCESTOR` (incl. #304 plantuml target) / 263 `TIME_PLAUSIBLE_NOT_VERIFIED` / 288 not applicable; runtime equivalence `NOT_VERIFIED` for all 741 records; 12 `NEEDS_VERIFICATION` (10 issues + 2 PRs). No full upstream re-audit executed.

## 5. Validation

- `validate-p4c.py` (independent logic): **37/37 checks PASS**, status `P4_C_REVIEW_READY`, written to `validation.json`. Covers frozen-input byte identity vs git blobs, row/key preservation, changed-cell accounting, candidate recomputation, filter recomputation, cross-tab reproduction, per-edge security verdict/relation consistency, SEC row preservation, ancestry/runtime/NEEDS_VERIFICATION invariants, SHA256SUMS, and scope isolation.
- `verification/commands.log`: TV-P4-01..07 run log including frozen-input checksum verification, pipeline run, validator run, double-run reproducibility, `sha256sum -c SHA256SUMS` (all listed files OK), and scope-isolation diff.
- Final commit/readback SHAs recorded in `verification/remote-readback.txt` and `validation.json` after push.

## 6. Remaining risks and residuals (all OPEN, unchanged by P4-C)

- 10 CuteLeaf/Firefly issues (#654 #649 #615 #581 #471 #378 #208 #131 #91 #77) and 2 PRs (#393 #25) targeted verification pending; original GAP/PARTIAL/UNKNOWN not reproduced.
- 263 merged-PR ancestries `TIME_PLAUSIBLE_NOT_VERIFIED`; per-PR merge-commit ancestry not verified; artifact-record absence ≠ code absence.
- Runtime equivalence `NOT_VERIFIED` for all 557 PRs and 184 issues; reference/successor screening is not closure.
- 38 review candidates are provisional pending subsequent targeted verification; no adoption approved.
- 35 SEC remain open/not passed: SEC-R11-06 conditional medium (Memos removal + negative regression), SEC-R11-07 retained analytics CDN SRI/pin, F-55 SEC-R11-02 before enablement, legacy F-34/F-50 fail-closed migration; security obligations unchanged even where the upstream records were downgraded.
- Downgraded edges lose direct-defect *evidence labeling* only; the underlying P2 obligations and the retained direct-defect record (#86 → SEC-R11-08e) remain the security authority.
- Stale-generator divergence is documented, not repaired in place; P3 frozen files stay untouched.

## 7. Errata disposition summary

| Errata | Disposition | Primary evidence |
|---|---|---|
| P4-E-P3-01 reproducibility | CLOSED_P4 | `generate-p4c-transform.py`, `frozen-inputs/`, `diff-frozen-vs-p4.tsv`, double-run proof |
| P4-E-P3-02 executable screening | CLOSED_P4 | `downstream-filters-p4.tsv`, `adoption-candidates-p4.tsv`, cross-tabs, V-08..V-18 |
| P4-E-P3-03 evidence precision | CLOSED_P4 | `security-evidence-reconciliation.tsv`, `security-traceability-p4.tsv`, V-21..V-27 |

STOP: P4_C_REVIEW_READY. #4 remains OPEN; no execution authorization beyond this reconciliation.
