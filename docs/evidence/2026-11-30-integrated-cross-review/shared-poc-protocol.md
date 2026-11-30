# Shared PoC Protocol — Integrated Cross-Review (definition only, not executed)

Status: **PROTOCOL PROPOSED — NOT EXECUTED**. This document defines the single shared packed-consumer PoC that a later authorized stage must run. It does not authorize execution, product changes, publishing, deployment, Trim or an Integrated SPEC.

Authority: Issue #15 / Brief §Shared PoC, R1–R11 frozen evidence, R11 `shared-poc-security-gates.md` and the P11 final freeze comment. Where this protocol and a frozen report disagree, the freeze stands and the disagreement is an erratum.

## 1. Purpose, scope and artifact governance

One PoC proves the integrated candidate architecture end-to-end. It must not re-run the eleven independent PoCs, and it must not be a union of eleven fixture sets with no shared assertions. Every gate consumes the same fixtures and the same primary tarball.

### 1.1 Artifact classes

| Class | What it is | Authority | Product mainline? |
|---|---|---|---|
| C0 disposable lab candidate | A build of the candidate design in an isolated experimental directory, produced only to create C1; never merged, published or referenced by product branches | Separate explicit authorization (later prompt); provenance recorded | No |
| C1 primary immutable tarball | One `suntory-theme` tarball `0.0.0-poc.N` built from C0; SHA-256 fixed for the whole run | Q-PKG | No |
| C2 second version | One additional version used only for upgrade/rollback | Q-PKG | No |
| C3 router variants | Four isolated builds (A Swup, B ClientRouter, C MPA, D MPA+native VT) from the same fixtures and pinned SHAs | Q-PKG + SP-09 | No |

**Circularity resolution.** The PoC does not require #5 product implementation, a Gate B approval or a published package. It requires C0 to exist, which itself requires a *separate* authorization that does not modify product mainline. Q-PKG is satisfied by C1. If no C0/C1 exists, every dependent gate is **INCOMPLETE**; the protocol does not manufacture a candidate from product code.

Provenance per artifact: source tree SHA, build command, toolchain versions, tarball SHA-256, date, and the class (C0/C1/C2/C3). No artifact may be replaced mid-run; a replacement starts a new run.

## 2. Fixed environment

| Item | Value | Rule |
|---|---|---|
| Node | 24.22.3 (engines floor 22.23.4) | pinned by `.nvmrc` and CI image |
| npm | 11.19.1 | pinned |
| pnpm | 10.34.9 | pinned |
| Astro | 7.4.13 | exact; see §2.1 |
| OS | Linux x64 glibc primary | musl and Windows are NOT_VERIFIED, not PASS |
| Browser | Chromium pinned by Playwright | WebKit/Firefox are separate NOT_VERIFIED items |
| Network | registry access only for install; build must not require external network | external failure is FAIL, not skip |
| Time | `TZ=UTC`; scheduled/expired use a pinned fake clock in assertions | no wall-clock dependence |

Recorded per run: tool versions, lockfile SHA-256, tarball SHA-256, OS/kernel, CPU count, load average.

### 2.1 Astro stable verification

Re-verified for this correction on 2026-11-30 from authoritative sources:

- npm registry `dist-tags.latest = 7.4.13`, `time["7.4.13"] = 2026-11-18T17:35:55.105Z`.
- GitHub release `astro@7.4.13` published `2026-11-18T17:33:44Z`.

Execution must repeat this check and record the observation timestamp. If the registry or release cannot be read, the version claim is **NOT_VERIFIED**; the PoC does not upgrade production Astro.

## 3. Isolation and safety rules

1. Fresh `mktemp -d` per gate; the run deletes only directories it created.
2. No `rm -rf` on a caller-supplied or pre-existing path; no recursive delete before containment validation.
3. `set -euo pipefail`; every `cd`, `cp`, `grep`, `curl`, `node` exit code checked. A failed read is never "absent".
4. `test -f` before every fixture assertion; missing fixture is INCOMPLETE.
5. Evidence copied out before cleanup; workdir path recorded.
6. Synthetic secrets only (`POC_SECRET_*`); zero occurrence in artifacts and logs.
7. No deployment, registry publish, external account or destructive test on a real user directory.

## 4. Consumer and fixture design

### 4.1 Consumer scaffolds

