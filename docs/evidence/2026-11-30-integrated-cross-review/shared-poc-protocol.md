# Shared PoC Protocol — Integrated Cross-Review (definition only, not executed)

Status: **PROTOCOL PROPOSED — NOT EXECUTED**. This document defines the single shared packed-consumer PoC that the next authorized stage must run. It does not authorize execution, product changes, publishing, deployment or Trim.

Authority: Issue #15 / Brief §Shared PoC, R1–R11 frozen evidence, R11 `shared-poc-security-gates.md`. Where this protocol and a frozen research report disagree, the freeze stands and the disagreement is an erratum, not a silent overwrite.

## 1. Purpose and scope

One PoC proves the integrated candidate architecture end-to-end. It must not re-run the eleven independent PoCs, and it must not be a union of eleven fixture sets with no shared assertions. Every gate consumes the same packed tarball, the same consumer scaffold and the same fixture content.

Unit under test: one local packed tarball of the candidate theme (`suntory-theme`, version `0.0.0-poc.<n>`), installed from a local `.tgz` file — never a workspace link, never a registry version.

If the candidate package does not exist at execution time, every gate that requires it reports **INCOMPLETE**, never PASS. Definition-only gates (schema shape review, matrix conformance) may still be assessed.

## 2. Fixed environment

| Item | Value | Rule |
|---|---|---|
| Node | 24.22.3 (also record the `engines` floor 22.23.4) | pinned by `.nvmrc` and CI image |
| npm | 11.19.1 | pinned |
| pnpm | 10.34.9 | pinned |
| Astro | 7.4.13 | exact in all manifests and lockfiles |
| OS | Linux x64 glibc primary | musl and Windows are NOT_VERIFIED, not PASS |
| Browser | Chromium (Playwright pinned) | WebKit/Firefox are separate NOT_VERIFIED items |
| Network | registry access allowed only for install; build must not require external network | any external fetch failure is FAIL, not a skip |
| Time | fixed `TZ=UTC` and a pinned fake clock for scheduled/expired fixtures | no wall-clock dependence in assertions |

Recorded per run: `node -v`, `npm -v`, `pnpm -v`, `npx astro --version`, lockfile SHA-256, tarball SHA-256, kernel/OS, CPU count, load average.

## 3. Isolation and safety rules

1. Every gate runs in a fresh `mktemp -d` directory owned by the run; the run deletes only directories it created.
2. No `rm -rf` on a caller-supplied or pre-existing path. No recursive delete before containment validation.
3. `set -euo pipefail` in every script; every `cd`, `cp`, `grep`, `curl`, `node` exit code is checked. A failed read is never treated as "absent".
4. Before an assertion, its fixture must pass `test -f`; a missing fixture is INCOMPLETE.
5. Evidence is copied out of the workdir before cleanup; the workdir path is recorded but not required afterwards.
6. Synthetic secrets only (`POC_SECRET_*`), never real credentials. Scans must prove zero occurrence in artifacts and logs.
7. No deployment, no registry publish, no `npm publish --dry-run` that mutates state, no external account.

## 4. Consumer and fixture design

### 4.1 Consumer scaffolds

| ID | Manager | Locales | Base | Purpose |
|---|---|---|---|---|
| C-NPM-ROOT | npm | en only | `/` | single-locale minimum, install/build/check/preview |
| C-NPM-MULTI | npm | en + ja (partial) | `/` | full fixture matrix |
| C-PNPM-MULTI | pnpm | en + ja (partial) | `/` | manager parity |
| C-NPM-BASE | npm | en + ja | `/blog/` | subpath deployment |
| C-UPGRADE | npm + pnpm | en | `/` | upgrade/rollback with user-file hashing |

Scaffolds are generated once by a script; each gate receives a pristine copy. No gate edits another gate's consumer.

### 4.2 Content fixtures (single shared set)

