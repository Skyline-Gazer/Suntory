# P2 — Architecture, Security & Shared PoC Scope Closeout

- **Status: P2_REVIEW_READY — research scope closeout only; no PoC executed, no SPEC approved, no Trim implemented.**
- Branch: `research/scope-closeout-p2`
- Worktree: `/home/ian/workspace/Suntory-p2`
- Base: `422cf31e7aa0b4d5dda851062f13c31a34928b59` (`research/product-trim-decision`, from canonical `audit-and-analysis` `a1732e98`)
- Canonical remote: `https://github.com/Skyline-Gazer/Suntory`
- Date: 2026-11-30
- Authority: #3 Owner Decision register comment `7273847004`; #15 Owner Scope Delta `7273858313`; #15 ICR Freeze `7272847730`; #3 Matrix v2 acceptance `7267208979`.
- Evidence commit: `fb2fe0775b40bcc95ad45d15a3be186f915ef97d`
- Remote readback at evidence commit: `git ls-remote canonical refs/heads/research/scope-closeout-p2` = `fb2fe0775b40bcc95ad45d15a3be186f915ef97d` (MATCH)
- Exclusive paths: this report + `docs/evidence/2026-11-30-scope-closeout-p2/` only.

> This document applies the final Owner feature scope to the frozen R1–R11 / ICR research. It does **not** rewrite frozen findings, approve any Owner Decision, close any SEC/RH item, execute Shared PoC/C0/C1, modify product code, update Issues/Projects, merge, publish, or deploy. N/A, DEFERRED and NOT_VERIFIED are never counted as PASS.

---

## 0. Non-goals and method

- No re-run of R1–R11, Matrix v2, G0–G3 or Integrated Cross-Review.
- No new audit ledger: every row cites the original frozen ID and source SHA; only applicability, reason, residual risk, acceptance phase and owner decision need are added.
- No product scope approval beyond the Owner Decision register. The 20 proposal changes accepted by the Owner are treated as the final feature scope; everything else in the frozen research remains as found.
- No security closure. Removal of a feature changes the verification method, not the closure standard.
- No implementation detail is promoted to an approved decision. Candidate contracts remain candidates.

Evidence index:

| File | Content |
|---|---|
| `feature-scope-reconciliation.tsv` | 82 Feature IDs; proposal vs Owner decision; P2 effect |
| `research-scope-delta.tsv` | R1–R11 + ICR; original requirement, new applicability, risk, acceptance |
| `encryption-removal-impact.tsv` | 15 impact areas; categories A–E |
| `security-gate-applicability.tsv` | 39/39 G-P11 gates; no PASS |
| `icr-decision-applicability.tsv` | 25/25 OD/ICR-OD decisions |
| `icr-e1-e4-applicability.tsv` | ICR-E1–E4 closeout |
| `shared-poc-scope-mapping.tsv` | 16 rows: 15 gates with SP-07 split |
| `residual-handoff.tsv` | 112/112 residual records; no silent drop |
| `pre-poc-decision-register.tsv` | 25 original + 8 P2 decisions; blocking class |
| `native-capability-scope-delta.tsv` | 50/50 Native Capability rows |
| `removal-feature-register.tsv` | 8 REMOVE features; routes/assets/schema/absence |
| `source-manifest.tsv` | Source SHAs and readback method |
| `validate.py`, `validation.json`, `validation.log` | Executed structural validation |
| `SHA256SUMS` | Evidence integrity |

---

## 1. Executive summary

### 1.1 Final Owner scope

| Decision | Count | IDs |
|---|---:|---|
| KEEP | 58 | F-01,02,03,04,07,08,09,10,11,12,13,14,15,16,18,21,22,23,27,28,29,30,31,32,33,35,36,38,39,41,42,43,44,45,46,47,49,51,53,54,56,57,58,64,65,67,68,69,72,74,75,76,77,78,79,80,81,82 |
| OPTIONAL | 15 | F-05,06,17,19,20,24,25,26,37,40,52,55,59,66,71 |
| REMOVE | 8 | F-34, F-48, F-50, F-60, F-61, F-62, F-63, F-70 |
| DOC_ONLY | 1 | F-73 |
| **Total** | **82** | 81 product + 1 DOC_ONLY |