| ID | Manager | Locales | Base | Purpose |
|---|---|---|---|---|
| C-NPM-ROOT | npm | en | `/` | single-locale minimum |
| C-NPM-MULTI | npm | en + ja (partial) | `/` | full fixture matrix |
| C-PNPM-MULTI | pnpm | en + ja | `/` | manager parity |
| C-NPM-BASE | npm | en + ja | `/blog/` | subpath deployment (single canonical base) |
| C-UPGRADE | npm + pnpm | en | `/` | upgrade/rollback with hashes |
| C-ROUTER-A/B/C/D | npm | en + ja | `/` | four-router comparison on the same content |

`/blog/` is the only subpath used in this protocol; `/base/` is not a second alias. All URL assertions derive from the same base value.

### 4.2 Content fixtures (single shared set, frozen by Q-FIXTURE)

| Fixture | State | Required assertions |
|---|---|---|
| `public-en` / `public-ja` | public, real translation pair | canonical, hreflang, feed/sitemap/llms/mirror |
| `public-solo-ja` | public, no translation | no fake alternate; 404 on missing locale |
| `draft` | draft | no prod artifact; dev 200 |
| `scheduled` | future | absent in prod; dev 200 |
| `expired` | past expiry | absent everywhere, stale cleanup |
| `unlisted` | unlisted | HTML 200; absent from list/feed/sitemap/search/llms |
| `noindex` | noindex | HTML + meta; sitemap/JSON-LD excluded; feed/llms per OD-03 |
| `private` | private | no artifact, no dev preview by default |
| `invalid` | schema error | build fails, no artifact, validator exit 2 |
| `unknown` | unknown flag/value | build fails, no artifact |
| `draft-protected` | draft + password | no prod artifact; dev ciphertext only |
| `future-unlisted` | future + unlisted | no artifact until publish, then unlisted |
| `noindex-protected` | noindex + password | ciphertext + noindex; title-only cards; excluded sitemap/llms-full/mirror |
| `protected-empty-desc` | encrypted, no description | card must not show body (SEC-R11-01) |
| `protected-desc` | encrypted, explicit description | explicit description only if OD-02 allows |
| `protected-attachment` | bundle pdf + image | attachment never published |
| `cjk` | CJK title/tag/body | slug/URL/XML escaping/UTF-8; CJK search |
| `dup-a` / `dup-b` | duplicate URL slug | build fails naming both paths |
| `reserved-slug` | reserved segment | build fails |
| `rename-old` → `rename-new` | alias | stub, old URL out of sitemap, GUID behavior recorded |
| `delete` | deleted between builds | dist + Pagefind + feeds + llms pruned |
| `callout` | Markdown extension | HTML/feed/mirror degradation |

### 4.3 Taxonomy, locale and agent fixtures

- Shared term identity (`ai`) with per-locale labels; ja-only term; unregistered free tag; colliding pair; reserved segment; empty term.
- Translation set: complete pair, partial, orphan, same slug across locales.
- Agent tasks (R4): change site title, add a locale, toggle a feature, adjust a menu, update a config key; each must produce a minimal diff, no secret echo, deterministic validation.
- CJK search fixtures: zh and ja content with mixed technical terms; per-locale query must return zero cross-locale hits.

## 5. Prerequisites, dependencies and decision timing

### 5.1 Prerequisites (not gates)

| ID | Meaning | Blocks |
|---|---|---|
| Q-FIXTURE | Fixture generator and tree frozen; tree SHA-256 recorded; all matrices reference it | SP-02..SP-12 |
| Q-PKG | C1 primary tarball exists with provenance; C2 exists before SP-08 | SP-01..SP-12 |
| Q-SP | Scanner qualification passes the full residual set in §5.2 | SP-10, SP-12 only |

Dependency graph: `Q-FIXTURE -> Q-PKG -> SP-01..SP-12`; `Q-SP -> SP-10, SP-12`; SP-07 does not depend on Q-SP. A missing prerequisite yields INCOMPLETE, never PASS.

### 5.2 Scanner qualification (Q-SP) — full residual set

Q-SP must prove, with independent negative fixtures and exact reasons:

1. Per-surface `must_appear`: every expected hit present individually, not any-match.
2. Every `required_files` entry proven individually (at least 12), not by a broad glob.
3. Zero-byte required text is not scanned; empty gzip payload is not counted as scanned.
4. Alias vs target classification; allowed symlink is not double-counted.
5. Root symlink and internal symlink are INCOMPLETE unless explicitly allowed and inside root after realpath.
6. Incomplete glob/path/CLI validation is closed; unknown/empty marker, unknown ref, illegal surface/mode, absolute or `..` escape => 2; CLI bad args => 64.
7. Empty baseline expectation list => 2; a declared baseline expectation that does not reproduce => 2 with its name.
8. Full per-locale mandatory outputs: each locale's sitemap/feed/llms/mirror/pagefind entry is required, not just one locale.
9. Actual CLI codes observed: 0/1/2/3/64; CLI entry via realpath and via symlink.
10. Binary artifacts are `counted_not_scanned` and printed as NOT_VERIFIED; never PASS.
11. Public→protected and protected→public transition fixtures are scanned after each build.
12. Evidence integrity: `SHA256SUMS` for the scanner's own fixtures; no self-certifying result.

Until Q-SP passes, scanner output is not evidence of security acceptance.

### 5.3 Decision timing

| Class | Meaning | Examples |
|---|---|---|
| PRE_POC | Must be decided before C0/C1 and fixtures are built | config format (ICR-OD-01), identity model (ICR-OD-17), content root (ICR-OD-12), locale layout (ICR-OD-02), private semantics (ICR-OD-16), severity policy (ICR-OD-04) |
| POC_DEPENDENT | Cannot be decided without PoC evidence | attachment mechanism (ICR-OD-05), incremental default (ICR-OD-08), router choice (ICR-OD-10), scanner gate (ICR-OD-11) |
| FINAL_SPEC | Ratified together with the Integrated SPEC | all of the above plus OD-01..08 |

No PoC result approves a decision; it only supplies evidence. No PoC may implement the Integrated SPEC or fix product defects.

## 6. Gate definitions

Each gate: research references, residual references, prerequisites, fixtures, command design, positive controls, negative controls, expected result, verdict rule, evidence path, performance method, blocking level, SPEC impact.

Blocking: **P0** blocks release; **P1** blocks implementation start; **P2** advisory.

### SP-01 — Install, init, packaging boundary
- Refs: R1 PoC tarball; R9 §3/§5.3/§12; R11 G-P11-40..45, SURF-072/097/099; RH-05/24/25; SEC-R11-12.
- Prereqs: Q-PKG.
- Fixtures: C-NPM-ROOT, C-PNPM-MULTI, C-UPGRADE.
- Commands: `npm pack --json`; install from `../suntory-theme-0.0.0-poc.N.tgz` with npm and pnpm; build/check/preview; inspect file list, `files/exports/private/peerDependencies/engines`; grep for lifecycle scripts.
- Positive: both managers install/build/preview; exports resolve; engines match docs; tarball is whitelist-only; init fills only missing files; `--force` backs up.
- Negative: missing peer fails with a specific message; a tarball with `preinstall` is rejected; init does not overwrite; a tarball containing site content or fixtures fails.
- Expected: PASS only if every control executes and matches.
- Evidence: `poc/SP-01/{tarball.sha256,provenance.json,files.txt,install-*.log,build.log,preview.log,negative-*.log}`.
- Perf: 3 installs, median.
- Blocking: P0.
- SPEC impact: package/exports/files contract.

### SP-02 — Content model, schema and agent authoring
- Refs: R1 CC-1..3; R4 C1/C7/C9 + agent tasks; R3 §4; RH-18/20/22; SEC-R11-10d.
- Prereqs: Q-FIXTURE, Q-PKG.
- Fixtures: all content fixtures, duplicates, reserved slug, attachments; agent task set.
- Commands: `astro sync`; `validate-content --json`; isolated negative builds; agent task diffs.
- Positive: leaf/flat/bundle/page build; `image()` fatal; derived schema strict with `additionalProperties:false`; index shape; fixture hashes unchanged; each agent task yields a minimal deterministic diff with no secret echo.
- Negative: duplicate id fatal with both paths; reserved slug fails; unknown key fails (strict, no silent strip); missing root fails unless `allowEmptyContent`; empty existing root warns and builds; symlink inside content rejected.
- Expected: deterministic diagnostics; read-only validation.
- Verdict: PASS/FAIL/INCOMPLETE.
- Evidence: `poc/SP-02/{...}`.
- Blocking: P0.
- SPEC impact: content fields, severity, diagnostics.

