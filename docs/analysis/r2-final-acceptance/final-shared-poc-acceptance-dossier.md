# Final Shared PoC Acceptance Dossier (`B2-W7-FINAL-ACCEPT`)

- **Generated at (UTC)**: `2026-12-07T01:55:00Z`
- **Authoritative Owner L4 Authorization**: `https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7468573713` (`ICR-OD-10 = D`, `Performance_Budget = B` with mandatory `0 B` router JS, `ICR-OD-08 = C`)
- **Delegated Final Exact-Digest Freeze (`OD-44`)**: `https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7468943277`
- **Candidate Lineage Root (`BLK-01=A`)**: `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` (zero `dev`/`main` graft)
- **Explicit Governance State**:
  - `execution_disposition`: **`TERMINAL_COMPLETE`**
  - `evidence_acceptance`: **`ACCEPTED`** (100% cloud CI `R2 candidate tests` PASS + substantive bot review closure + independent non-author `pro` QA `PASS`)
  - `gate_verdict`: **`READY_FOR_OWNER_OVERALL_SHARED_POC_ACCEPTANCE`** *(Owner Overall Shared PoC Acceptance is **NOT** claimed in advance; execution stops here awaiting actual Owner sign-off.)*

---

## 1. Single Final Frozen Candidate Identity (`poc.9` & `poc.10`)

| Artifact | SHA-256 | Bytes | Provenance / SRI |
|---|---|---:|---|
| `suntory-theme-0.0.0-poc.9.tgz` *(final candidate)* | `896ed2d009e50f25c33ca9bdc7b755914387d0804d1331c17ac9912d93fd8410` | `49,225` | `source_sha=683cbbcf3e72bf9db7cbfbae3e6c0006c1219c0e`, SRI `sha512-+18h16PyitnMHlcTV3QX15dH/KOMkSpEznmgKO6L+0py78WgWnkB3qGdh3fEnzoayUDAeyiZGh/8G6onCg0a8g==` |
| `suntory-theme-0.0.0-poc.10.tgz` *(upgrade overlay)* | `ae88f8e804b39ca39f93473d1bfc8d49623f26ce7f7fbaeaf54da92d66c1288e` | `49,383` | `source_sha=683cbbcf3e72bf9db7cbfbae3e6c0006c1219c0e`, SRI `sha512-9dVxylUi6ofISJjMUOsOLF5Ekz4N+IY7RpP3PnjeCBf0kagNeRgO07lvcYgGhUBJm9CN+bjHuS7zLWIjxi4pOg==` (4 declared C2 overlay diffs only) |
| `suntory-theme-0.0.0-poc.7.tgz` *(preserved)* | `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4` | `49,050` | Byte-identical to L3 freeze (`#7458891698`) |
| `suntory-theme-0.0.0-poc.8.tgz` *(preserved)* | `daf31914c4e5e6960a9f931b798d25ad9ab63486be3822a034c6670fa973b3d7` | `49,226` | Byte-identical to L3 freeze (`#7458891698`) |
| `suntory-theme-0.0.0-poc.5.tgz` *(preserved)* | `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2` | `17,827` | Byte-identical to frozen baseline |
| `suntory-theme-0.0.0-poc.6.tgz` *(preserved)* | `8ad22bc68619eb711fdd3243d5391d3ada1857dcf7b29423b998ba6b3470ad38` | `17,970` | Byte-identical to frozen baseline |

---

## 2. 100% Required Binding Gates `PASS` on Final Candidate (`poc.9` / `poc.10`, Zero Inherited PASS)

| Gate / WP | PR | Canonical Branch | Accepted Merge SHA | Cloud CI | Independent QA | Result on `poc.9` / `poc.10` |
|---|---|---|---|---|---|---|
| `B2-W6B-ROUTER-INTEGRATE` | #89 | `poc/r2-candidate-poc9` | `7b1294b6c45cbcebe9680a1a4af64f1bb94db6b3` | `47728382383` (`SUCCESS`) | `b2a18202` (`pro`) **`PASS`** | CSS-only `@view-transition` in packed `Base.astro`, `0 B` router JS, `179 B` gz source CSS, 12/12 `SHA256SUMS` |
| `B2-W6B-QPKG-QUAL` | #90 | `qualification/r2-qpkg-poc9` | `3214be0fcd7aa41e45fd066c8ee174c625e1d622` | `47729116262` (`SUCCESS`) | `04472a59` (`pro`) **`PASS`** | **9/9 PASS**: 46-file parity (`npm` + `pnpm`), 37-file byte-identical `dist/`, dev/build `@view-transition` parity, `poc.9->10->9` upgrade/rollback, RH-33, tamper & parity neg |
| `B2-W6-SP09-FINAL` | #92 | `r2/sp-09-final` | `c69313d7369b640ff49000987354846accee42ae` | `47730969341` (`SUCCESS`) | `32ccab7f` (`pro`) **`PASS`** | **`GATE_VERDICT = PASS`** (`9 PASS`, `1 N/A_BY_DESIGN`, `0 FAIL`): `0 B` router JS, `152 B` gz CSS, dev/build & subpath `/blog` parity, 9-cycle Chromium supported/reduced-motion/Pure-MPA fallback; SPA persistent-shell `N/A_BY_DESIGN` |
| `B2-W6B-REGRESSION-GATES` | #93 | `r2/poc9-binding-regression` | `fbb27934647891b293c1019e0ce04e5b1c2a1a73` | `47730934459` (`SUCCESS`) | `e77c2599` (`pro`) **`PASS`** | **42/42 PASS, 0 FAIL** across all 10 binding SP gates (`SP-01..08`, `SP-10`, `SP-12`, zero inherited PASS); explicit **`SP-12-SECURITY-ACCEPTED`** |
| `B2-W6-SP11-BUDGET-GATE` | #94 | `r2/sp-11-budget-gate` | `c7879d3635e2afe8bb2b7b1905e23098f6ac8a67` | `47731079952` (`SUCCESS`) | `8a3efdd3` (`pro`) **`PASS`** | **`BUDGET_ADJUDICATION = PASS`** (**19/19** frozen Option B ceilings): `3.01 s` std (`<= 8 s`), `111.67 s` / `108.96 s` scale-300 (`<= 165 s`), `0/652` L1/L2/L3 diffs, `0 B` router JS, `152 B` gz CSS (`<= 1,000 B` gz), `0` automated a11y violations across `357/357` HTML pages (`RH-28` non-WCAG disclosure + 3 PoC gaps documented as hard L5 blockers) |