The Owner changed 20 of the 82 proposal recommendations: 7 OPTIONAL→KEEP, 5 REMOVE→KEEP, 2 REMOVE→OPTIONAL, 4 OPTIONAL→REMOVE, 1 KEEP→REMOVE (F-34), 1 DEFER→KEEP (F-82). 62 remain unchanged. `KEEP` means capability retention, not mandatory enablement of external services; `OPTIONAL` defaults off; activation modes and shared costs remain open.

### 1.2 What remains valid

- Site owns content/config/assets; one npm package `suntory-theme`; Astro native-first architecture; one Publication Record and one set of surface predicates.
- Markdown content, relative images, stable taxonomy/permalink, multilingual content/UI, sitemap, per-locale RSS/Atom, canonical/hreflang, `llms.txt`, `llms-full.txt`, per-page Markdown mirror, all eligible content per locale.
- Security and privacy boundaries, path containment, XSS discipline, supply-chain/package gates, scanner qualification, consumer upgrade/rollback without overwriting user content.

### 1.3 What loses applicability

- Article encryption (F-34), encrypted/standalone gallery (F-50), Memos/dynamics (F-48) and dynamic JSON API (F-70), sakura (F-60), Live2D (F-61), Spine (F-62), music player (F-63).
- Encryption-specific schema fields, decrypt UI, ciphertext cache, encrypted OG/masking, encrypted album resources, protected metadata policy for new content, and encryption acceptance gates G-P11-60–66 (N/A for new content; legacy migration only).
- Memos sanitization decision OD-06 and the encrypted-title-in-llms decision OD-04 become scope-removed; they are not approved, they are no longer applicable to new product behavior.

### 1.4 What still blocks Shared PoC

Only two product decisions are hard Shared PoC blockers:

1. **OD-01** — config secret boundary / RH-33.5. The current server-module claim is a confirmed reachable surface; no safe default exists. Security PoC and SPEC cannot be accepted without it.
2. **ICR-OD-11** — scanner qualification. Security gate credibility depends on Q-SP; SEC-R11-16 remains OPEN. No security PASS may be claimed before qualification.

One additional **authorization**, not a product decision, is required before artifacts exist: **P2-NEW-OD-06** (create C0/C1/C2/C3 under a separate authorization). It does not authorize product implementation.

Seven decisions are SPEC blockers but do not prevent executing the minimum PoC against candidates: ICR-OD-01, -02, -04, -07, -12, -16, -17. Two are PoC-dependent (ICR-OD-05, -08); two are migration-deferred (OD-02, OD-05); eight are implementation-deferred; one is release-deferred; two are scope-removed; one is deferred with no decision now.

### 1.5 Gate and residual statistics

| Set | Count | Result |
|---|---:|---|
| G-P11 security gates | 39 | 22 REQUIRED_SECURITY, 7 REQUIRED_ARCH, 1 OWNER_SCOPE_DEPENDENT, 2 DEFERRED, 1 REMOVAL_VERIFICATION, 6 N/A with reason; 0 PASS |
| ICR decisions | 25 | 2 BLOCKS_SHARED_POC, 7 BLOCKS_SPEC, 2 POC_DEPENDENT, 2 DEFER_TO_MIGRATION, 8 DEFER_TO_IMPL, 1 DEFER_TO_RELEASE, 2 N/A_SCOPE_REMOVED, 1 DEFERRED |
| Residual ledger | 112 | 34 RH (incl. RH-33.5), 35 SEC, 8 C, 8 OD, 9 E, 8 B, 10 G3-U; no silent drop |
| Native capabilities | 50 | 41 retained, 3 retained-reduced, 5 deferred, 1 removed |
| Shared PoC gates | 15 (+SP-07 split = 16 rows) | 15 included with qualifiers, 1 deferred (SP-07-INCR) |

### 1.6 Minimum Shared PoC

The minimum sufficient PoC covers the retained architecture and security spine, not every retained feature and not any removed feature:

