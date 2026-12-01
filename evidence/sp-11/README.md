# SP-11 — Performance & Accessibility (Shared PoC gate)

Task **THEB-18** · graph `SP-11-START -> SP-11-EXECUTED -> SP-11-ACCEPTED` (E052/E053/E054, E076, E131, decision E195) · baseline `dev` @ `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` · branch `sp-11-poc`.

This directory is the reproducible evidence set for one execution of the SP-11
gate. It records what the frozen inputs and candidate C1 actually do. **It does
not accept the gate.** Acceptance belongs to the independent reviewer.

**Gate verdict: FAIL** — 7 frozen outcome rows: 4 PASS / 2 FAIL / 1 NOT_VERIFIED.
Two binding outcomes fail: the candidate emits no search index (`OUT-0398`) and
cannot build the 300-post scale fixture (`OUT-0498`). RH-01 output-shape passes;
RH-28 is PARTIAL because the runtime matrix it names is only partly observable.

## 1. Scope and contract

In scope (frozen register `SP-11` row and `gate-coverage` `SP-11` row, copied
verbatim to `frozen-rows/`):

- the 6 `BINDING_ACCEPTANCE` outcomes on `FX-OPTIONAL-DEFAULT-OFF` (`OUT-0394`
  … `OUT-0398`) and `FX-SCALE-300` (`OUT-0498`), plus the frozen
  `NOT_VERIFIED` row `OUT-0399`;
- the required site containers `SITE-MULTI-EN-JA` and `SITE-SCALE-300`
  ("full multi-locale set and scale set");
- budgets on the retained UI, measured and recorded (budgets are not fixtures);
- `RH-01` output-shape (no redundant locale routes, fallback stubs or runtime
  JS) and `RH-28` runtime matrix, both listed as `security_gate_refs`;
- automated accessibility probes with axe-core.

Out of scope and not run: product-code changes, SPEC, Gate B, release, publish,
PR merge, C2 (`SP-08` only), Q-SP scanner assertions, and every other gate. The
register records `security_acceptance_binding = NONE` (no separate security
subgate); the Q-SP v7 scanner was digested and recorded but not consumed.

`task-contract.tsv` and `fixture-consumption.tsv` record the same boundary in
machine-readable form.

## 2. Frozen inputs verified before use

| Input | Identity | Verification |
| --- | --- | --- |
| Q-FIXTURE | `research/shared-poc-q-fixture@0e108359228e834b7d15c85ad58161da1c86f6dd` | `sha256sum -c SHA256SUMS` all 671 entries OK; `SHA256SUMS` sha256 `cc7b6dcf…61b2`; tree digest recomputed to `3caa8c1e…6af5` (642 files, 5 symlinks) with the frozen algorithm |
| Q-PKG | `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` | `sha256sum -c SHA256SUMS` all 271 entries OK |
| C1 | `suntory-theme-0.0.0-poc.5.tgz` | sha256 `6d45afad…c4d2`, 17827 bytes — exact match |
| Q-SP v7 | `research/shared-poc-q-sp@8559fc22…` | scanner sha256 `8a0c9a07…2984` recorded, not consumed |
| Product baseline | `dev = f3f1c085…`; `main = 9df2a1a2…` frozen | branch `sp-11-poc` created from `f3f1c085`; `main`/`dev` untouched |

One authority discrepancy is recorded, not resolved: the task description quotes
the Q-SP `fixture-spec.json` digest as `68eee1ec…`, but the frozen `SHA256SUMS`
records `9d8975bf…` for that file. The frozen tree is authoritative and SP-11
does not consume the scanner, so this does not affect any SP-11 verdict.

## 3. Runtime and worktree

Linux `7.0.0-44-generic` x86_64; node `v24.22.3`, npm `11.19.1`, pnpm engine
`10.34.9`; Astro `7.4.13`; Playwright `1.64.1` with Chromium, Firefox 157 and
WebKit; axe-core `4.14.1`. Independent Multica worktree on branch `sp-11-poc`;
frozen inputs extracted read-only to disk-backed scratch.

## 4. Method

Q-FIXTURE fixes the *fixture input dialect*; its spec says field spellings are
placeholders that downstream construction must map to the candidate SPEC. The
harness therefore has one explicit adapter (`harness/map-fixture.mjs`, adapted
from the SP-07 adapter with the same mapping dialect) and records every
`MAPPED` / `IMPLICIT` / `UNMAPPED` / `DROPPED` / `PASSTHROUGH` decision in
`mapping/`. C1 is installed as a real packed `file:` dependency and byte-compared
against the extracted frozen tarball; the installed package is what runs.