| Fixture | State | Required assertions |
|---|---|---|
| `public-en` / `public-ja` | public, real translation pair | canonical, hreflang, feed/sitemap/llms/mirror |
| `public-solo-ja` | public, no translation | no fake alternate, 404 on missing locale |
| `draft` | draft | no production artifact; dev 200 |
| `scheduled` | published in the future | absent in prod; dev 200 |
| `expired` | expiresAt in the past | absent everywhere incl. stale files |
| `unlisted` | unlisted | HTML 200; absent from lists/feeds/sitemap/search/llms |
| `noindex` | noindex | HTML + meta robots; sitemap/JSON-LD excluded; feed/llms per OD-03 |
| `protected-empty-desc` | encrypted, no description | list card must not show body (SEC-R11-01) |
| `protected-desc` | encrypted, explicit description | explicit description only if OD-02 allows |
| `protected-attachment` | bundle with pdf + image | attachment never published |
| `cjk` | CJK title/tag/content | slug/URL/XML escaping/UTF-8 |
| `dup-a` / `dup-b` | duplicate id | build fails with both paths |
| `reserved-slug` | slug equals a reserved segment | build fails |
| `rename-old` → `rename-new` | rename with alias | alias stub, old URL out of sitemap, feed GUID behavior recorded |
| `delete` | deleted between builds | dist + Pagefind + feeds + llms pruned |
| `callout` | Markdown extension fixture | HTML/feed/mirror degradation per surface |

### 4.3 Taxonomy fixtures

Shared term identity (`ai`) with different labels per locale; one term only in ja; one unregistered free tag; one colliding pair (`a,b` vs `a:b`); one reserved-segment term; one empty term.

## 5. Prerequisites that are not gates

**Q-SP: Scanner qualification (SEC-R11-16).** Before any scanner result is used as acceptance evidence, the v3 scanner must pass an independent qualification: zero-byte required file, unknown/empty marker, required path escape, root symlink, `allow_symlinks` bypass, per-surface positive control, missing baseline expectation, CLI via symlink, illegal mode/args, and a full coverage accounting where binary files are `counted_not_scanned` and a binary result can never be printed as PASS. Until Q-SP passes, scanner-based gates report INCOMPLETE and cannot block other gates' functional verdicts.

**Q-PKG: Candidate package exists.** Local tarball built from the candidate source, SHA-256 recorded. Until then, SP-01..SP-11 are INCOMPLETE.

**Q-FIXTURE: Fixture generator frozen.** Fixture tree SHA-256 recorded once; gates must not regenerate it differently.

## 6. Gate definitions

Each gate: research references, residual references, prerequisites, fixtures, command design, positive controls, negative controls, expected result, verdict rule, evidence path, performance method, blocking level, SPEC impact.

Blocking levels: **P0** blocks release; **P1** blocks implementation start; **P2** advisory for this round.

### SP-01 — Install, init, packaging boundary
- Refs: R1 PoC tarball; R9 §3/§5.3/§12; R11 G-P11-40..45, SURF-072/097/099; RH-05/24/25; SEC-R11-12.
- Prereqs: Q-PKG.
- Fixtures: C-NPM-ROOT, C-PNPM-MULTI, upgrade scaffold.
- Commands: `npm pack --json`; `npm install ../suntory-theme-0.0.0-poc.N.tgz` and `pnpm add ...`; `npm run build`, `npm run check`, `npm run preview`; inspect tarball file list; inspect `package.json` `files/exports/private/peerDependencies/engines`; grep tarball for template/src/content/lifecycle scripts.
- Positive: install+build+preview succeed; exports resolve; engines match docs; tarball contains only whitelisted runtime files; init fills only missing files; `--force` backs up first.
- Negative: install with a deliberately missing peer fails with a specific message; a tarball with a `preinstall` script is rejected by the gate; an init over an existing file does not overwrite; a tarball containing `src/content` sample content fails.
- Expected: PASS only if every positive and negative control behaves as stated.
- Verdict: PASS/FAIL/INCOMPLETE (no tarball).
- Evidence: `poc/SP-01/{tarball.sha256,files.txt,install-npm.log,install-pnpm.log,build.log,preview.log,negative-*.log}`.
- Perf: install wall time recorded (3 runs, median); not a cross-machine benchmark.
- Blocking: P0.
- SPEC impact: confirms package/exports/files contract.

### SP-02 — Content model and schema
- Refs: R1 CC-1..CC-3; R4 C1/C7/C9; R3 §4; RH-18/20/22; SEC-R11-10d.
- Prereqs: Q-PKG, Q-FIXTURE.
- Fixtures: all content fixtures + `dup-a/dup-b` + `reserved-slug` + attachments.
- Commands: `pnpm astro sync`; `node validate-content --json`; build each negative fixture in isolation.
- Positive: leaf bundle + flat md + page bundle + data files build; image() validation catches missing image; derived JSON Schema contains `additionalProperties:false`; index shape matches contract; fixture hashes unchanged before/after validation.
- Negative: duplicate id fails with both paths and non-zero exit; reserved slug fails; missing required field fails with file+path; unknown key behavior matches ICR-OD-04 decision; symlink inside content tree is rejected.
- Expected: deterministic diagnostics; no write to fixtures.
- Verdict: PASS/FAIL/INCOMPLETE.
- Evidence: `poc/SP-02/*`.
- Perf: schema sync time recorded.
- Blocking: P0.
- SPEC impact: freezes content contract fields and diagnostics.