- one package, site-owned content/config/assets, Content Layer + Integration, flat + leaf bundle + relative images;
- default + one non-default locale, translation identity, locale isolation, CJK search, no fallback rewrite;
- public/draft/scheduled/expired/unlisted/noindex/private/invalid/unknown eligibility; legacy encrypted/protected content excluded and fail-closed;
- HTML, lists/taxonomy/archive, sitemap, per-locale RSS/Atom, llms/llms-full/mirror, index export, Pagefind, public OG;
- scanner qualification, secret boundary, path containment, XSS, packaging, upgrade/rollback, diagnostics, a11y/performance on the agreed page set;
- base determinism L1/L2/L3. Incremental SP-07-INCR is deferred until ICR-OD-08 is authorized; router replacement and optional-feature enablement are deferred.

---

## 2. Provenance and frozen inputs

| Input | SHA / ID | Readback |
|---|---|---|
| Product baseline | `9df2a1a2ebe895c277ea267434476acff7758fd6` | `git cat-file` + `git ls-remote canonical refs/heads/main` |
| Firefly upstream | `5de25c40cf3778451107dd2508e869536dac27ad` | local object |
| Firefly-Docs | `f4559e6008040a86ca34981b2c1103dadffc9fb4` | external pinned reference |
| Research Brief + errata | `a1732e98a7297c2903807ccafd874421dc34fd04` | `git ls-remote canonical refs/heads/audit-and-analysis` |
| Matrix v2 | `ed769139d4cd8145c45d95013df5711a51dae592` | local object + ICR frozen manifest |
| Integrated Cross-Review | `40b52ec33e75250cd5418921227ac16cc5849ec1` | `git ls-remote canonical refs/heads/research/integrated-cross-review` |
| P2 base / proposal | `422cf31e7aa0b4d5dda851062f13c31a34928b59` | `git ls-remote canonical refs/heads/research/product-trim-decision` |
| R1–R11 | `181722bb`, `34b4670c`, `93b08710`, `3fe0da7a`, `0c4e09d7`, `b5e4a658`, `629ca2ac`, `5456ee8a`, `413d15d3`, `be145156`, `abe3409f` | 11/11 `git ls-remote canonical` MATCH |
| Owner Decision | #3 comment `7273847004` | `gh api` |
| Owner Scope Delta | #15 comment `7273858313` | `gh api` |
| ICR Freeze | #15 comment `7272847730` | `gh api` |
| Matrix v2 acceptance | #3 comment `7267208979` | `gh api` |

`source-manifest.tsv` records each readback method and result. No frozen report or evidence byte was modified.

---

## 3. Owner scope reconciliation

### 3.1 Final scope vs proposal

`feature-scope-reconciliation.tsv` is the 82-row register. Summary of the 20 changes:

| Change | IDs |
|---|---|
| OPTIONAL → KEEP | F-23 wallpaper, F-39 Mermaid, F-41 KaTeX, F-44 comments, F-49 friends, F-51 projects, F-65 lightbox |
| REMOVE → KEEP | F-22 ads, F-53 Bilibili, F-54 Bangumi, F-56 MyAnimeList, F-57 guestbook |
| REMOVE → OPTIONAL | F-40 PlantUML, F-55 VNDB |
| OPTIONAL → REMOVE | F-60 sakura, F-61 Live2D, F-62 Spine, F-63 music |
| KEEP → REMOVE | F-34 article encryption |
| DEFER → KEEP | F-82 allPostMeta |

### 3.2 Consequences that must not be misread

- **F-34 REMOVE** is the main architecture change. It removes the new protected/encrypted content state, not the obligation to keep legacy confidential content fail-closed.
- **F-50 REMOVE** removes the standalone and encrypted gallery, including album manifests/covers, but not article images or the image optimization pipeline.
- **F-48/F-70 REMOVE** removes the Memos/dynamic HTML injection point and the dynamic JSON API, but not the retained comment/guestbook capability (F-44/F-57).
- **F-82 KEEP** preserves the allPostMeta capability; it does not approve OD-07/ICR-OD-07 index consolidation or a duplicate-index implementation.
- **F-29 KEEP** preserves navigation; it does not approve Swup or ClientRouter. ICR-OD-10 remains unapproved.
- **F-40 OPTIONAL** forbids an external PlantUML rendering service. Local implementation may be deferred if the cost is too high (TRIM-TODO-01).
- **F-53/F-54/F-56 KEEP** and **F-55 OPTIONAL** retain external integration security obligations; KEEP does not mandate enabling external services.
- **F-35 KEEP** includes share poster retention with privacy obligations; **F-47 KEEP** includes series.
- **F-44/F-57 KEEP** retain comments/guestbook, including SEC-R11-11b pageKey validation.
- **F-22 KEEP** restores ads as a retained capability; it does not authorize third-party scripts by default. Zero-extra-burden still applies.