The mapping never resolves a semantic gap silently. In particular:

- a fixture `cover` that is a public absolute path (`/img/i01.svg`) has no C1
  content-relative equivalent and is dropped as `UNMAPPED`;
- a tag with no registered term is a free tag. C1 has no implicit-term fallback
  and rejects it with `[TAXONOMY_UNKNOWN_TERM]`.

That free-tag behaviour is the single blocking variable for the multi-locale and
scale fixtures, so the harness runs two clearly separated modes:

- **BINDING** — the fixture mapped as-is. `FX-OPTIONAL-DEFAULT-OFF` builds;
  `SITE-MULTI-EN-JA` and `FX-SCALE-300` fail closed on the free tag. This is the
  real candidate behaviour and it is never converted to a pass.
- **DERIVED** — a disposable copy with the `tags:` block removed
  (`harness/strip-tags.mjs`), used **only** so that output shape, performance and
  accessibility can be measured on the agreed page set. Derived results are
  labelled non-binding everywhere and never enter `outcome-coverage.tsv`.

## 5. Binding outcomes

| Outcome | Fixture | Surface | Expected | Observed | Verdict |
| --- | --- | --- | --- | --- | --- |
| OUT-0394 | FX-OPTIONAL-DEFAULT-OFF | build | PRESENT | PRESENT (exit 0) | **PASS** |
| OUT-0395 | FX-OPTIONAL-DEFAULT-OFF | html | PRESENT | PRESENT (`Public With Optional Off`) | **PASS** |
| OUT-0396 | FX-OPTIONAL-DEFAULT-OFF | assets | ABSENT | ABSENT (0 hits) | **PASS** |
| OUT-0397 | FX-OPTIONAL-DEFAULT-OFF | logs_cache | ABSENT | ABSENT (0 hits) | **PASS** |
| OUT-0398 | FX-OPTIONAL-DEFAULT-OFF | pagefind | PRESENT | **ABSENT** | **FAIL** |
| OUT-0399 | FX-OPTIONAL-DEFAULT-OFF | routes | NOT_VERIFIED | NOT_VERIFIED | NOT_VERIFIED |
| OUT-0498 | FX-SCALE-300 | build | PRESENT | **ABSENT** (exit 1) | **FAIL** |

- **OUT-0394–0397 PASS** on both npm and pnpm, with identical observations
  (`outcome-manager-parity-optional-off`). The optional-off build emits 9 files
  and 5497 bytes, with zero JS, zero CSS, and no disabled-feature asset, route or
  log/cache artifact.
- **OUT-0398 FAIL** — C1 emits no `_pagefind` index at all (see
  `inventories/optional-off-dist-files.txt`). The retained public page exists but
  is not searchable. This is the same candidate defect SP-01 recorded.
- **OUT-0399 NOT_VERIFIED** — the frozen row is classified `NOT_VERIFIED`; a
  static build cannot prove zero external requests. Supplementary runtime probe:
  the built page makes exactly 1 request (the document) in Chromium, Firefox and
  WebKit (`a11y/*.json`, `requestCount`).
- **OUT-0498 FAIL** — the 300-post fixture does not build:
  `[TAXONOMY_UNKNOWN_TERM] path=content/posts/p229.md term=scale-9 …`. The
  candidate rejects the fixture's free tags, so no 300-post build exists to time
  or verify. This is the same candidate behaviour SP-07 recorded.

## 6. RH-01 — output shape (PASS)

Checked on the binding single-locale `optional-off` output and on the derived
multi-locale / scale outputs (`perf/*-stats.json`):

| Check | Result |
| --- | --- |
| runtime JS emitted | **0 bytes** on all three outputs |
| CSS emitted | 0 bytes |
| fallback stubs (meta-refresh) | 0 |
| duplicate rendered bodies across locales | 0 |
| locale-prefixed routes on single-locale `optional-off` | none (`[]`) |

The multi-locale derived output prefixes only `ja` (default `en` unprefixed) and
emits no fallback stub for an untranslated post (`ja/posts/en-only/` and
`posts/ja-orphan/` are absent). The candidate emits no JS, so the JS-cost part of
RH-01 is satisfied at 0 bytes. The `optional-off` part is measured on the
**binding** build; the multi-locale/scale part is measured on derived builds only.

## 7. Performance measurements (budgets are not fixtures)