### SP-03 — i18n, translation identity and CJK isolation
- Refs: R2 C-L1..L6/A1..A14 + CJK search; R1 CC-2; RH-01/02/03/08.
- Prereqs: Q-FIXTURE, Q-PKG.
- Fixtures: C-NPM-ROOT, C-NPM-MULTI; translation set; CJK set.
- Commands: build single/multi; compare route sets/bytes; resolve language links; Pagefind per `html lang`; zh/ja queries.
- Positive: single-locale no extra routes/JS; multi-locale tree; translationId; missing translation 404 or approved opt-in; full-load switch; html lang/dir; CJK queries hit only their locale.
- Negative: fallback rewrite disabled; duplicate locale rejected; uppercase rejected; cross-locale query zero hits; no fake variant pages.
- Evidence: `poc/SP-03/{manifest-*.json,urls.tsv,search-isolation.tsv,checks.log}`.
- Blocking: P0.
- SPEC impact: locale layout, prefix, translation identity.

### SP-04 — Routing, taxonomy, canonical and identity
- Refs: R5 §7-§9; R2 C-L5; R1 CC-3; identity model; RH-06/08/14/23.
- Prereqs: Q-FIXTURE, Q-PKG.
- Fixtures: taxonomy set, alias, base, rename/delete sequence.
- Commands: enumerate expected routes from the record; compare to files; inspect canonical/og:url; inspect rename/move/locale-collision behavior; request every route in preview.
- Positive: per-locale term pages; pagination self-canonical; query canonical to archive; alias stub with no body; base `/blog/` in every absolute URL; CJK encoding; slug change keeps storageId/translationId; file move follows the documented identity rule.
- Negative: same-locale collision fails; cross-locale same slug legal; empty term absent; protected term title-only; unknown 404; query redirect does not overwrite archive.
- Evidence: `poc/SP-04/{routes.tsv,identity.tsv,canonical.tsv,alias-*.html}`.
- Blocking: P0.
- SPEC impact: route topology and identity contract.

### SP-05 — Sitemap, RSS, Atom, SEO, GEO and validators
- Refs: R8 §6-§8 + validators; R5 §8; RH-07/15/17; OD-03/OD-08.
- Prereqs: Q-FIXTURE, Q-PKG.
- Fixtures: all states, base, multi-locale.
- Commands: parse XML with a standards parser; XSD/W3C validation where available; feed reader smoke; JSON-LD validator; assert every local URL; hreflang reciprocity; robots; discovery links; lastmod/lastBuildDate.
- Positive: 14 R8 invariants; per-locale required sitemap and feeds; `<language>`/`xml:lang`; deterministic empty feed; masking; reciprocal hreflang with x-default; no query URLs; og:locale.
- Negative: injected `</script>` escaped; fake alternate rejected; base-less URL fails; build clock fails; missing locale feed fails.
- Expected: validators that cannot run are recorded NOT_VERIFIED, not PASS.
- Evidence: `poc/SP-05/{sitemap-*.xml,rss-*.xml,atom-*.xml,validator-*.json,checks.json}`.
- Blocking: P0.
- SPEC impact: publishing outputs and conformance.

### SP-06 — LLM export and Markdown mirrors
- Refs: R7 §4.1-§4.8; OD-04; RH-19.
- Prereqs: Q-FIXTURE, Q-PKG.
- Fixtures: all states, every configured locale, base, rename/delete.
- Commands: fetch every locale's `llms.txt`, `llms-full.txt`, every mirror; parse; resolve every link; compare to the eligibility record; rebuild after rename/delete.
- Positive: every locale has all three classes; aggregate covers all eligible content (not N); deterministic order; mirrors clean; discovery links only for eligible pages; disabled mode zero artifacts.
- Negative: protected body/description/password never appears; draft/expired/private excluded; `:::encrypt` stripped; renamed/deleted removed; 404 stub rejected.
- Evidence: `poc/SP-06/{llms-*.txt,mirrors/,links.tsv,scan.json}`.
- Blocking: P0.
- SPEC impact: Owner-mandated export contract.