---

## 4. Encryption removal delta

### 4.1 Disposition model

Every encryption-related requirement is classified as one of:

- **A — no longer needs implementation**: encryption-specific capability that has no new-product equivalent.
- **B — privacy/trust boundary retained**: no automatic publication/decryption; draft/private/noindex/invalid/unknown semantics; public export predicates; secret/path/XSS/supply-chain boundaries.
- **C — must be deleted and negatively regressed**: code, schema, routes, assets, demos and caches that would otherwise leave a reachable surface.
- **D — shared defect that must still be fixed**: defects that survive feature removal or affect retained surfaces.
- **E — Owner migration/compatibility decision**: legacy ciphertext/protected content and asset disposition.

`encryption-removal-impact.tsv` covers 15 areas: schema/identity, eligibility, field allowlist, password/crypto/cache, article/resource output, search, sitemap, RSS/Atom, OG/poster, llms/mirror, incremental/cache, migration/upgrade/rollback, security gates/regression, third-party/path/XSS/supply-chain/scanner, and existing ciphertext/external copies.

### 4.2 What is no longer needed (A)

- `password`/`encrypted` schema fields and encryption-specific identity/cache coupling.
- Encrypt/decrypt implementation, KDF/nonce/frame format, password rotation, decrypt UI, sessionStorage password, ciphertext cache.
- Protected-state eligibility branches, encrypted album manifest/cover, encrypted OG placeholder/masking, encrypted-title-in-llms policy, encrypted feed mask.
- Encryption acceptance gates G-P11-60–65; G-P11-66 is deferred to the legacy migration decision; G-P11-50 becomes removal verification.
- OD-04 (encrypted title in llms) and OD-06 (Memos sanitizer) become scope-removed; they are not approved.

### 4.3 What remains (B)

- No automatic public release of legacy protected/encrypted content.
- No automatic decryption or plaintext publication.
- No silent downgrade of legacy password/protected fields to ordinary public content.
- Independent `draft`, `private`, `noindex`, `invalid`, `unknown` semantics.
- All public export predicates and field allowlists: HTML, lists, taxonomy, archive, search, sitemap, RSS/Atom, OG, JSON-LD, llms, mirror, index exports, logs/cache.
- Path containment, XSS, secret boundary, supply chain, scanner gates, and retained external integration security.
- Legacy ciphertext and external copies cannot be revoked by deleting the feature.

### 4.4 What must be deleted and negatively regressed (C)

`removal-feature-register.tsv` records the eight REMOVE features. The encryption/album/Memos removal assertions are:

- no password/encrypted schema field in the new content contract;
- no decrypt UI, no sessionStorage password, no ciphertext cache, no encrypted demo;
- no encrypted article renderer and no protected card body fallback;
- no gallery route, no album manifest/`urls.txt`, no album cover/asset leak;
- no `/dynamic` route, no Memos fetch/innerHTML, no `/api/dynamic.json`;
- no sakura/Live2D/Spine/music routes, assets, runtime or tarball entries;
- no stale ciphertext/plaintext/removed-feature artifact after full or incremental builds.

Absence is verified as a negative regression. It is **not** a security PASS.

### 4.5 Shared defects that remain (D)

| Defect | Disposition after F-34/F-50 |
|---|---|
| SEC-R11-01 protected card body fallback | Removal verification; private/draft cards must still never use body fallback |
| SEC-R11-03 deterministic crypto | Removal verification; re-activates only if Owner retains legacy read-only decrypt |
| SEC-R11-06 Memos HTML | Removal verification for F-48/F-70; not a sanitizer implementation |
| SEC-R11-13 album noindex | Removal verification for F-50 |
| SEC-R11-15 album resources | Removal verification for F-50 |
| SEC-R11-02 VNDB path traversal | Retained fix; F-55 OPTIONAL must be fixed before enablement |
| SEC-R11-04 new-post traversal | Retained fix; F-74 remains |
| SEC-R11-12 packaging | Retained fix; single package remains |
| SEC-R11-16 scanner | Retained qualification; hard Shared PoC blocker |
| SEC-R11-05a/b/c, 07, 08, 08b/d/e, 10a/b, 11b, 12b/c/d | Retained fixes or explicit dispositions |
| SEC-R11-T1/T2 | Retained design boundaries/docs |