No frozen numeric budget or threshold exists in the register row or the frozen
contracts: the register says "Budgets on retained UI; optional measured only when
enabled", and `P2-NEW-OD-04` records retained shared cost as `NOT_MEASURED` until
measured. This run therefore **measures and records**, and marks threshold
comparison `NOT_VERIFIED` rather than inventing a budget (`perf/budgets.tsv`).

| Output | files | total bytes | HTML pages | JS bytes | CSS bytes | build wall |
| --- | --- | --- | --- | --- | --- | --- |
| optional-off (binding) | 9 | 5 497 | 3 | 0 | 0 | 2 936 ms |
| multi-en-ja (derived) | 38 | 38 709 | 17 | 0 | 0 | 2 949 ms |
| scale-300 (derived) | 697 | 627 693 | 356 | 0 | 0 | 9 544 ms |

Because C1 models no optional feature surface at all (`features`, `comments`,
`analytics`, `vndb` are `UNMAPPED`), there is no optional-on variant to compare,
so "optional measured only when enabled" cannot be exercised
(`optional-cost-measurement`, NOT_VERIFIED). Because the binding multi-locale and
scale builds fail, their performance is derived-only
(`perf-binding-agreed-page-set`, NOT_VERIFIED).

## 8. RH-28 — accessibility and runtime matrix (PARTIAL)

Automated axe-core ran in **Chromium, Firefox and WebKit** on representative
pages (home, post, ja post, archive) of each output (`a11y/*.json`). All pages
returned HTTP 200 with a correct `html lang` (`en` / `ja`), a document title, a
single `h1`, and no images.

- **axe result: one moderate violation**, `landmark-unique` on `archive/index.html`
  (`header > nav`), reproduced identically in all three engines; 0 critical, 0
  serious. Recorded as a finding, not a WCAG pass.
- **axe != WCAG.** No manual WCAG 2.2 AA audit, no screen reader, no real device,
  no manual keyboard traversal, no long-run memory run, no field CWV and no
  deployment immutable-cache test were performed. Those are `NOT_VERIFIED`, not
  downgraded to pass (`rh-28-*` rows in `assertions.tsv`).
- **reduced motion**: C1 emits no JS and no CSS, so the static output contains no
  animation surface to gate; the interactive reduced-motion behaviour RH-28 names
  is `NOT_VERIFIED` because no interactive surface exists in C1.
- **lab CWV** (Chromium, loopback): LCP 32–48 ms, CLS 0 (no layout shifts). This
  is a lab observation, not field Core Web Vitals.

## 9. Negative controls (all detected)

| Control | Detected |
| --- | --- |
| NC1 tampered C1 byte vs frozen digest | yes |
| NC2 `_pagefind` presence flips `OUT-0398` | yes |
| NC3 injected disabled-feature asset flips `OUT-0396` | yes |
| NC4 injected disabled-feature log token flips `OUT-0397` | yes |
| NC5 axe flags an `<img>` with no `alt` (`image-alt`) | yes |
| NC6 injected meta-refresh stub is flagged by the route-shape probe | yes |
| NC7 non-zero build exit flips `OUT-0498` | yes |

## 10. Gate verdict

| Group | Verdict |
| --- | --- |
| frozen inputs | PASS |
| execution (install / map / build / CLI) | PASS |
| RH-01 output shape | PASS |
| performance measurements | PARTIAL (measurements recorded; no frozen threshold; binding page set derived-only) |
| RH-28 runtime | PARTIAL (automated only) |
| negative controls | PASS |
| **binding outcomes** | **FAIL** (`OUT-0398`, `OUT-0498`; `OUT-0399` NOT_VERIFIED) |
| **SP-11 gate** | **FAIL** |

The real, reproducible candidate defects are the missing search index and the
inability to build the 300-post scale fixture. They are recorded as found; they
are not worked around and not converted to a pass. No frozen input was modified,
no tarball was repacked, and `main`/`dev` were not touched.

## 11. Reproduction

```sh
FIXTURE_DIR=<extracted q-fixture evidence dir> \
QPKG_DIR=<extracted q-pkg evidence dir> \
QSP_DIR=<extracted q-sp evidence dir> \
PROBE_DIR=<dir with node_modules/{playwright,axe-core}> \
WORK=<disk-backed scratch> \
bash evidence/sp-11/harness/run.sh all
```

`PROBE_DIR` needs `npm i playwright@1.64.1 axe-core@4.14.1` and
`npx playwright install chromium firefox webkit`. Subcommands (`frozen`, `sites`,
`outcomes`, `perf`, `a11y`, `controls`, `aggregate`) allow partial re-runs.
`SHA256SUMS` covers every file in this directory except itself.