### SP-03 — i18n and translation identity
- Refs: R2 C-L1..L6/A1..A14; R1 CC-2; RH-01/02/03/08.
- Prereqs: Q-PKG.
- Fixtures: C-NPM-ROOT, C-NPM-MULTI; `public-en`/`public-ja`/`public-solo-ja`.
- Commands: build single and multi; compare route sets and bytes; resolve every language link; `astro check`.
- Positive: single-locale produces no locale-prefixed routes/stubs/runtime; multi-locale produces `/` and `/ja/` trees; translation pair shares translationId; missing translation returns 404 (or the approved opt-in behavior); language switch is a full navigation; html lang/dir correct.
- Negative: content fallback rewrite disabled (a missing ja page must not render en body); duplicate locale config rejected; uppercase locale rejected/normalized per contract; cross-locale leakage test returns zero.
- Verdict: PASS/FAIL/INCOMPLETE.
- Evidence: `poc/SP-03/{manifest-*.json,urls.tsv,checks.log}`.
- Perf: single-locale artifact/JS delta recorded.
- Blocking: P0.
- SPEC impact: freezes locale layout, prefix policy, translation identity.

### SP-04 — Routing, taxonomy, canonical
- Refs: R5 §7-§9; R2 C-L5; RH-06/08/14/23.
- Prereqs: Q-PKG.
- Fixtures: taxonomy set, alias fixture, base scaffold.
- Commands: enumerate expected routes from the content model; compare to built files; parse canonical/og:url; request every route through preview; inspect reserved segments.
- Positive: term pages exist per locale with real members; pagination self-canonical; query view canonical to archive; alias stub meta-refresh+noindex+canonical, no body; base `/blog/` appears in every absolute URL; unregistered tag works; CJK slug percent-encoded.
- Negative: collision fails build; empty term generates no page; protected term page shows title only; unknown URL returns 404; query redirect does not overwrite the real archive file.
- Verdict: PASS/FAIL/INCOMPLETE.
- Evidence: `poc/SP-04/{routes.tsv,canonical.tsv,alias-*.html}`.
- Blocking: P0.
- SPEC impact: freezes route topology and canonical rules.

### SP-05 — Sitemap, RSS, Atom, SEO, GEO
- Refs: R8 §6-§8; R5 §8; RH-07/15/17; OD-03/OD-08.
- Prereqs: Q-PKG.
- Fixtures: all states + base scaffold.
- Commands: parse XML with a standards parser; assert invariants; grep every local URL; compare sitemap set to expected; validate hreflang reciprocity; check robots; check discovery links; check JSON-LD escaping; check lastmod/lastBuildDate.
- Positive: 14 R8 invariants; per-locale feeds; `<language>`/`xml:lang`; deterministic empty feed; feed masking for protected; sitemap excludes draft/expired/unlisted/noindex/protected; hreflang only real pairs with x-default policy; no query URLs in sitemap; og:locale underscore form.
- Negative: injected `</script>` title stays escaped; a fake alternate pair is rejected by the assertion; base-less absolute URL fails; build clock in lastBuildDate fails.
- Verdict: PASS/FAIL/INCOMPLETE.
- Evidence: `poc/SP-05/{sitemap-*.xml,rss-*.xml,atom-*.xml,checks.json}`.
- Perf: feed/sitemap generation time recorded.
- Blocking: P0.
- SPEC impact: freezes publishing outputs.

### SP-06 — LLM export and Markdown mirrors
- Refs: R7 §4.1-§4.8; OD-04; RH-19.
- Prereqs: Q-PKG.
- Fixtures: all states, multi-locale, base, rename/delete sequence.
- Commands: fetch `/llms.txt`, `/{locale}/llms.txt`, `/{locale}/llms-full.txt`, every mirror; parse; resolve every link; compare against the eligibility record; rebuild after rename/delete.
- Positive: every locale has all three artifact classes; aggregate covers all eligible content (not N); deterministic order; no build timestamp; mirrors clean; discovery links only for eligible pages; disabled mode produces zero artifacts.
- Negative: protected body/description/password never appears; draft/expired excluded; `:::encrypt` stripped; renamed path removed; deleted path removed; a 404-Response stub is rejected as residue.
- Verdict: PASS/FAIL/INCOMPLETE.
- Evidence: `poc/SP-06/{llms-*.txt,mirrors/,links.tsv,scan.json}`.
- Perf: aggregate bytes and build time per locale recorded.
- Blocking: P0.
- SPEC impact: freezes the Owner-mandated export contract.