No confirmed SEC is closed by this delta.

### 4.6 Fail-closed legacy migration candidate (E)

The Owner must choose the migration policy. The P2 candidate is:

1. **Default quarantine/invalid, not publication.** A legacy entry carrying `password`, encrypted/protected metadata, or encrypted-album markers is not rendered as public content. The build fails with a diagnostic naming each source path and the reason. No automatic password removal, no automatic decryption, no automatic `draft`/`private` rewrite.
2. **Explicit author migration only.** An optional command may list legacy entries and produce a proposed mapping (`draft: true` or `private: true`, or explicit deletion after review). It must require author confirmation, never overwrite user content, and never publish automatically.
3. **No read-only legacy decrypt by default.** If the Owner chooses to preserve a read-only decrypt path, G-P11-50/60–66 re-activate and must pass before any claim of legacy compatibility. The P2 recommendation is quarantine + explicit migration, not a new crypto implementation.
4. **Asset disposition.** Gallery/encrypted-album assets are quarantined or excluded from `dist` and the npm tarball; article images remain. Deletion must not remove author-owned content without a backup.
5. **Documentation limit.** Removing encryption does not revoke ciphertext already in Git history, feeds, indexes, caches, archives or third-party copies. The migration guide must state this plainly.

This is a candidate, not an approved policy. It is registered as `P2-NEW-OD-01` (content) and `P2-NEW-OD-02` (assets).

### 4.7 Security gate applicability

`security-gate-applicability.tsv` contains 39/39 gates. Distribution:

| Applicability | Count | Gates |
|---|---:|---|
| REQUIRED_SECURITY | 22 | 01,02,10–20,22,23,25,30–33,51,53 |
| REQUIRED_ARCH | 7 | 24,40–43,45,52 |
| OWNER_SCOPE_DEPENDENT | 1 | 21 |
| DEFERRED | 2 | 44,66 |
| REMOVAL_VERIFICATION | 1 | 50 |
| NOT_APPLICABLE_WITH_REASON | 6 | 60,61,62,63,64,65 |

No gate is marked PASS. G-P11-60–65 are N/A for new content because no encryption implementation exists; G-P11-66 is deferred to the legacy migration decision; G-P11-50 verifies the absence of a decrypt/sessionStorage path. If the Owner retains legacy read-only decrypt, 60–66 re-activate. G-P11-63 additionally records that deletion/rotation cannot retract external copies.

---

## 5. Cross-research scope delta

`research-scope-delta.tsv` covers R1–R11 and ICR. Every row keeps the original source SHA and requirement, then records new applicability, reason, residual risk, acceptance condition, owning issue and owner decision need.

### 5.1 R1–R11 summary

| Dimension | Source | P2 applicability | Main delta |
|---|---|---|---|
| R1 Content | `181722bb` | REQUIRED_ARCH + retained implementation | Protected/encrypted state and encrypted album removed; content ownership, identity, Markdown, relative images, attachments retained |
| R2 i18n | `34b4670c` | REQUIRED_ARCH | Encrypted locale variants removed; locale isolation, translation identity, no fallback rewrite retained |
| R3 Config | `93b08710` | REQUIRED_ARCH + REQUIRED_SECURITY | Encryption config keys removed; secret boundary (OD-01) remains a hard blocker |
| R4 AI-native | `3fe0da7a` | Retained implementation | Password/encrypted fields removed; F-82 KEEP; index consolidation open |
| R5 Taxonomy | `0c4e09d7` | Retained implementation | Protected-term case removed; stable taxonomy/permalink/series retained |
| R6 Build | `b5e4a658` | REQUIRED_ARCH | Encryption determinism exemption and encrypted cache removed; base determinism retained; incremental POC_DEPENDENT |
| R7 LLM export | `629ca2ac` | Retained implementation | Encrypted-title policy N/A; legacy protected hard-excluded; all-locale full export retained |
| R8 Publishing | `5456ee8a` | Retained implementation | Protected masking N/A for new content; legacy excluded; sitemap/feeds/canonical retained |
| R9 Packaging | `413d15d3` | REQUIRED_ARCH | Removed feature assets/demos and encryption demos removed from tarball; upgrade/rollback retained |
| R10 Frontend | `be145156` | Retained implementation | Removed runtime features; decrypt replay N/A; router decision open |
| R11 Security | `abe3409f` | REQUIRED_SECURITY + REMOVAL_VERIFICATION | Encryption/Memos/album gates become N/A or removal verification; confirmed SEC stay OPEN |
| ICR | `40b52ec3` | REQUIRED_ARCH + REQUIRED_SECURITY + OWNER_SCOPE_DEPENDENT | 25 decisions re-evaluated; 112 residual records dispositioned; no approval |