### SP-07 — Build, cache, invalidation, determinism
- Refs: R6 §5-§6; RH-09/10/12; ICR-OD-08.
- Prereqs: Q-FIXTURE, Q-PKG.
- Fixtures: ≥300 posts with images, bilingual subset; independent cacheDir.
- Commands: cold, warm full, warm incremental (when enabled), repeated builds; nine-class mutation script; manifest diff; corruption injection.
- Positive: **L1** semantic equality for enabled incremental; **L2** byte determinism for public artifacts; **L3** manifest comparison recorded; prune on delete/rename/draft/alias; success-only cache save; corrupt cache fails or recovers.
- Negative: encrypted artifacts drift and are recorded as an explicit exemption; `--force` does not serve stale pages; missing cache copy triggers cold path; no PASS from L1 alone when L2 is applicable.
- Expected: each layer reported separately with its own verdict; L3 is INCOMPLETE if L2 fails.
- Evidence: `poc/SP-07/{timings.tsv,manifests/,l1.tsv,l2.tsv,l3.tsv,corrupt-*.log}`.
- Perf: 5 cold + 5 warm, median and p95, load recorded; stage timings per R6 §6.
- Blocking: P0 determinism; P1 incremental.
- SPEC impact: incremental default.

### SP-08 — Upgrade, rollback, user-file protection
- Refs: R9 §5-§6; R1 INV-1; RH-25; SEC-R11-12.
- Prereqs: Q-PKG (C1 + C2).
- Fixtures: C-UPGRADE.
- Commands: hash all user files; install C2; build; roll back to C1; build; hash again; restore manifests/lockfile; `npm ci`/`pnpm install --frozen-lockfile`.
- Positive: only manifests/lockfile change; content/config/public/src unchanged; rollback builds; migration diagnostic for a removed key.
- Negative: removed key fails with a migration message naming it; downgrade never rewrites config; force backs up.
- Evidence: `poc/SP-08/{hashes-before.tsv,hashes-after.tsv,changed-paths.txt,rollback.log}`.
- Blocking: P0.
- SPEC impact: upgrade contract.

### SP-09 — Frontend runtime: four-router comparison
- Refs: R10 §3.9/§7; RH-02/27/28; ICR-OD-10; OD-07.
- Prereqs: Q-FIXTURE, Q-PKG (C3 with four variants).
- Fixtures: C-ROUTER-A/B/C/D with identical content, encrypted page, taxonomy, language switch.
- Commands: Playwright on each variant: 8-cycle navigation, back/forward, hash, language switch, taxonomy, encrypted open/leave/back; listener counts; scroll restore; theme state; focus; reduced motion; no-JS.
- Positive: no listener growth; scroll restore; theme/hue persist; no-JS readable; reduced motion respected; decrypted DOM cleared and not replayed; **all four variants measured with the same fixtures, pinned SHAs and comparable methods**.
- Negative: documentElement guard fixture rejected; decrypted text after back fails; protected prefetch fails; missing variant is NOT_VERIFIED, not PASS.
- Evidence: `poc/SP-09/{A,B,C,D}/results.json` + `comparison.tsv`.
- Perf: 4x CPU median of 4 navigations per variant; first-load payload; no cross-host comparison.
- Blocking: P1 (P0 decrypted-state).
- SPEC impact: router decision and replay contract.

### SP-10 — Security, privacy, publication eligibility
- Refs: R11 SURF-040..101; G-P11-20..25/30..33/50..53/60..66; security-gate-mapping; RH-13/14/29/30/31/32/33; SEC-R11-01..16.
- Prereqs: Q-FIXTURE, Q-SP, Q-PKG.
- Fixtures: protected article (empty + explicit description), protected album, protected attachment, protected cover, synthetic secret, transition fixtures.
- Commands: full dist scan; per-surface assertions; decrypt flows; public→protected and protected→public transitions; rotation; old frame; build-log and sourcemap scan; tarball scan; prefetch observation; navigation cleanup.
- Positive: zero plaintext in HTML/feeds/llms/mirrors/search/OG/JSON-LD/index; title-only card; sealed manifest; attachments absent; no secret in artifacts or logs; wrong password/tamper/cross-context fail closed; rotation invalidates caches and derived surfaces; old frame migrates or fails explicitly; browser KDF compatibility and resource limits recorded; offline guessing cost recorded.
- Negative: leak fixture detected; binary-only dist INCOMPLETE; zero-byte required fails; symlink INCOMPLETE unless allowed; a deliberately imported server module fails with a specific reason and renders no credential.
- Expected: coverage accounting complete; no PASS over unscanned bytes; all confirmed SEC findings remain OPEN unless a later authorized fix plus regression.
- Evidence: `poc/SP-10/{scan.json,surfaces.tsv,transitions.tsv,crypto-*.log,logs-scan.json}`.
- Blocking: P0.
- SPEC impact: eligibility and security contract.