### SP-07 — Build, cache, invalidation, determinism
- Refs: R6 §5-§6; RH-09/10/12; ICR-OD-08.
- Prereqs: Q-PKG.
- Fixtures: ≥300 synthetic posts with images, bilingual subset; independent cacheDir per run.
- Commands: cold build, warm full build, warm incremental (when enabled), repeated builds; nine-class mutation script; manifest diff; corruption injection.
- Positive: L1 semantic equality for enabled incremental; L2 byte determinism for public artifacts; L3 manifest comparison recorded; removed/renamed/draft/alias paths pruned; cache save only on success; corrupt cache fails or recovers, never silently emits wrong pages.
- Negative: encrypted artifact byte drift allowed and recorded as exemption; `--force` does not silently serve stale pages; missing cache copy triggers a cold path.
- Verdict: PASS/FAIL/INCOMPLETE.
- Evidence: `poc/SP-07/{timings.tsv,manifests/,invalidation.tsv,corrupt-*.log}`.
- Perf: 5 cold + 5 warm runs, median and p95, load recorded; stage timings per R6 §6.
- Blocking: P0 for determinism; P1 for incremental.
- SPEC impact: decides whether incremental ships default-off.

### SP-08 — Upgrade, rollback, user-file protection
- Refs: R9 §5-§6; R1 INV-1; RH-25; SEC-R11-12.
- Prereqs: Q-PKG (two versions).
- Fixtures: C-UPGRADE.
- Commands: hash all user files; install v2; build; roll back to v1; build; hash again; restore lockfiles; run `npm ci`/`pnpm install --frozen-lockfile`.
- Positive: only manifest/lockfile change; content/config/public/src unchanged; rollback restores package state and build succeeds; migration diagnostics for a removed key.
- Negative: a version with a removed config key fails with a migration message naming the key; a downgrade never silently rewrites config; a `--force` init backs up before overwrite.
- Verdict: PASS/FAIL/INCOMPLETE.
- Evidence: `poc/SP-08/{hashes-before.tsv,hashes-after.tsv,changed-paths.txt,rollback.log}`.
- Blocking: P0.
- SPEC impact: freezes semver/upgrade/rollback contract.

### SP-09 — Frontend runtime, navigation, state
- Refs: R10 §3.9/§7; RH-02/27/28; ICR-OD-10; OD-07.
- Prereqs: Q-PKG; browser engine available.
- Fixtures: C-NPM-MULTI; encrypted fixture; comments/music disabled; taxonomy pages.
- Commands: Playwright: repeated navigations, back/forward, hash links, language switch, taxonomy navigation, encrypted page open/leave/back; listener counts; scroll restore; theme state; focus; reduced motion; no-JS.
- Positive: no listener growth across 8 cycles; scroll restore exact; theme/hue/wallpaper persist; no-JS content readable; reduced-motion respected; decrypted DOM cleared on leave and not replayed.
- Negative: a guard using documentElement dataset is rejected by a synthetic fixture; decrypted text present after back fails the gate; prefetch of a protected URL fails.
- Verdict: PASS/FAIL/INCOMPLETE.
- Evidence: `poc/SP-09/{results.json,listeners.tsv,scroll.tsv,trace/}`.
- Perf: 4x CPU median of 4 navigations; first-load payload; no cross-host comparison.
- Blocking: P1 (P0 for decrypted-state assertions).
- SPEC impact: decides router adoption and replay list.