### 5.2 ICR-E1–E4

`icr-e1-e4-applicability.tsv` records the four freeze conditions:

- **ICR-E1 identity**: six-tuple candidate retained; path-only storageId, URL-only slug, optional declaredId, translationId, GUID option A provisional. Encryption identity removed. ICR-OD-09/-17 unapproved.
- **ICR-E2 eligibility**: protected/encrypted rows removed; private/draft/scheduled/expired/unlisted/noindex/invalid/unknown retained; one base predicate + field allowlists; OD-03 and ICR-OD-16 unapproved.
- **ICR-E3 security**: 39/39 gates dispositioned; encryption gates N/A/deferred/removal; no product security PASS; SEC and SEC-R11-16 OPEN; external copies non-revocable.
- **ICR-E4 decisions**: 25/25 re-evaluated; 2 hard Shared PoC blockers, 7 SPEC blockers, 2 PoC-dependent, 2 migration-deferred, 8 implementation-deferred, 1 release-deferred, 2 scope-removed, 1 deferred. PRE_POC labels are not treated as automatic blockers.

### 5.3 Residual ledger

`residual-handoff.tsv` contains 112/112 records from the ICR residual-traceability ledger:

| Class | Count | P2 treatment |
|---|---:|---|
| RH (incl. RH-33.5) | 34 | 62 retained-open / security-fix / migration-deferred rows overall; RH-13/RH-32 migration; RH-27 implementation; RH-29 security-open |
| SEC | 35 | Encryption/album/Memos items become removal verification; retained integrations/packaging/scanner remain fixes; no closure |
| C | 8 | C-01/C-03/C-04/C-06/C-08 scope-removed; C-02/C-05/C-07 retained |
| OD | 8 | OD-01 blocking; OD-02/05 migration; OD-03/07/08 implementation; OD-04/06 scope-removed |
| E (ICR-E1–E9) | 9 | E1–E6 closed text; E7–E9 open registered |
| B (ICR-B1–B8) | 8 | Retained backlog; removed-feature items split into removal verification |
| G3-U | 10 | Retained unknown; G3-U2 encrypted album flow removal verification |

No record is silently dropped. `CLOSED_TEXT` applies only to E1–E6, which were already closed in the frozen text; it does not close any product/security item.

### 5.4 Native Capability Matrix

`native-capability-scope-delta.tsv` covers 50/50 rows: 41 retained, 3 retained-reduced (lifecycle, sitemap, protected predicate), 5 deferred (incremental, editor GUI, JSON-LD, router, plus the existing deferred rows), 1 removed (encrypted transport). The custom-required mechanisms that survive are duplicate-identity fatal, locale-root generateId, shared eligibility predicate, attachment containment (pending ICR-OD-05), lifecycle adapter (only if router changes), config loader/merge, and scanner.

---

## 6. Shared PoC reconciliation

### 6.1 Applicability categories

`shared-poc-scope-mapping.tsv` uses the required categories:

- **REQUIRED_ARCH**: architecture/content/routing/publishing/build/packaging feasibility.
- **REQUIRED_SECURITY**: security/privacy boundaries and scanner.
- **OWNER_SCOPE_DEPENDENT**: depends on an unapproved decision or optional scope.
- **RETAINED_IMPL_ACCEPTANCE**: retained UI/performance/a11y.
- **REMOVAL_VERIFICATION**: removed-feature absence and legacy fail-closed.
- **DEFERRED**: not part of the minimum PoC.
- **NOT_APPLICABLE_WITH_REASON**: no new-product surface.

The original 15-gate mapping is preserved; SP-07 is split into `SP-07-BASE` (required) and `SP-07-INCR` (deferred/owner-dependent). Total rows: 16.

### 6.2 Minimum sufficient scope

**IN:**

- Q-FIXTURE, Q-SP; Q-PKG only under separate authorization.
- SP-01 install/packaging; SP-02 content/schema/attachments/duplicate diagnostics; SP-03 i18n/CJK; SP-04 routing/taxonomy/identity; SP-05 sitemap/feeds/SEO; SP-06 LLM exports/mirrors; SP-07-BASE build/determinism; SP-08 upgrade/rollback; SP-09 retained navigation (not four-router replacement); SP-10 security/privacy/eligibility; SP-11 retained UI a11y/performance; SP-12 diagnostics/negative tests.
- One package, site-owned content/config/assets, default + one non-default locale, public/draft/scheduled/expired/unlisted/noindex/private/invalid/unknown fixtures, legacy encrypted/protected absence fixtures, scanner qualification, path containment, secret boundary, packaging, upgrade/rollback.

**OUT / deferred:**

- SP-07-INCR until ICR-OD-08 and determinism fixes are authorized.
- Four-router canonical comparison / ClientRouter replacement (ICR-OD-10). Minimum PoC keeps Swup and tests retained navigation.
- Full enablement of all OPTIONAL features; only disabled zero-burden assertions are required.
- Full PlantUML local implementation; F-40 may be deferred if local cost is too high.
- Removed features: no implementation; absence verification only.
- Encryption/decryption implementation; legacy migration is a separate Owner decision.
- Release/deploy, registry publish, provenance smoke (G-P11-44) and real-crawler/AT/CWV release gates.

### 6.3 SP-07 split

| Subgate | Applicability | Condition | Verdict rule |
|---|---|---|---|
| SP-07-BASE | REQUIRED_ARCH | Cold/full + warm/full; L1 semantic, L2 byte, L3 manifest; stale cleanup; removed-feature steps absent | PASS only if L1/L2/L3 applicable gates are executed and reported; L3 INCOMPLETE if L2 fails |
| SP-07-INCR | OWNER_SCOPE_DEPENDENT | Opt-in after ICR-OD-08 and determinism fixes; 300-post scale; nine-class invalidation; no stale encrypted/removed artifact | Deferred; not part of the minimum PoC; no PASS by omission |

### 6.4 Decisions that actually block Shared PoC

| Decision | Why it blocks | Minimum resolution |
|---|---|---|
| OD-01 | Confirmed reachable server-module secret surface; no safe default | Approve safe boundary (remove server module + client default-deny + astro:env; guard as regression) |
| ICR-OD-11 | Scanner is the only leak gate; SEC-R11-16 OPEN | Complete Q-SP qualification; no PASS on unscanned bytes |
| P2-NEW-OD-06 (authorization) | C0/C1/C2/C3 do not exist; all gates would be INCOMPLETE | Authorize disposable lab artifacts separately; not product implementation |

### 6.5 Decisions that can be deferred

- **SPEC blockers (not PoC execution blockers):** ICR-OD-01 config format, -02 locale layout, -04 unknown-key severity, -07 index consolidation, -12 content root, -16 private semantics, -17 identity.
- **PoC-dependent:** ICR-OD-05 attachments, -08 incremental.
- **Migration-deferred:** OD-02 legacy metadata/resource policy, OD-05 legacy crypto policy; P2-NEW-OD-01/02.
- **Implementation-deferred:** OD-03 noindex polarity, OD-07 dev preview, OD-08 robots, ICR-OD-03 timezone, -06 taxonomy registry, -10 router, -13 schema route, -14 starter/init; P2-NEW-OD-04 optional activation, -07 PlantUML.
- **Release-deferred:** ICR-OD-09 GUID, G-P11-44 post-release smoke, P2-NEW-OD-03 asset/license disposition, P2-NEW-OD-05 SEC closure policy.
- **Scope-removed:** OD-04 encrypted llms title, OD-06 Memos sanitizer.