### SP-11 — Performance, accessibility, browser compatibility
- Refs: R10 §14; R8 §7; RH-01/28.
- Prereqs: Q-FIXTURE, Q-PKG.
- Fixtures: multi-locale full content set.
- Commands: Playwright + axe; Lighthouse/CWV on home/post/taxonomy; WebKit/Firefox where available; keyboard and screen-reader smoke.
- Positive: no serious/critical **automated** violations on the agreed page set; no horizontal overflow at 390x844; reduced motion; LCP/INP/CLS recorded against explicit budgets (for example LCP ≤ 2.5 s p75 at 4x CPU on the reference fixture, INP ≤ 200 ms, CLS ≤ 0.1 — budgets are proposals, not approvals).
- Negative: baseline contrast defects fail until fixed; missing engine is NOT_VERIFIED; an axe-clean result is **not** a WCAG 2.2 AA conformance claim (manual checks and AT testing remain required).
- Evidence: `poc/SP-11/{axe.json,lighthouse.json,timings.tsv,browsers.tsv,manual-checklist.md}`.
- Blocking: P1.
- SPEC impact: performance/a11y floor and explicit unverified platforms.

### SP-12 — Diagnostics, error handling, negative tests
- Refs: R3 RH-33.1-5; R4 C7 + agent tasks; R9 D4; RH-16/22/33; SEC-R11-16.
- Prereqs: Q-PKG, Q-SP for scanner-related assertions.
- Fixtures: broken config, unknown key, bad YAML, missing root, empty root, unreadable file, missing schema, symlink, illegal CLI args.
- Commands: run every command against positive/negative fixtures; assert exit codes and messages; verify read-only behavior; repeat agent tasks with invalid input.
- Positive: diagnostics contain file+key+expected/actual+fix; exit codes 0/1/2/3/64 stable; missing schema says run sync; missing target is explicit; dev restart asserts the new served value.
- Negative: unreadable required input is FAIL/INCOMPLETE, never absent; a failing assertion propagates; secrets never echoed; agent-invalid input produces the same diagnostics, not a rewrite.
- Evidence: `poc/SP-12/{diagnostics/*.json,exit-codes.tsv,self-test.log,agent-negative.log}`.
- Blocking: P0.
- SPEC impact: diagnostics contract.

## 7. No circular gates

- SP-01 uses C1 from C0 in an isolated lab; it never requires #5, Gate B or a registry publish.
- G-P11-44 post-release smoke is a **separate future gate**, never a prerequisite for publishing or for SP-01..12.
- Q-SP qualifies the scanner offline; scanner results never gate Q-SP itself.
- A gate that needs an unimplemented feature reports INCOMPLETE; it neither skips silently nor authorizes a product change.
- Gate order is a dependency order, not an approval chain: SP-02 needs Q-FIXTURE/Q-PKG, not SP-01 PASS.
- No PoC result approves an Owner Decision; decisions are recorded separately.

## 8. Verdict and evidence format

- Each gate writes `results.json`: `{gate, verdict, commands:[{cmd,exit}], positive:{...}, negative:{...}, incomplete_reasons:[], prerequisite_versions:{...}, artifacts_sha256}`.
- PASS only when every listed positive and negative control executed and matched. Missing input, unreadable file, zero-byte required artifact, unexecuted control → INCOMPLETE. INCOMPLETE is never PASS.
- Top-level `SHA256SUMS` covers every evidence file; `sha256sum -c` must pass.
- Unverified browsers, platforms, scale and external consumers are reported as NOT_VERIFIED.

## 9. Explicit non-goals

No deployment, registry publish, PR adoption, Trim, production Astro upgrade, Integrated SPEC, product defect fix, product code change, real secrets, destructive test on a caller directory, or use of a research branch as a product branch.