### SP-10 — Security, privacy, publication eligibility
- Refs: R11 SURF-040..101; G-P11-20..25/30..33/50..53/60..66; RH-13/14/29/30/31/32/33; SEC-R11-01..16.
- Prereqs: Q-SP (scanner), Q-PKG.
- Fixtures: protected article (empty + explicit description), protected album, protected attachment, synthetic secret env, protected cover.
- Commands: full dist scan; per-surface assertions; decrypt flows (wrong password, tamper, cross-identity, rotation, old frame); build-log scan; tarball scan; prefetch observation; navigation cleanup.
- Positive: zero plaintext body bytes in HTML/feeds/llms/mirrors/search/OG description/JSON-LD; protected card shows title only; album manifest absent; attachments absent; no secret in dist/logs; wrong password and tampered ciphertext fail closed; AAD substitution fails.
- Negative: a deliberately leaked fixture must be detected by the scanner; a binary-only dist must be INCOMPLETE, never PASS; a zero-byte required file must fail; a symlink in dist must be INCOMPLETE unless allowed.
- Verdict: PASS/FAIL/INCOMPLETE; binary counted-only coverage must be reported, not hidden.
- Evidence: `poc/SP-10/{scan.json,surfaces.tsv,crypto-*.log,logs-scan.json}`.
- Blocking: P0.
- SPEC impact: freezes eligibility matrix and security acceptance.

### SP-11 — Performance, accessibility, browser compatibility
- Refs: R10 §14; R8 §7; RH-01/28.
- Prereqs: Q-PKG.
- Fixtures: multi-locale full content set.
- Commands: Playwright + axe; Lighthouse/CWV run on representative home/post/taxonomy pages; WebKit/Firefox runs where available; keyboard and screen-reader smoke.
- Positive: WCAG 2.2 AA no serious/critical violations on the agreed page set; no horizontal overflow at 390x844; reduced motion; LCP/INP/CLS recorded against a stated budget.
- Negative: known baseline contrast defects must fail until fixed; a missing browser engine is NOT_VERIFIED, not PASS.
- Verdict: PASS/FAIL/INCOMPLETE.
- Evidence: `poc/SP-11/{axe.json,lighthouse.json,timings.tsv,browsers.tsv}`.
- Perf: 5 runs, median; cold cache and warm cache separated.
- Blocking: P1.
- SPEC impact: sets the performance/a11y acceptance floor.

### SP-12 — Diagnostics, error handling, negative tests
- Refs: R3 RH-33.1-5; R4 C7; R9 D4; RH-16/22/33; SEC-R11-16.
- Prereqs: Q-SP.
- Fixtures: broken config, unknown key, bad YAML, missing root, unreadable file, missing schema, empty site, symlink, illegal CLI args.
- Commands: run every command against positive and negative fixtures; assert exit codes and message content; verify no write on read-only commands.
- Positive: diagnostics contain file+key+expected/actual+fix; exit codes stable (0/1/2/3/64 per contract); missing schema says run sync; validator is read-only; dev restart asserts the new served value.
- Negative: unreadable required input is FAIL/INCOMPLETE, never "absent"; a deliberately failing assertion propagates non-zero; secret sentinels never echoed.
- Verdict: PASS/FAIL/INCOMPLETE.
- Evidence: `poc/SP-12/{diagnostics/*.json,exit-codes.tsv,self-test.log}`.
- Blocking: P0.
- SPEC impact: freezes the diagnostics contract used by #5/#7/#9.

## 7. No circular gates

- SP-01 uses a **local tarball**, never a registry version, so packaging acceptance does not require publishing.
- Post-release registry/provenance smoke is a separate, later check (R11 G-P11-44) and must never be a prerequisite for publishing.
- Q-SP qualifies the scanner offline; scanner results never gate the scanner's own qualification.
- Gates that need a feature that is still unimplemented report INCOMPLETE; they do not skip silently and do not force a product change inside this review round.
- Gate order is a dependency order, not an approval chain: SP-02 does not require SP-01 PASS, only a Q-PKG tarball.

## 8. Verdict and evidence format

- Each gate writes `results.json`: `{gate, verdict, commands:[{cmd,exit}], positive:{...}, negative:{...}, incomplete_reasons:[], environment:{...}, artifacts_sha256}`.
- A gate verdict is PASS only when every listed positive and negative control was executed and matched. Any missing required input, unreadable file, zero-byte required artifact, or unexecuted control makes it INCOMPLETE; INCOMPLETE is never reported as PASS.
- The run's top-level `SHA256SUMS` covers every evidence file; `sha256sum -c` must pass.
- No claim may exceed the evidence: browser engines, platforms, scale and external consumers not exercised are reported as NOT_VERIFIED.

## 9. Explicit non-goals

No deployment, no registry publish, no PR adoption, no Trim, no Astro production upgrade, no product code change as part of the PoC, no real secrets, no destructive test on a caller directory, no use of a research branch as a product branch.
