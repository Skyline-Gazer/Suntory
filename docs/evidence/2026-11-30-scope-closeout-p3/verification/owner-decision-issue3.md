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