---

## 3. Zero Open Blocking Security Gates

- **Q-SP v7 Leak Scan (`SP-10` on `poc.9.tgz`)**: `0` secret/private/draft/expired/scheduled leaks across all built text surfaces (`html`, `xml`, `txt`, `md`, `json`, `_pagefind` when enabled; `_pagefind` absent when disabled).
- **`ICR-OD-05` Option A Containment (`SP-02` & `SP-10` on `poc.9.tgz`)**: Eligible leaf-bundle assets published byte-identically; private/draft bundles copy `0` bytes; traversal, absolute path, percent-encoded escape, and symlink escape rejected fail-closed.
- **`RH-33` / `G-P11-30` Server Boundary (`SP-12` & `Q-PKG` on `poc.9.tgz`)**: Client `<script>` import of `suntory-theme/config` fails real `astro build` closed with `CONFIG_CLIENT_IMPORT_BOUNDARY` naming `suntory-theme/config` and `server-only-config`.
- **Legacy Quarantine & Preview Defaults (`OUT-0361`, `OUT-0387`, `OUT-0488`)**: Legacy encrypted/gallery markers fail closed; `devPrivatePreview` defaults `false` and is fail-closed in production; `G-P11-42` strict `OUT-0488` names removed keys on both `poc.9` and `poc.10`.
- **Security Subgate Verdict**: **`SP-12-SECURITY-ACCEPTED`**.

---

## 4. Corrected Delivery Ledger & Separate 25/25 Product Owner Decision Ledger

- **Merged R2 Delivery Ledger**:
  - Pre-L4 accepted WPs (`W1` 5 + `W2` 1 + `W3` 1 + `W4` 13 + `W5` 3 + `W6 OD08-BRIEF` 1 + `W7 CONSOLIDATE` #87): **25 merged WPs**
  - L4 Conditional W6B / Final W6 / Final W7 WPs (`#89` W6B integrate + `#90` W6B Q-PKG + `#92` SP09-FINAL + `#93` W6B regression + `#94` SP11-BUDGET-GATE + `#95` W7 final acceptance): **6 WPs** (**31 merged R2 WPs** upon `#95` merge)
  - CI Infrastructure PR (`#66`, `ci/r2-candidate-verification-base`, OD-47): **1 CI PR** (**32 merged R2 PRs total** upon `#95` merge)
- **Separate 25 Original Product Owner Decisions Ledger (`25/25 ADJUDICATED`)**:
  - `OD-01..OD-08` (`8/8` adjudicated) + `ICR-OD-01..ICR-OD-17` (`17/17` adjudicated, with final L4 rulings `ICR-OD-10 = D`, `Performance_Budget = B` + mandatory `0 B` router JS, and `ICR-OD-08 = C` recorded at `#15#issuecomment-7468573713`).

---

## 5. Parallel L5 Implementation Readiness Packet (Track B — OD-45)

- **PR #67** (`docs/l5-implementation-readiness-2026-12-06` -> `audit-and-analysis`, HEAD `933271a1a919db6ac15d5c76bd6c20f246774a4a`, state = `OPEN`, explicitly **`PROVISIONAL — NOT FROZEN / NOT RELEASED`**):
  - All 14 prior review threads substantively resolved (`unresolved=0`).
  - L4 rulings (`ICR-OD-10 = D`, `Performance_Budget = B` with `0 B` router JS, `ICR-OD-08 = C`) reconciled across `01-draft-product-spec.md`, `02-draft-implementation-plan.md`, and `03-first-stage-coding-packages.md`.
  - Programmatically verified against `origin/dev@4b9519372c18311b7a09ed38feff980aeff5d714`: 20/20 Owner deltas `D-01..D-20` aligned, all 241 `origin/dev` paths verified, 11/11 acyclic DAG (`L5-WP-01..L5-WP-11`), 23/23 concurrent pairs 100% pairwise disjoint.
  - Independent non-author QA (`f6d2c4ef`, `pro`): **`PASS`**.

---

## 6. Hard Stop Boundary (LOCKED Pending Owner Sign-Off)

Execution stops here. The following remain **LOCKED** until separate explicit Owner authorization on GH `#15`:
1. **Owner Overall Shared PoC Acceptance** (`GATE-OWNER-OVERALL-POC-ACCEPTANCE`)
2. **L5 `SPEC_FREEZE` / Gate B / PLAN acceptance** (and remaining product items `F-55` VNDB morphology & `#6` unresolved wallpaper/avatar asset replacement)
3. **General L5 product coding on `dev`**, `AUTH-07`, `main` release, npm publication, and production deployment.
