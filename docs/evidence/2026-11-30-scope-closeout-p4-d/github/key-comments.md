# P4-D GitHub comment readback (verbatim)
Read-only API readback on 2026-11-30. Required comments plus the P4-A/B/C review/freeze comments that carry binding errata.

## Issue #3

### 7273847004 — markd3ng — 2026-11-30T09:10:49Z

## Product Trim — Owner Decision register (2026-11-30, Parts 1–5)

Source: explicit Owner choices in five ChatGPT decision rounds, overriding the PROPOSED recommendations at [422cf31e](https://github.com/Skyline-Gazer/Suntory/blob/422cf31e7aa0b4d5dda851062f13c31a34928b59/docs/analysis/2026-11-30-product-trim-decision.md). **OWNER_FEATURE_DECISIONS_COMPLETE (82/82); integrated contract/implementation approval NOT granted.** This is a durable decision record, not a Trim SPEC/PLAN or approval to edit product code.

### Full ID register (exhaustive, disjoint)
- KEEP (58 product IDs): F-01,02,03,04,07,08,09,10,11,12,13,14,15,16,18,21,22,23,27,28,29,30,31,32,33,35,36,38,39,41,42,43,44,45,46,47,49,51,53,54,56,57,58,64,65,67,68,69,72,74,75,76,77,78,79,80,81,82.
- KEEP (DOC_ONLY): F-73.
- OPTIONAL (15): F-05,06,17,19,20,24,25,26,37,40,52,55,59,66,71.
- REMOVE (8): F-34 article encryption; F-48 dynamics/Memos; F-50 standalone/encrypted gallery; F-60 sakura; F-61 Live2D; F-62 Spine; F-63 music player; F-70 dynamics JSON API.
- DEFER: 0; UNDECIDED: 0. F-40 remains OPTIONAL with conditional delivery deferral.
- Script check of Owner lists: parts 10+6+18+12+36=82; unique=82; missing=0. Product 58+15+8=81, plus DOC_ONLY=1.
- KEEP is capability retention, not mandatory enablement of external services. OPTIONAL defaults off; content-driven enablement and shared costs to be specified. F-35 includes poster retention; F-47 includes series; F-82 KEEP preserves the capability, not a mandate for duplicate index implementations. No approval of implementation-specific OD items.

### Research TODO (OPEN; not implementation authorization)
| ID | Scope |
|---|---|
| TRIM-TODO-01 | F-40/F-39: local PlantUML vs Mermaid equivalent diagram visual comparison, coverage, security, dependencies, build cost, theme support; no external rendering service; defer PlantUML delivery if local implementation is too costly. |
| TRIM-TODO-02 | F-53/54/56 KEEP + F-55 OPTIONAL: evaluate unified Media Collection across Bilibili/Bangumi/MAL/VNDB, shared data/cache/config/UI and provider-specific semantics/auth; merge is a research candidate, not an approved implementation. |
| TRIM-TODO-03 | F-19: evaluate site statistics in Footer, data reuse and incremental/cache effects. |
| TRIM-TODO-04 | F-25: visually compare wave/gradient/Banner subeffects and performance/maintenance; consider individual removals only after Owner review. |
| TRIM-TODO-05 | F-52: bookmark navigation layout/style/categories/responsiveness, possible component reuse. |
| TRIM-TODO-06 | F-59: sponsorship page style/display, mobile layout. |
| TRIM-TODO-07 | F-46: archive page style discussion later; keep current style for now. |

### Required reconciliation before downstream implementation
- F-34 REMOVE supersedes former mandatory encryption feature retention in proposal/ICR; it does NOT authorize exposing existing protected content. Keep historical research evidence frozen. Propose fail-closed migration/quarantine for legacy encrypted/protected/password-bearing content and assets, never automatically publish or decrypt into public output; explicit Owner approval needed for migration details. Preserve independent private/draft/noindex/invalid/unknown eligibility semantics and all public-export confidentiality boundaries. No confirmed SEC/RH closure until removal/fix + negative regression and shared-surface verification; retained external integrations (including VNDB/MAL) still require security fixes.
- F-82 KEEP supersedes prior DEFER; ICR-OD-07 index consolidation/interface/compatibility and F-29 router implementation remain undecided. F-35 poster remains KEEP with privacy obligations.
- Recompute downstream applicability across 184 Issues / 557 PRs using final Owner IDs, including restored integrations/ads/comment board/PlantUML. No blanket adoption, exclusion or issue closure.
- Distinguish SP-07 base and incremental subgates; reconcile PoC eligibility changes, security scan gates and full retained-feature acceptance; removed-feature absence tests not a substitute for retained-security PASS. Maintain all RH/SEC/OD and unresolved evidence in existing ledgers; no duplicate audit.
- Proposal corrections remain to be applied in versioned decision delta: OPTIONAL activation modes, child-feature decisions, shared dependency and maintenance costs, SEC-06 mapping and all confirmed security dispositions. Frozen inputs must not be silently rewritten.
- #3 remains OPEN; #15 integrated contract/Shared PoC/implementation gates remain subject to existing approvals. No product changes, default changes, PR adoption, Firefly-Docs changes, merge, deployment, or security closure authorized. Next: reconcile Owner decision delta and residuals, then review the resulting contract/scope handoff before any implementation PLAN. Project #19 status not verified by this comment.

### 7278941455 — markd3ng — 2026-11-30T12:48:05Z

## Scope Closeout P1 — residual register / CONDITIONAL_PASS (2026-11-30)
Branch `research/scope-closeout-p1`, reviewed remote HEAD [eb56a2b1](https://github.com/Skyline-Gazer/Suntory/commit/eb56a2b12a647d260bcd82f5ede553b93dc89da9). [Report](https://github.com/Skyline-Gazer/Suntory/blob/eb56a2b12a647d260bcd82f5ede553b93dc89da9/docs/analysis/2026-11-30-scope-closeout-p1.md) · [Evidence](https://github.com/Skyline-Gazer/Suntory/tree/eb56a2b12a647d260bcd82f5ede553b93dc89da9/docs/evidence/2026-11-30-scope-closeout-p1).
Authority: [Owner decisions #3](https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7273847004), [scope delta #15](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7273858313), [ICR freeze](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7272847730). Base `422cf31e7aa0b4d5dda851062f13c31a34928b59`; product baseline `9df2a1a`. 58 KEEP / 15 OPTIONAL / 8 REMOVE / 1 DOC_ONLY; 20 deltas; 7 research TODOs OPEN. This records independent review findings, NOT new Owner scope/contract decisions, product implementation or security acceptance. No merge, adoption, release, or closure.

Independent API readback: 2 commits, 9 exclusive files, 82/82 classifications match Owner register, 20 deltas and 7 TODOs verified. Local validation/checksums reported by agent, not independently rerun.

### P1 correction checklist (all OPEN until corrected SHA reviewed)
- [ ] **P1-D1** F-44 comments and F-57 guestbook both KEEP; remove stale OPTIONAL classification of comments in Delta/Impact/report/generator. Provider default none: zero requests/DOM/global scripts.
- [ ] **P1-D2** F-55 VNDB enabled AND disabled verification; disabled no route/build fetch/external request; SEC-R11-02 fix before enablement.
- [ ] **P1-D3** F-82 allPostMeta capability/documentation retained; interface/consolidation/compatibility await ICR-OD-07; no duplicate source of truth or premature endpoint deletion.
- [ ] **P1-D4** F-60 removal limited to sakura-exclusive fields/runtime/assets. Specify effectsConfig field boundary; preserve shared F-25/F-66 and reduced-motion requirements.

### Residual handoff (OPEN; not rework of P1)
- F-34/F-50 fail-closed legacy migration/quarantine, public exports/assets/cache negative controls; no automatic plaintext publication/decryption. F-48/F-70 removal must not harm retained JSON or feed sanitizer; gallery removal must preserve article images/lightbox/sharp; F-60–63 removal must preserve shared layout/navigation/first-paint.
- F-22 ads, F-35 poster, F-47 series, F-82 metadata remain KEEP; defaults/implementation unresolved. F-29 router awaits ICR-OD-10. F-53/54/56 KEEP, F-55 OPTIONAL: demo values/security still OPEN. 15 OPTIONAL activation modes and shared costs must be verified; no false zero-cost claim.
- TRIM-TODO-01 PlantUML local vs Mermaid (external service forbidden; delivery may defer, classification remains OPTIONAL); 02 unified media collection; 03 statistics Footer; 04 wave/gradient/Banner; 05 bookmarks; 06 sponsorship; 07 archive style (retain existing). All OPEN, research candidates; no new duplicate Issues. P2/P4 reconcile architecture/security dependencies; UI/UX TODOs are downstream research, not P3's upstream remapping task.
- Actual runtime, optional two-state behavior, security/removal regression, Shared PoC, SPEC/Gate B NOT_VERIFIED. P4 combines only after P1–P3 independent freezes and reconciles existing downstream records.

Closure of P1 corrections requires synchronized generator/report/TSV, targeted D1–D4 assertions, V1–V12 + hashes rerun, exclusive diff, corrected remote SHA and independent re-review. Keep #3 OPEN; no product code changes. P1 classification accepted for review only, not frozen.

### 7279694960 — markd3ng — 2026-11-30T13:20:08Z

## Scope Closeout P1 — PASS / FREEZE (research delivery only; 2026-11-30)

Final micro-correction accepted at [a4d32fbb38ef3912e0ba699d801bb1c8aa32f225](https://github.com/Skyline-Gazer/Suntory/commit/a4d32fbb38ef3912e0ba699d801bb1c8aa32f225), branch research/scope-closeout-p1. Independent API readback confirms HEAD, one commit and 6 exclusive changed files vs f6c010e. Actual D-12 TSV, generator, verifier, validation.json and 7-entry SHA256SUMS read. D-12 downstream_scope now requires enabled/disabled verification and SEC-02 before enable; V13b checks delta field; 28 recorded checks PASS, historical readback separated from final external SHA. Agent reports 7/7 checksum PASS; not independently executed/rehashed.

- [x] P1-D1 F-44/F-57 KEEP, provider default none.
- [x] P1-D2 F-55 enabled/disabled acceptance with SEC-02 gate; generator and delta consistent.
- [x] P1-D3 F-82 capability/docs retained; ICR-OD-07 unresolved.
- [x] P1-D4 F-60 sakura-exclusive removal; shared F-25/F-66/reduced motion preserved.

Freeze P1 research delivery only: 82/82 Owner scope (58 KEEP,15 OPTIONAL,8 REMOVE,1 DOC_ONLY), 20 Delta IDs, seven OPEN research TODOs. No further P1 correction round. Fixed evidence: [report](https://github.com/Skyline-Gazer/Suntory/blob/a4d32fbb38ef3912e0ba699d801bb1c8aa32f225/docs/analysis/2026-11-30-scope-closeout-p1.md), [evidence](https://github.com/Skyline-Gazer/Suntory/tree/a4d32fbb38ef3912e0ba699d801bb1c8aa32f225/docs/evidence/2026-11-30-scope-closeout-p1).

Carry forward all residuals in [original register](https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7278941455) and [re-review](https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7278980002): F-34/F-50 fail-closed migration, retained external integrations, all SEC/RH, optional activation/shared costs, TRIM-TODO-01..07 OPEN. P4 integration errata: P3 references to UX/behavior acceptance route to downstream acceptance rather than upstream remap; historical F-44 SEC-06 association is not a confirmed comment defect (SEC-R11-06 applies to Memos F-48/F-70); reconcile F-55 activation mode with P2/P3. Preserve D1–D4 accepted scope, no rewriting frozen original research. P4 must bind this final SHA and remains blocked pending P2/P3 independent freeze. #3 remains OPEN. No product code, SPEC, Gate B, PoC, adoption, release, merge or Project change approved/executed.

### 7281021206 — markd3ng — 2026-11-30T14:13:03Z

## P4-A independent review — CONDITIONAL_PASS (research only)

Reviewed remote HEAD [81e0f5c160be37e571e37be3cbe8ded44c9601d6](https://github.com/Skyline-Gazer/Suntory/commit/81e0f5c160be37e571e37be3cbe8ded44c9601d6); one commit, 12 exclusive files. Independently compared all 82 owner decisions against frozen P1, no mismatches; 58/15/8/1, 20 Delta, 15 optional, 8 removals. F55 configuration shape OPEN, default off, both states and SEC-R11-02 retained. Agent reports 42 checks/10 hashes PASS; not independently executed/rehashed.

- [ ] A-F1: E-P4A-03 and report link F55 activation to ICR-OD-17, which actually governs identity/storage. Route to P2-NEW-OD-04 per-feature activation register (not a new product OD); keep exact shape OPEN.
- [ ] A-F2: integrated optional activation dropped P3 shared_resource_preserved; shared_cost frequently repeats exclusive cost. Restore all 15 shared-resource preservation fields, differentiate retained shared footprint and feature-exclusive incremental cost, keep unknown costs unmeasured. Preserve feature-specific negative assertions.
- [ ] A-F3: source-manifest/errata refs for 7279776008 and 7279996046 wrongly use issue #3; use #15/#4 respectively. E-P4A-07 cannot close P4-E-P3-01 through A's scope generator; record PENDING_P4_C and distinguish E-P4A-08 corroborating filter count from final executable C filter closure. A's scope-only findings accepted; B/C own their errata. Preserve frozen source historical fields as historical, clearly distinguish current derived scope/security fields.

Narrow correction only, update source/generator/TSVs/report/validator/checksums, push/readback. No scope change, no full research rerun, no product changes, no PoC/TODO, no other branch or Issue/Project changes. A not yet frozen; B/C/D remain parallel. P4-E waits all four reviews.

### 7281888748 — markd3ng — 2026-11-30T14:45:45Z

## P4-A — FREEZE WITH MINOR ERRATA (research reconciliation only)

Accepted frozen research snapshot [07c263a98ae946a362e4173b0d7c3517c4811f41](https://github.com/Skyline-Gazer/Suntory/commit/07c263a98ae946a362e4173b0d7c3517c4811f41), branch research/scope-closeout-p4-a. Independent API readback confirms one commit and eight exclusive changed files vs 81e0f5c1; scope/delta/impact/removal files unchanged. Read actual optional register, errata, manifest, generator, validator and validation JSON. Agent reports 44/44 checks and 10/10 hashes PASS; not independently executed/rehashed.

- [x] A-F1: F55 config shape OPEN, P2-NEW-OD-04 per-feature activation register, default off, two-state acceptance, SEC-R11-02 before enable; no ICR-OD-17 dependency.
- [x] A-F2 shared-resource coverage: all 15 shared_resource_preserved fields restored, cost_verification NOT_MEASURED for all 15. Residual shared_cost semantics below; no actual measurement claimed.
- [x] A-F3: P2 freeze reference #15 and P3 #4 corrected; E-P4A-07 PENDING_P4_C, E-P4A-08 CROSS_CHECK_ONLY; final executable filter/reproducibility remain C responsibility.

### P4-E minor integration errata (OPEN; correct derived output only)
- F37 optional activation note still cites ICR-OD-17 (identity/storage). Route config activation to P2-NEW-OD-04 and keep exact mechanism unapproved.
- shared_cost still repeats inherited exclusive costs for several rows (F05 panel JS/CSS, F55 fetch/write, F71 third-party scripts). Treat inherited text as historical input, use shared_resource_preserved to distinguish retained shared footprint from exclusive incremental overhead; costs NOT_MEASURED, no false zero-cost assertion. Normalize final derived output without rewriting frozen A.
- E-P4A-04/05 are cross-task references to B, E-P4A-07/08/09 to C; reconcile with their actual accepted evidence in E, not close merely because A's report records them.

82 Owner IDs (58/15/8/1), 20 Delta, 15 OPTIONAL, 8 REMOVE, seven OPEN TODO unchanged. All 35 SEC/112 residuals, legacy fail-closed, F40 local-only, F82/OD07, F29/OD10, actual negative/positive acceptance remain open/unexecuted. No further A correction round. P4-E remains blocked until accepted C/D inputs (B frozen d95bd070). #3 remains OPEN. No code, PoC, SPEC, Gate B, adoption, merge or Project changes authorized.

## Issue #15

### 7272847730 — markd3ng — 2026-11-30T08:23:22Z

## Integrated Cross-Review — PASS / FREEZE (research delivery only)
Accept D1–D6 at 40b52ec33e75250cd5418921227ac16cc5849ec1. Independent API readback: review branch HEAD matches, main remains 9df2a1a; diff from 5075ef43 is 15 ICR-only files, +577/-307. Read corrected report, eligibility/field/attribute matrices, identity/schema, decision register, PoC protocol/acceptance matrix, manifest and gate mapping. Verified 55 distinct cross-dimension pairs, 82 distinct Feature IDs (81 judgeable + F-73 DOC_ONLY), 39 distinct G-P11 IDs, 25 decisions, 33 manifest records, 18 checksum entries (reported 18/18; not independently rehashed, no PoC rerun).
Freeze as research input, NOT a final approved architecture/security/release contract. No further general ICR correction round. Explicit residuals carried into existing #15/#5/#7/#8 gates before relevant PoC assertions/SPEC approval:
- ICR-E1: report §3 still uses three predicates and claims generateId derives URL/GUID/cacheKey; corrected §7 and identity tables supersede stale summary, but declaredId vs path-only storageId and locale move translationId need one consistent contract. GUID option A rename behavior must be reconciled with R8 stable IDs; no silent downgrade.
- ICR-E2: publication formulas and rows not fully consistent (unlisted search formula lacks listed; protected implied noindex vs syndication/llm YES; public_noindex list YES vs delivery prose excludes list; noindex+protected pending policy; private+draft only in combination rules, protected album not distinct in table). Field allowlists/row references need reconciliation; fail closed for confidentiality, do not approve OD-02/03/04/16 by default.
- ICR-E3: G-P11-63 mapped wording still says old ciphertext unusable; only new frame must reject old password, controlled purge; prior copies cannot be revoked. Q-SP and all original security gates remain applicable at appropriate phase, binary NOT_VERIFIED, no product security PASS. All confirmed SEC defects and SEC-R11-16 remain OPEN.
- ICR-E4: 19 PRE_POC labels are not automatically 19 required decisions after scope filtering; optional/removed features must not force full implementation in lab. Distinguish feasibility gates from later retained-product and release gates; explicit applicability/deferral with existing owner issue, never count skipped security coverage as PASS. ICR-OD-15 deferred bundle must not override mandatory R7/R8 or stable taxonomy route semantics.
Owner requested next start Trim; authorize **Product Trim Decision preparation only** (#3), before pre-PoC architecture decisions, to constrain PoC to minimum sufficient architecture. Scope proposals not approved final KEEP/OPTIONAL/REMOVE until explicit Owner decision and compatibility with final integrated contract. Shared PoC execution/C0, Integrated SPEC approval/Gate B, Trim code/PLAN, adoption, package release remain unauthorized. Preserve RH-01–33, SEC, OD/C, E/B/G3-U and all original closures.

### 7273858313 — markd3ng — 2026-11-30T09:11:18Z

## Owner Product Scope decision delta — downstream research reconciliation (2026-11-30)

Authority: [#3 Owner Decision register, all 82 IDs and 7 Research TODOs](https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7273847004). 58 KEEP product + 15 OPTIONAL + 8 REMOVE + F-73 DOC_ONLY. Feature-level choices complete; no Integrated SPEC, Shared PoC, Gate B or implementation approval implied.

Mandatory scope delta: F-34 article encryption is REMOVE, alongside F-50 encrypted/standalone gallery. This supersedes prior encryption-feature retention assumptions prospectively, not the frozen findings. Reconcile R1/R3/R6/R7/R8/R10/R11, ICR, OD and Shared PoC dependencies using a versioned delta, without rewriting frozen research or rerunning entire audits. Encryption-specific candidate algorithms/implementation requirements may become out of scope only via traced applicability disposition; keep legacy confidential content fail-closed, draft/private/noindex/invalid/unknown boundaries, all public export predicates, shared security and regression gates. No automatic plaintext publication/decryption, no confirmed SEC/RH closure without tested remediation/removal. Migration policy requires explicit review. Restored external providers (Bilibili/Bangumi/MAL KEEP; VNDB OPTIONAL) retain security/credential/third-party exposure obligations.

F-82 allPostMeta KEEP, OD-07 implementation/interface/consolidation remains open; F-35 share/poster KEEP; F-47 series KEEP; router choice unchanged. Reconcile SP-07 base vs incremental, absence vs retained-security assertions, activation modes, child-feature and shared dependency costs. Seven TODOs in #3 are research candidates; no implementation authorized. Keep #15 OPEN and all existing frozen evidence / residual ledgers / stop gates intact.

### 7278942685 — markd3ng — 2026-11-30T12:48:08Z

## Scope Closeout P2 — residual register / CONDITIONAL_PASS (2026-11-30)
Branch `research/scope-closeout-p2`, reviewed remote HEAD [5876ccad](https://github.com/Skyline-Gazer/Suntory/commit/5876ccad8df30a87a7cd206d1492d545ffc3a7cd). [Report](https://github.com/Skyline-Gazer/Suntory/blob/5876ccad8df30a87a7cd206d1492d545ffc3a7cd/docs/analysis/2026-11-30-scope-closeout-p2.md) · [Evidence](https://github.com/Skyline-Gazer/Suntory/tree/5876ccad8df30a87a7cd206d1492d545ffc3a7cd/docs/evidence/2026-11-30-scope-closeout-p2).
Authority: [Owner decisions #3](https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7273847004), [scope delta #15](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7273858313), [ICR freeze](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7272847730). Base `422cf31e7aa0b4d5dda851062f13c31a34928b59`; product baseline `9df2a1a`. 58 KEEP / 15 OPTIONAL / 8 REMOVE / 1 DOC_ONLY; 20 deltas; 7 research TODOs OPEN. This records independent review findings, NOT new Owner scope/contract decisions, product implementation or security acceptance. No merge, adoption, release, or closure.

Independent API review: 2 commits, 18 exclusive paths; actual report, security/decision/PoC/encryption registers read. Original 39 gates, 25 OD/ICR-OD, 112 residuals (34 RH incl. RH-33.5, 35 SEC, 8 C, 8 OD, 9 E, 8 B, 10 G3-U) remain traceable; 0 security PASS. Agent reports 30/30 structural checks and 16 hashes; not independently rerun.

### P2 correction checklist (all OPEN)
- [ ] **P2-D1** Distinguish artifact authorization/execution, per-gate prerequisites/acceptance, overall PoC, SPEC, Gate B, release. Q-SP directly gates SP-10/SP-12 and scanner-dependent evidence, not independent nonsecurity experiments. Separate ICR-OD-11 decision from qualification; OD-01 secret boundary does not prevent independent nonsecurity experiments. Produce acyclic dependency graph.
- [ ] **P2-D2** Re-evaluate timing of all 25 decisions. OD-03/07, ICR-OD-03/06/09/13/14: observable eligibility/preview/time/taxonomy/GUID/schema/delivery contracts settled before applicable SPEC freeze; implementation details/release verification separate. All applicable READY decisions adjudicated before Gate B per frozen ICR §13.2. No choice approved by reviewer.
- [ ] **P2-D3** Legacy negative fixtures mandatory in minimum security validation: reject/quarantine legacy password/protected fields/assets; no auto-public/decrypt/downgrade; all public outputs, dist/tarball/log/cache, stale cleanup and state transitions. Fix NEW-01 fixture-exclusion contradiction; split G-P11-66 legacy frame compatibility from mandatory no-silent-downgrade. Migration tooling/policy can defer, basic fail-closed cannot. No legacy decrypt approved.
- [ ] **P2-D4** Break ICR-OD-08/SP-07-INCR cycle: BASE minimum; INCR separate authorized feasibility experiment; product default decided from evidence. Preserve 300-post scale, 9 invalidation classes, L1/L2/L3 and stale cleanup; not waived.
- [ ] **P2-D5** C0/C1/C2 minimum artifacts vs C3 independent four-router candidate experiment; Swup provisional baseline only, ICR-OD-10 remains open.
- [ ] **P2-D6** Deduplicate NEW-01/02 under OD-02/05 migration; NEW-03 asset decision vs pre-package license/asset gate; NEW-04 per-feature activation/shared costs; NEW-05 existing security closure rule (not new decision); NEW-06 independent authorization; NEW-07 TRIM-TODO-01; NEW-08 ICR-OD-07. Preserve historical aliases.
- [ ] **P2-D7** ICR-E1/E2 non-encryption residuals remain: declaredId/storageId/rename/file+locale move, GUID continuity vs R8, unlisted/noindex list/search/feed/llms predicates, private/draft combinations/precedence, field allowlists vs actual surfaces. Record conflict, owner issue, phase and close condition. No declaration of consistency without evidence.

### Residual handoff (OPEN)
- All 35 SEC incl. SEC-R11-06 confirmed conditional medium and SEC-R11-16 qualification remain in frozen R11/ICR ledger; confirmed defects require verified fix or removal plus negative regression, never closed by scope. F-34/F-50/F-48/F-70 removal changes applicability, not retained security. G-P11-60–65 new encryption N/A (legacy conditions explicit), 66 split per D3, 50 removal verification; external copies not revocable.
- OD-01 and scanner qualification remain security acceptance blockers; actual lab authorization separate. All applicable OD/ICR-OD remain unapproved; ICR-OD-07 unified index, ICR-OD-10 navigation, ICR-OD-08 incremental remain unresolved. No product SPEC, Gate B, Shared PoC/C0/C1/C2/C3 execution, release, target package acceptance, browser/crawler/CWV validation or legacy migration approved.
- RH/SEC/C/OD/E/B/G3-U remain traced (E1–E6 closed text only); no new competing ledger. TRIM-TODO-01–07 remain open research inputs. P4 cross-check P1/P3, existing #5/#7/#8/#9 and security/residual owners, without duplicating issues.

Closure: synchronize report/all affected TSVs/validator; D1–D7 checks, full validate.py and hashes rerun; retain original ID sets/Owner scope; exclusive diff and corrected remote SHA independently reviewed. #15 remains OPEN. No PoC or product implementation authorized.

### 7279776008 — markd3ng — 2026-11-30T13:23:27Z

## Scope Closeout P2 — PASS / FREEZE (research delivery only; 2026-11-30)

Final micro-correction accepted at [b9f1d003f7cb9b44c2b26bace13abcc5592f423a](https://github.com/Skyline-Gazer/Suntory/commit/b9f1d003f7cb9b44c2b26bace13abcc5592f423a), branch research/scope-closeout-p2. Independent API readback matches; 2 commits and 11 exclusive changed files vs 38ab2fb9. Read actual dependency/authorization/PoC/security/decision/residual TSVs, report, validation JSON and 20-entry SHA256SUMS. Independently topologically sorted 84 edges/48 nodes: acyclic authored graph. Agent reports 72/72 checks and 20/20 hashes PASS; local validator/hash not independently executed.

- [x] P2-D1: AUTH-01 authorization independent of candidate readiness; C2 specifically SP-08; Q-SP offline independent of Q-PKG; security subgate acceptance connects to overall acceptance; SP-07-BASE -> INCR; C3 output, not own prerequisite; evidence -> decisions -> SPEC/Gate B; G-P11-44 post-release only.
- [x] P2-D2: decision timing corrected; choices unapproved.
- [x] P2-D3: G-P11-21 and 66b basic legacy confidentiality mandatory; 66a full compatibility deferred; no legacy decrypt approval.
- [x] P2-D4: incremental BASE/INCR split.
- [x] P2-D5: C3 separate; Swup candidate only.
- [x] P2-D6: 25 original ODs + 8 derived traceable records.
- [x] P2-D7: 16 E1/E2 OPEN residuals.

Frozen research inputs: [report](https://github.com/Skyline-Gazer/Suntory/blob/b9f1d003f7cb9b44c2b26bace13abcc5592f423a/docs/analysis/2026-11-30-scope-closeout-p2.md), [evidence](https://github.com/Skyline-Gazer/Suntory/tree/b9f1d003f7cb9b44c2b26bace13abcc5592f423a/docs/evidence/2026-11-30-scope-closeout-p2). 82 Owner IDs, 39 original gates/40 dispositions (24 required security, 7 required architecture, 2 deferred, 1 removal verification, 6 N/A; ZERO actual PASS), 25 product ODs, 112 residuals, 16 E1/E2, 16 PoC rows, 8 authorization records.

### Binding residual handoff / P4 integration errata (OPEN, do not reopen frozen P2)
1. Q-PKG row still lists AUTH-04 in general gate_prerequisite despite explicit C2-only-SP-08 notes and graph. In integrated contract, use C1-only readiness for non-upgrade gates, C2 for SP-08; separate authorization from actual artifact availability. Reconcile graph and mapping before execution. AUTH-05/06/08 prerequisites and candidate evidence vs final acceptance must be explicit in execution plan. In particular E44/E45 SP-02/SP-10 -> ICR-OD-05-EVIDENCE represent executed candidate probes, not final PASS; split execution/evidence nodes from accepted gate nodes to avoid circular final acceptance with OD-05. Likewise C3/INCR independent evidence and decision before final contract acceptance. No experiment authorized here.
2. SEC-R11-11 P2 residual wording 'Analytics/comments remain OPTIONAL' is stale: F-44/F-57 KEEP (provider default none), F-71 OPTIONAL; preserve zero-extra-burden rule. P4 corrects derived integrated wording, not frozen records. F-55 activation mode differs from P1 (site-config default-off vs content-driven); reconcile with P1/P3 and keep both-state acceptance, SEC-R11-02 before enable. P4 pins P1 a4d32fbb, this P2 SHA and final accepted P3 SHA, not working tree copies.
3. All 112 original residuals (34 RH incl RH-33.5,35 SEC,8 C,8 OD,9 E,8 B,10 G3-U) and 16 E1/E2 traced; disposition does not equal closure. No SEC closed. OD-01/ICR-OD-11 and Q-SP qualification remain security assertion blockers; all applicable ODs/ICR-ODs unapproved, legacy basic policy unapproved, AUTH-07 full migration deferred. Mandatory legacy synthetic fixtures, all output/assets/tarball/log/cache negative tests, stale cleanup, no auto-public/decrypt/downgrade. Keep retained privacy/security boundaries.
4. AUTH-01..06/08 NOT_AUTHORIZED, AUTH-07 DEFERRED; no PoC, C0/C1/C2/C3, SP-07-INCR or real packed consumer verified; release/crawler/browser/CWV not verified. Seven TRIM-TODOs remain OPEN. Gate B, integrated SPEC, implementation and release remain blocked pending applicable decision/evidence/gates. Carry forward [original residual register](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7278942685) and [re-review](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7279588657).

P2 research delivery frozen; no additional P2 correction round. P4 remains blocked pending P3 independent freeze; binding integration errata must be resolved in P4 before any execution authorization. #15 remains OPEN. No product code change, issue closure, Project change, merge, PoC, SPEC, Gate B, adoption or release approved/executed.

### 7279588657 — markd3ng — 2026-11-30T13:15:44Z

## Scope Closeout P2 — D1–D7 re-review / 5 of 7 accepted (2026-11-30)

Follow-up to [P2 residual register](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7278942685). Reviewed remote HEAD [38ab2fb9ea7f45ee7b91f5ec39c44a2608a1f929](https://github.com/Skyline-Gazer/Suntory/commit/38ab2fb9ea7f45ee7b91f5ec39c44a2608a1f929), 2 commits vs 5876ccad, 18 changed paths exclusive to P2. Read actual report, dependency/authorization/decision/activation/PoC/security/E1-E2 TSVs, validator and validation JSON. Agent reports 58/58 and 20 hashes PASS, not independently executed/rehashed. Owner scope unchanged; 39 original gates/40 dispositions, 25 OD, 112 original residuals remain traced; 0 actual security PASS.

- [ ] **P2-D1 PARTIAL — cross-register dependency consistency.** The 62-edge graph is acyclic as authored, but authorization-ledger AUTH-01 prerequisites include AUTH-02/03/04 and Q-FIXTURE/Q-PKG, while AUTH-02 requires AUTH-01 and graph E04 AUTH-01 -> Q-FIXTURE. Separate permission from readiness, eliminate actual cross-register circular dependency. Connect SP-10-SECURITY -> SP-10 acceptance and SP-12-SECURITY -> SP-12 acceptance -> overall acceptance; no security pass without qualification. Add C2/AUTH-04 dependency specifically for SP-08 (not every non-upgrade experiment), SP-07-BASE -> INCR, fixture prerequisites for SP-10/12, evidence -> ICR-OD-05/08/10 -> SPEC/Gate B; distinguish candidate evidence collection from approved contract acceptance. Q-SP offline qualification must not require Q-PKG (mapping currently says Q-PKG). C3 artifact creation must not be prerequisite to its own authorization. Preserve pre-release vs post-release smoke distinction (G-P11-44); graph cannot let post-release check block publish. Validate combined model against authorization/decision/gate registers, not isolated DAG alone. Q-SP required security only, no new product execution blocker.
- [x] P2-D2: decision timing corrected; 19 PRE_SPEC, 3 POC_DEPENDENT, 2 scope-removed, 1 deferred; actual choices still unapproved.
- [ ] **P2-D3 PARTIAL — stale report and basic privacy scope.** G-P11-66a/b TSV correct, but report §4.2 line 198 still says whole G-P11-66 deferred. Synchronize all summaries and ensure G-P11-21 basic legacy metadata/asset fail-closed assertions remain minimum security scope; only detailed migration compatibility policy/tooling can defer. Mandatory synthetic negative fixtures; no legacy decrypt approval.
- [x] P2-D4: BASE/INCR strategy accepted; missing graph edges addressed under D1, no reopen of scope.
- [x] P2-D5: C3 independent, Swup provisional; missing graph edges addressed under D1.
- [x] P2-D6: 25 original product ODs and 8 derived traceable records; no inflation.
- [x] P2-D7: 16 E1/E2 open residuals with closure conditions.
- P4 integration errata: optional activation register F-55 says content-driven while P1 says site config default-off; reconcile per-feature mode with P1 and keep disabled/enable security tests. No extra full correction cycle for cross-task terminology.

Status CONDITIONAL_PASS. Narrow micro-correction D1/D3 only; synchronize report/affected TSVs/validator, rerun validation and checksums, push and read remote SHA; no product decisions approved, no PoC/C0 artifacts executed, no SEC/RH closures. Preserve full original traceability and P4 blocked until all P1–P3 frozen. No product change, merge, release, or Project status change.

### 7281085496 — markd3ng — 2026-11-30T14:15:28Z

## P4-B independent review — CONDITIONAL_PASS (research only)

Reviewed remote HEAD [ebd55f952e2f0b11c44e2fb4bb3a2bd6ce242799](https://github.com/Skyline-Gazer/Suntory/commit/ebd55f952e2f0b11c44e2fb4bb3a2bd6ce242799); 2 commits, 15 exclusive files. Independently read registers, validator, report; recomputed graph topology (154 edges/82 nodes, all topologically sorted) and exact applicability counts from both frozen P2 and P4-B. Agent reports 37 checks/13 hashes PASS and clone rerun; not independently executed/rehashed. Main authorization/readiness separation, C2-only SP08, OD05 probe sequence, Q-SP independence, security subgates, post-release smoke and legacy floor accepted.

- [ ] B-F1: decision register blocks_individual_poc_acceptance/blocked_gates must be enforced in combined graph or executable acceptance predicate, not merely SPEC/Gate B aggregate membership. E.g. OD-03 -> SP-05/06 final acceptance, ICR-OD-10 -> SP-09 final contract acceptance while candidate SP09 execution independent of C3. Model all applicable pairs (including derived records according to actual type), distinguish candidate experiment evidence vs final acceptance; preserve SP07-INCR independent evidence before OD08, no cycle; distinguish C3 artifact availability vs execution/results. Check missing/incorrect decision-gate links via negative mutation tests. Aggregate membership must enforce conjunction rather than allow an unapproved aggregate to pass. Do not create new product decisions or make optional experiment a mandatory candidate-start gate. Do not imply SEC-FIX-EXECUTED alone proves remediation; actual regression/negative assertions required.
- [ ] B-F2: T13 treats site config as final activation mode; Owner did not approve exact shape. Align with P4-A review: site config/content-driven candidates OPEN under per-feature P2-NEW-OD-04 register, default off and both-state acceptance, SEC-R11-02 before enable, no approved configuration shape.
- [ ] B-F3: actual p2_applicability column counts in both frozen P2 and P4-B: 24 REQUIRED_SECURITY / 7 REQUIRED_ARCH / 2 DEFERRED / 1 REMOVAL_VERIFICATION / 6 NOT_APPLICABLE_WITH_REASON = 40. Report's claim of 25 required security is incorrect. Count exact field values, assert full distribution, do not alter dispositions to fit counts.

Narrow micro-correction only; update generator/affected registers/report/validator/hash and push/readback. No reopening accepted items, no new audit, no product change, no PoC/OD approval, no other worktree changes. P4-B not yet frozen; A/C/D continue independently. P4-E blocked pending all four accepted. All original residuals and gate blockers remain open.

### 7281840741 — markd3ng — 2026-11-30T14:43:54Z

## P4-B — PASS / FREEZE (research reconciliation only)

Final micro-correction accepted at [d95bd0704225ad8d0d31b692d5af6e2b0a0b4aff](https://github.com/Skyline-Gazer/Suntory/commit/d95bd0704225ad8d0d31b692d5af6e2b0a0b4aff). API readback confirms one commit, 12 exclusive changed files vs ebd55f95. Independently topologically sorted 232 edges / 107 nodes; read actual decision/gate registers, aggregate membership, errata and validator. Agent reports 62 checks PASS and 13/13 checksums, including clone rerun; not independently executed/rehashed.

- [x] B-F1: all 46 decision-gate pairs from 29 blocking decision records accounted for: 44 direct acceptance edges and two separately modeled predicates (ICR-OD-08/SP-07-INCR; P2-NEW-OD-06/Q-PKG). OD-03/SP05+06 and OD-10/SP09 final acceptance edges confirmed; SEC-FIX regression node required; aggregate membership and 16 structural mutation tests recorded. Candidate execution is not final acceptance.
- [x] B-F2: F55 configuration shape OPEN, both candidates unapproved, P2-NEW-OD-04, default off/two-state/SEC-R11-02 preserved.
- [x] B-F3: exact 24/7/2/1/6 applicability counts; 40 dispositions, no actual security PASS.

P4-E minor metadata erratum: report/MC-01 describes 29 relationships / 27 direct edges; actual 29 blocking decision records expand to 46 decision-gate pairs (44 direct + 2 predicates). Correct derived integration statistics, not frozen files. Treat graph prerequisites/aggregate conjunction as structural model, not proof of executed acceptance. Preserve AUTH-08 regression gate and require actual positive/negative evidence; no security or product acceptance. Do not promote a TRIM-TODO reference into a new mandatory research execution gate without Owner authority. Retain all original residuals and authorization restrictions from P2 freeze. No further P4-B correction round.

Frozen report/evidence: docs/analysis/2026-11-30-scope-closeout-p4-b.md and docs/evidence/2026-11-30-scope-closeout-p4-b/ at the SHA above. P4-E waits for accepted A/C/D inputs. #15 remains OPEN. No code, merge, PoC, SPEC, Gate B, release or Project changes authorized.

## Issue #4

### 7278943962 — markd3ng — 2026-11-30T12:48:11Z

## Scope Closeout P3 — upstream remapping residual register / CONDITIONAL_PASS (2026-11-30)
Branch `research/scope-closeout-p3`, reviewed remote HEAD [c593f026](https://github.com/Skyline-Gazer/Suntory/commit/c593f026114c90bd8bf24f00f1fc166927500f05). [Report](https://github.com/Skyline-Gazer/Suntory/blob/c593f026114c90bd8bf24f00f1fc166927500f05/docs/analysis/2026-11-30-scope-closeout-p3.md) · [Evidence](https://github.com/Skyline-Gazer/Suntory/tree/c593f026114c90bd8bf24f00f1fc166927500f05/docs/evidence/2026-11-30-scope-closeout-p3).
Authority: [Owner decisions #3](https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7273847004), [scope delta #15](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7273858313), [ICR freeze](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7272847730). Base `422cf31e7aa0b4d5dda851062f13c31a34928b59`; product baseline `9df2a1a`. 58 KEEP / 15 OPTIONAL / 8 REMOVE / 1 DOC_ONLY; 20 deltas; 7 research TODOs OPEN. This records independent review findings, NOT new Owner scope/contract decisions, product implementation or security acceptance. No merge, adoption, release, or closure.

Independent API readback: 2 commits, 17 exclusive files; 184/184 Issues, 557/557 PRs and original buckets re-counted; actual remap TSVs and generator read. G3 PR states COVERED 374/CANDIDATE 48/PARTIAL 4/OBSOLETE 58/NOT_APPLICABLE 71/UNKNOWN 2. Counts are coverage, not validated technical applicability. Agent's 28/28 checks and 14 hashes not independently rerun.

### P3 correction checklist (all OPEN)
- [ ] **P3-D1** Generator incorrectly marks all 269 MERGED_UPSTREAM as MERGED_UPSTREAM_NOT_BASELINE (line 320). Separate upstream merge, ancestry/provenance, G3 coverage, runtime equivalence. Preserve frozen evidence; unknown if unsupported. Examples #718/#76/#304 COVERED but blanket not-baseline.
- [ ] **P3-D2** MIXED_SCOPE currently primary-only. Cover primary/secondary/shared, distinguish actual modified subset vs dependency/incidental. #229 F-50 REMOVE + F-64/F-65 KEEP, #699, music/sidebar/a11y, Memos/toolchain: split actual retained subset only; no automatic reuse.
- [ ] **P3-D3** Scope applicability orthogonal to technical disposition. COVERED not default adoption; PARTIAL review missing subset; OBSOLETE/SUPERSEDED check successor evidence; UNKNOWN targeted check; original G3/buckets preserved. Provide executable #4 screening and cross-statistics; no repeated blanket audit/adoption.
- [ ] **P3-D4** Use frozen R11/ICR + P2 35 SEC ledger as security authority. SEC-R11-06 confirmed conditional medium remains OPEN through Memos removal/negative tests; SEC-07 CDN not closed. Separate direct evidence from feature-associated and shared exposure (SEC-R11-04 283 PRs and 12 289 PRs are broad feature intersections, not direct defect matches). Multiple security duties per record; no single priority overwrites.
- [ ] **P3-D5** SD-09 external PlantUML service forbidden, not OPTIONAL_GATED; #304 research only, local rendering or defer. OPTIONAL per-site/page/content activation; disabled negative checks and shared costs; security before enabling.
- [ ] **P3-D6** Stable JOIN on Feature ID; use P1 delta mapping at eb56a2b1, preserve P3 old IDs as aliases; e.g. F-34 P1 D-03 vs P3 D-19, F-23 D-02 vs D-08, F-53 D-10 vs D-02, F-40 D-05 vs D-06. Synchronize all scope_delta_ids.
- [ ] **P3-D7** 184-10=174 not 172; SD-05 no retained dynamic images; SD-06 Mermaid KEEP/on-demand; SD-11 allPostMeta capability not approved endpoint; reconcile sanitize-html TV-05 vs SD-02 against fixed source; SEC-R11-06 not confirmed comment defect.

### Residual handoff (OPEN)
- Targeted verification 10 upstream Issues #654/#649/#615/#581/#471/#378/#208/#131/#91/#77 and 2 PRs #25/#393, with repository CuteLeaf/Firefly and type explicit. No re-grab/full re-audit. Original GAP/PARTIAL/UNKNOWN not reproduced; runtime/equivalence/security NOT_VERIFIED.
- Retained Bilibili/Bangumi/MAL/guestbook/ads/comments/diagrams/lightbox etc. scope does not authorize adoption. VNDB OPTIONAL with SEC-R11-02 before enablement; PlantUML local-only research. F-34/F-50 legacy fail-closed; F-48/F-70 removal + SEC-R11-06 negative tests; shared dependencies retained if consumed; removal candidates need absence tests. Preserve security obligations even when upstream closed/merged or feature removed.
- #4 consumes corrected 184/557 remaps only after P4 reconciliation; no actual adoption, issue closure or upstream submissions before existing gates. P3 is upstream remapping, not UX acceptance; seven TODOs remain Owner research backlog.

Closure: regenerate generator/TSV/report/validation, add D1–D7 regression assertions, rerun full validate-remapping.py and hashes, preserve keys/original technical states/20 deltas, exclusive diff and corrected remote SHA independently reviewed. Keep #4 OPEN.

### 7279996046 — markd3ng — 2026-11-30T13:32:37Z

## Scope Closeout P3 — FREEZE WITH BINDING ERRATA (research delivery only; 2026-11-30)

Final snapshot accepted as frozen research input at [6185a544d21481a48a83f7d33ac9fec4012d0236](https://github.com/Skyline-Gazer/Suntory/commit/6185a544d21481a48a83f7d33ac9fec4012d0236), branch research/scope-closeout-p3. Independent API readback confirms 2 commits/17 exclusive changed files vs 940c2915. Read actual 184 issue/557 PR rows, filters/cross-tab, 6 provenance rows, 15 activation rows, 35 SEC traceability, generator, validator, report and 28-entry checksum list. Agent reports 63 checks/28 hashes PASS; not independently executed/rehashed. No actual runtime/security PASS or adoption authorization.

D1 accepted: six recorded compare-behind ancestry samples (incl #304 plantuml target), 263 merged time-plausible NOT_VERIFIED, 288 not applicable; absence of artifact record != code absence. Compare evidence read, not independently repeated upstream API. D2/D6/D7 remain accepted. D3 data accepted: 38 candidate rows = 34 GAP + 4 PARTIAL; shared 263 = 128 superseded/83 covered/43 obsolete/6 N/A/3 gap; no covered/obsolete/superseded candidate. D4 structure accepted with evidence precision erratum below; all 35 SEC remain open/not passed. D5 per-feature disabled assertions and source hash accepted; actual tests unexecuted. D3/D4 not unconditional executable acceptance. No additional P3 correction round: binding corrections move to P4, not waived.

### Binding P4 errata (OPEN; block integrated handoff)
- [ ] P4-E-P3-01 reproducibility: actual generate-remapping.py unchanged vs 940c2915, still contains EXPECTED_ANCESTOR_VIA_UPSTREAM_BASELINE (line 300), old security_fields and SHARED_FOUNDATION_REVIEW early returns (432/448). Final TSVs differ from generator logic. Preserve frozen evidence, establish reproducible integrated generation/transform with correct logic and test against actual output; no regeneration from stale generator. Retain original IDs and histories.
- [ ] P4-E-P3-02 executable filter: downstream-filters ADOPTION_CANDIDATE uses nonliteral RETAIN/OPTIONAL/SHARED enum and excludes TRIM_RELATED retained subsets. Correct actual enum and explicit retained_subset_adoption_candidate clause; independent count 36 ordinary + 2 split (#641 and #32) = 38. Validate actual expression against rows, not merely asserted counts. Split scope only; no full PR adoption.
- [ ] P4-E-P3-03 evidence precision: direct-defect category still overclaims for some SEC-record edges: #348/#347/#346/#345 comment background style PRs marked SEC-R11-11/11b/11c DIRECT_DEFECT_EVIDENCE, #715 code group comments mapped to comment security. SEC-R11-11 is good practice, not itself confirmed defect. Require specific source evidence per direct-defect relation; downgrade unsupported labels to feature/shared/uncertain exposure, retain obligations and 35 source SEC states. 70 record count provisional, not confirmed direct-defect evidence; no new full audit. Recompute stats and test semantics.
- P4 bind P1 a4d32fbb and P2 b9f1d003 final frozen source SHAs. P3 source snapshot remains older P2 ledger/worktree activation copy; compare and reconcile deltas, SEC-R11-11 wording (F44/F57 KEEP provider none, F71 OPTIONAL), F55 activation mode/default-off/two-state, and maintain shared resources. No rewrite frozen P1-P3 files.

### Remaining downstream residuals (OPEN)
- 10 CuteLeaf/Firefly Issues #654/#649/#615/#581/#471/#378/#208/#131/#91/#77; 2 PRs #393/#25 targeted verification. No full upstream re-audit. 263 ancestry unknown, all 557 runtime equivalence NOT_VERIFIED, original GAP/PARTIAL/UNKNOWN not reproduced; reference/successor screening not closure.
- 38 review candidates provisional pending P4 executable filter and subsequent targeted verification; no actual adoption approved. 35 SEC traceable; SEC-R11-06 conditional medium Memos removal/negative regression, SEC-R11-07 retained analytics CDN SRI/pin, F55 SEC-R11-02 before enablement, all other retained and removal security obligations unchanged.
- Seven research TODOs open; local PlantUML only, no external rendering; legacy fail-closed mandatory, retained shared dependencies protected. No product code, PoC, SPEC, Gate B, release, upstream submission, issue closure or Project changes.

Frozen report: https://github.com/Skyline-Gazer/Suntory/blob/6185a544d21481a48a83f7d33ac9fec4012d0236/docs/analysis/2026-11-30-scope-closeout-p3.md
Evidence: https://github.com/Skyline-Gazer/Suntory/tree/6185a544d21481a48a83f7d33ac9fec4012d0236/docs/evidence/2026-11-30-scope-closeout-p3
P1/P2/P3 research snapshots now frozen; P4 final confirm/combine preparation may proceed, but no execution authorization or integrated acceptance until all binding errata reconciled. #4 remains OPEN.

### 7281938547 — markd3ng — 2026-11-30T14:47:37Z

## P4-C independent review — CONDITIONAL_PASS (2/3 binding errata)

Reviewed HEAD [7456ad815b5aea2bb9c127f4fc3e11d536aed21c](https://github.com/Skyline-Gazer/Suntory/commit/7456ad815b5aea2bb9c127f4fc3e11d536aed21c); API confirms branch, 2 commits, 34 exclusive files. Read actual transformation/validator, 107 reconciliation rows, 184/557 maps, filters, provenance, SEC traceability. Independently recomputed 38 candidates (34 GAP/4 PARTIAL), 15 retained direct edges/92 downgrades and 12 direct-defect records. Agent reports 37 checks/18 hashes and repeatable generation; not independently executed/rehashed.

- [x] P4-E-P3-01: frozen-input transform, no stale generator invocation; reproducibility structure accepted.
- [x] P4-E-P3-02: corrected actual enum/retained subset filter; 38 review candidates, not adoption approval.
- [ ] P4-E-P3-03 / C-F1: narrow recheck only the 15 remaining direct defect edges. #623 password-block feature request does not evidence SEC01/03/14b/14c mechanisms; #599/#600 Memos parent filtering is not SEC06 unsanitized HTML; #540/#542 VNDB feature creation is not traversal (#542 actual anchor .gitignore:6 contradicts rationale); #592 JSON-LD output is not unsafe serialization; #81/#83 generic Meili hardening is not specific master-key exposure. #595/#596 marked usage alone does not prove unsanitized sink; #606 wiki-link description exposure is distinct from SEC01 card excerpt fallback; #86 title specifically removes master key but retain only if exact source mechanism supported. Conservatively downgrade unsupported edges, including all if necessary; no target count, no new full audit. Preserve all 35 SEC states and obligations. Require specific defect/mechanism evidence, not code-surface existence. Use (record_type, upstream_number, sec_id) keys in generator/validator, not untyped number; remove always-true uniqueness assertion. Require actual exact triple set coverage and consistency. Recompute outputs/statistics/diffs, rerun deterministic transform/validation/hash, push/readback. Only P4-C exclusive paths, no reopening accepted items, no adoption/PoC/product changes.

P4-E carry forward final P2 ledger delta (7 strengthened legacy fixture p2_reason entries), authoritative_source refs still old in C traceability, SEC11 historical wording vs Owner KEEP, F55 exact shape OPEN as A/B frozen. Preserve historical fields, distinguish current integrated authority. No extra C correction outside C-F1. #4 OPEN, P4-E blocked until C/D accepted.

### 7282289780 — markd3ng — 2026-11-30T15:00:51Z

## P4-C — PASS / FREEZE (research reconciliation only)

Final C-F1 accepted at [d9bb681d2eed125996055dd0db5d056a397333c5](https://github.com/Skyline-Gazer/Suntory/commit/d9bb681d2eed125996055dd0db5d056a397333c5). Independent API readback confirms 3 commits and 15 exclusive changed files vs 7456ad81. Read actual generator/validator, 107 reconciliation records, frozen and derived 184/557 maps, SEC traceability. Independently computed exact frozen and reconciliation triple sets: 107 unique on both sides, no missing/extra. 106 downgrades (98 direct-feature, 3 shared, 5 associated), one retained PR86/SEC-R11-08e explicitly names removal of client Master Key config. This is mechanism-level association, not independently verified defect/remediation or adoption approval. All 35 SEC original fields identical (33 OPEN_NOT_PASSED/2 SCOPE_REMOVED_NOT_PASSED). 38 candidates preserved. Agent reports 37 checks/18 hashes PASS and deterministic rerun; not independently executed/rehashed.

- [x] P4-E-P3-01 reproducible transformation accepted.
- [x] P4-E-P3-02 executable screening accepted.
- [x] P4-E-P3-03/C-F1 evidence precision accepted; no minimum direct-defect count.

P4-E minor robustness errata: generator still has rec_index keyed by untyped upstream_number (lines179-192), unique-record statistics omit type; validator line191 compares a set with itself and V21 uses subset instead of exact equality. Independent checks find zero Issue/PR number overlap in the actual frozen data, exact triple coverage and no duplicates, hence no current-data impact. E must use typed lookup, (record_type,number) counts, list-length uniqueness and exact triple equality in its derived validation/transformation; do not edit frozen C. Carry forward earlier P4-E provenance reconciliation (7 final P2 legacy fixture p2_reason additions; historical old source refs/SEC11 wording vs current authority; F55 shape OPEN). No additional C correction round.

Retain 12 targeted verifications, 263 ancestry unverified, all 741 runtime unverified, 38 provisional review candidates, seven OPEN TODOs, all SEC/RH obligations. Frozen report and evidence at SHA above. #4 remains OPEN. A/B/C frozen; E waits D review. No adoption, code, PoC, SPEC, Gate B, release, merge or Project change authorized.
