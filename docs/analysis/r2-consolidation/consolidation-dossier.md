# Wave 7 Shared PoC Consolidation Dossier (`B2-W7-CONSOLIDATE`)

- **Generated at (UTC)**: `2026-12-06T15:06:00Z`
- **Authorization Basis**: OD-30..OD-47 (`GH #15` comments `7455452521`, `7455606046`, `7456489450`), frozen planning baseline `84e06ad5cce7da3546ef87e1f64fccbf1e654ebe`, E-R2-N7-MIN-v1 (`eccb3165`), E-R2-002 v1.1 (`cf174c97`).
- **Candidate Lineage Root (`BLK-01=A`)**: `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` (zero `dev`/`main` graft).
- **Delegated L3 Exact-Digest Freeze (`OD-41`)**: `https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7458891698`

---

## 1. Frozen Immutable Candidate Artifacts

| Artifact | SHA-256 | Bytes | Provenance |
|---|---|---:|---|
| `suntory-theme-0.0.0-poc.7.tgz` | `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4` | `49050` | `source_sha=21626cc1631965b7fcefe85bfd6902ba2c1bfc7d`, `source_tree_sha=70eb17bf0625b3a2440105a895af751cc3045ad4`, SRI `sha512-fWVvEAn/JyMjHraf5bXvN2RzlugSIOuW9kG7aWhXyfwf0kxWvlt8Epn+RduMl5PPXU56QsL+LEy3MBae0kLcpA==` |
| `suntory-theme-0.0.0-poc.8.tgz` | `daf31914c4e5e6960a9f931b798d25ad9ab63486be3822a034c6670fa973b3d7` | `49226` | `source_sha=21626cc1631965b7fcefe85bfd6902ba2c1bfc7d`, `overlay_tree_sha=e38e0bbab2c76054765570afb40400b1bc7a41ca` (4 declared overlay files only) |
| `suntory-theme-0.0.0-poc.5.tgz` *(preserved)* | `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2` | `17827` | Byte-identical to frozen baseline |
| `suntory-theme-0.0.0-poc.6.tgz` *(preserved)* | `8ad22bc68619eb711fdd3243d5391d3ada1857dcf7b29423b998ba6b3470ad38` | `17970` | Byte-identical to frozen baseline |

---

## 2. Complete Accepted & Merged Canonical Delivery Ledger (24/24 L1–L3 WPs Complete)

All 24 L2–L3 work packages below passed cloud CI (`R2 candidate tests`), substantive bot review closure, and independent non-author QA (`PASS`), and were merged cleanly into their protected canonical branches under Ruleset `28763463`:

| Wave | WP ID | PR | Canonical Branch | Accepted Merge SHA | Key Outcome |
|---|---|---|---|---|---|
| **CI** | `OD-47` | #66 | `ci/r2-candidate-verification-base` | `a3bb6e38153a088de091ddbbdd985f87d1999b43` | Extended CI admission & Ruleset `28763463` for W2–W7 + W6B |
| **W1** | `B2-W1-PAGEFIND` | #56 | `fix/r2-wp-pagefind` | `9c045933d0131941df155c20c784cc20d1496ec5` | Multilingual/CJK Pagefind hook (`THEB-42` `done`) |
| **W1** | `B2-W1-SURFACES-FEEDS-INDEX` | #58 | `fix/r2-wp-surfaces-feeds-index` | `236ff9fa27820e7506f28fd619bbee032e258913` | Public surfaces, feeds, index-export (`THEB-41` `done`) |
| **W1** | `B2-W1-ATTACH-CONTAIN` | #59 | `fix/r2-wp-attach-contain` | `96a3b1f099ff97ec00aee275c40deaf5592922a9` | ICR-OD-05 Option A attachment containment (`THEB-43` `done`) |
| **W1** | `B2-W1-CONFIG-DIAG-SEC` | #60 | `fix/r2-wp-config-diag-sec` | `f1407d947867e902ff1085fcbff8cd2c3324ce76` | Config diagnostics, `devPrivatePreview`, RH-33 (`THEB-39` `done`) |
| **W1** | `B2-W1-TAX-ID-LEGACY` | #55 | `fix/r2-wp-tax-id-legacy` | `3d5d38d75da27d1837b2d5b3691fc8cf6b4138ef` | E-R2-002 v1.1 `urn:post:<id>:<locale>`, taxonomy, legacy (`THEB-40` `done`) |
| **W2** | `B2-W2-CANDIDATE-INTEGRATE` | #68 | `poc/r2-candidate-poc7` | `d9627d4da51c36cf848f7f6e7609e947c48f334c` | Integrated `poc.7`/`poc.8`, G-P11-40/SEC-R11-12 (`THEB-44` `done`) |
| **W3** | `B2-W3-QPKG-QUAL` | #69 | `qualification/r2-qpkg-poc7` | `45aa07481ea0df21d04dd5ea98ef17d13d396f09` | 8/8 npm+pnpm parity, upgrade/rollback, tamper neg (`THEB-45` `done`) |
| **W4** | `B2-W4-SP01` | #76 | `r2/sp-01-poc` | `cc903d21651d` | 11/11 PASS (G-P11-40, SEC-R11-12, OUT-0398/0399, 5 neg) |
| **W4** | `B2-W4-SP02` | #77 | `r2/sp-02-poc` | `bbbc47321a54` | 12/12 PASS (postSchema, OUT-0342, ICR-OD-05 Option A, 6 neg) |
| **W4** | `B2-W4-SP03` | #78 | `r2/sp-03-poc` | `e944003e4cf2` | 10/10 PASS (18 HTML, hreflang, CJK Pagefind `10 en + 6 ja`) |
| **W4** | `B2-W4-SP04` | #79 | `r2/sp-04-poc` | `d6c3730194e3` | 10/10 PASS (OUT-0347/0348/0349/0350, 12 reserved, 5 neg) |
| **W4** | `B2-W4-SP05` | #80 | `r2/sp-05-poc` | `970ed26b2bdf` | 15/15 PASS (OUT-0389/0408/0409/0414, OUT-0049 history, 10 neg) |
| **W4** | `B2-W4-SP06` | #72 | `r2/sp-06-poc` | `721902dd29bf` | 10/10 PASS (llms, mirror, OG/JSON-LD, index-export, OUT-0266) |
| **W4** | `B2-W4-SP07-BASE` | #81 | `r2/sp-07-base-poc` | `7def0058649c` | `GATE_ACCEPTANCE=PASS`; Scale-300 0/657 L1/L2/L3 diffs |
| **W4** | `B2-W4-SP08` | #73 | `r2/sp-08-poc` | `1536945c6f3a` | 9/9 PASS (npm+pnpm `poc.7->8->7`, G-P11-42 strict OUT-0488) |
| **W4** | `B2-W4-SP09-BASE` | #70 | `r2/sp-09-base` | `d7bb43beb8e9` | 9 MPA PASS + 4 `CANDIDATE_PROBE` deferred to `ICR-OD-10` |
| **W4** | `B2-W4-SP10` | #74 | `r2/sp-10-poc` | `676539cb5415` | 6/6 PASS (Q-SP v7 0 leaks, ICR-OD-05, OUT-0361, OUT-0387) |
| **W4** | `B2-W4-SP11` | #82 | `r2/sp-11-poc` | `742363bb0f30` | 11/11 PASS (std `4.41s`/0B JS, scale-300 `111.8s`, 361/361 a11y) |
| **W4** | `B2-W4-SP12` | #75 | `r2/sp-12-poc` | `caa088023c4e` | 7/7 PASS (`RH-33` client-import rejection, `SP-12-SECURITY-ACCEPTED`) |
| **W4** | `B2-W4-C3-ROUTERS` | #71 | `r2/c3-four-routers` | `d72befbf884a` | 4 distinct routers benchmarked (10-cycle headless Chromium) |
| **W5** | `B2-W5-PERF-PROPOSAL` | #83 | `research/r2-perf-proposal` | `fa4716372dbd` | Performance Budget Proposal (Option B recommended) |
| **W5** | `B2-W5-OD10-BRIEF` | #84 | `r2/brief-od10` | `3b8755033145` | `ICR-OD-10` Owner Decision Brief (Option D recommended) |
| **W5** | `B2-W5-SP07-INCR` | #85 | `r2/sp-07-incr` | `c12752ed3043` | Scale-300 warm rebuild (`0/652` diffs, `109`-file meta fan-out) |
| **W6** | `B2-W6-OD08-BRIEF` | #86 | `r2/brief-od08` | `9e0c30856536` | `ICR-OD-08` Owner Decision Brief (Option C recommended) |

---

## 3. L4 Owner Decisions Required to Close Shared PoC & Unlock L5 Product Implementation

Per `04-authorization-and-release-matrix.md` and `OD-41..OD-47`, execution now pauses cleanly at the L4 Owner Decision Gate awaiting explicit Owner rulings on 3 evidence-backed briefs:

1. **`ICR-OD-10` (Router Architecture — PR #84 `3b875503`)**:
   - **Recommended**: **Option D** — Hybrid MPA + CSS `@view-transition { navigation: auto; }` (`0 B` JS, `198 B` gz CSS, `333.97 ms` avg, `headMetadataSynced: true`, leak-immune, skips JS-router W6B risk).
   - Alternatives: Option B (`Astro <ClientRouter />`, `4.91 KB` gz JS, triggers full W6B `poc.9`/`poc.10`), Option C (`Pure MPA`, `0 B` JS/CSS, `72.46 ms`, skips W6B), Option A (`Swup`, not recommended).
2. **`Performance_Budget` (Numerical Budgets — PR #83 `fa471637`)**:
   - **Recommended**: **Option B** — Balanced / CI-Resilient (`<= 8.0 s` std, `<= 165 s` W6 scale-300 / `<= 30 s` L5, `0 B` Pure MPA JS/CSS invariant + `<= 15 KB` gz router JS & `<= 1.0 KB` gz router CSS delta, `<= 1,250 KB` Pagefind scale-300, `0` automated a11y violations + manual WCAG AA pre-GA).
3. **`ICR-OD-08` (`OUT-0425`/`OUT-0426` Incremental Build & Caching — PR #86 `9e0c3085`)**:
   - **Recommended**: **Option C** — Hybrid content-hash pre-check + CI cache of both `node_modules/.astro/` (`~540 KB`) and `.astro/` + Astro native full static build (`0` stale-cache risk across the empirically verified `109`-file metadata/related-posts fan-out).

---

## 4. L5 Product Implementation Readiness (Workstream I, OD-45)

Draft L5 Product Specification, Implementation Plan, and 11 Disjoint First-Stage Coding Packages (`L5-WP-01..L5-WP-11`, 82/82 matrix verified, 50 disjoint `origin/dev` paths verified) are staged on `audit-and-analysis` via **Draft PR #67** (`5feae6226471bae6907d1dbb60d10dcbf9475a31`). No L5 product coding has been started on `dev` or `main` pending Owner L4/L5 release.