### 6.6 Product implementation acceptance gates

- All retained feature contracts from R1–R11, with the P2 scope deltas.
- 39/39 gate dispositions executed at their applicable phase; no N/A/DEFERRED/NOT_VERIFIED counted as PASS.
- Confirmed SEC fixes or removal + negative regression; no closure by scope alone.
- F-82 index capability retained; ICR-OD-07 interface/consolidation decided.
- OPTIONAL default-off zero-burden verified; external integrations security fixed before enablement.
- PlantUML local-only or deferred; no external rendering service.
- Package whitelist, upgrade/rollback, diagnostics, docs migration.

### 6.7 Release acceptance gates

- G-P11-42/43/44/45: two-version upgrade/rollback, pre-release real consumer, post-release smoke, tarball content.
- Registry install/provenance, both package managers, engines, license/NOTICE.
- Real crawler/SEO validators, XML/JSON-LD validators, browser/AT/CWV evidence.
- Documentation: removed features, legacy migration, encryption non-revocation, optional activation, security limits.
- No release claim of encryption/privacy that the product no longer provides.

---

## 7. Verification

`validate.py` executed against the evidence set. `validation.json` records counts, set equality, source readback and status checks. `validation.log` records the run.

| Check | Result |
|---|---|
| 39/39 original G-P11 gates | PASS (set equality; 0 missing, 0 extra) |
| 25/25 ICR decisions | PASS (set equality) |
| RH-01–RH-33 + RH-33.5 | PASS (34/34) |
| 112/112 residual records | PASS (set equality; no silent drop) |
| ICR-E1–E4 | PASS (4/4 rows) |
| 82/82 Feature IDs | PASS (58 KEEP, 15 OPTIONAL, 8 REMOVE, 1 DOC_ONLY; disjoint) |
| Scope Delta vs Owner IDs | PASS (every row uses the final Owner decision) |
| No unauthorized OD approval | PASS (no status is APPROVED; all decisions unapproved/deferred/scope-removed) |
| No false security PASS | PASS (no gate status is PASS; N/A/DEFERRED/NOT_VERIFIED distinct) |
| Source reference integrity | PASS (all cited SHAs in source manifest; 11/11 research refs match remote) |
| SHA256SUMS | Generated; `sha256sum -c` result recorded in `SHA256SUMS.check` |
| Git diff exclusive paths | PASS (only the two exclusive paths) |
| Remote SHA readback | Performed after push; result reported in delivery |

The validation distinguishes `APPLICABLE_NOT_PASSED`, `OWNER_DECISION_REQUIRED`, `DEFERRED_NOT_PASSED`, `NOT_APPLICABLE_NOT_PASSED`, `REMOVAL_VERIFICATION_REQUIRED`, and `SECURITY_OPEN_NOT_PASSED`. None is a PASS.

---

## 8. Residual risks and unverified items

- Legacy encrypted/protected content migration is not decided; the fail-closed candidate is not approved.
- SEC-R11-01/03/06/13/15 are removal verification, not closed; SEC-R11-02/04/12/16 remain fixes.
- Scanner qualification (Q-SP) is not complete; no security PASS is claimed.
- RH-01–RH-33 remain open or explicitly deferred; NOT_VERIFIED items remain NOT_VERIFIED.
- SP-07-INCR, four-router parity, full optional-feature enablement, release/crawler/browser/CWV evidence are not executed.
- The target package `suntory-theme` does not exist; R9 packed-consumer acceptance remains NOT_VERIFIED.
- External copies of ciphertext/history cannot be revoked; documentation must state the limit.
- F-82 KEEP does not approve index consolidation; F-29 KEEP does not approve a router; F-40 OPTIONAL does not approve an external rendering service.

---

## 9. STOP

**P2_REVIEW_READY.** This delta is ready for independent review and P4 Combine. It does not approve any Owner Decision, SPEC, Shared PoC, Trim implementation, PR adoption, package release, merge or deployment. The next authorized step is review of this scope handoff, then the Owner decisions classified in `pre-poc-decision-register.tsv`.
