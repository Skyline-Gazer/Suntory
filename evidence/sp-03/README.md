# SP-03 — i18n, translation identity, CJK search

**Task:** THEB-7 (graph node `SP-03-START -> SP-03-EXECUTED`, edges E028/E029/E030, E068; `SP-03-EXECUTED -> SP-03-ACCEPTED` is E115)
**Candidate:** frozen Q-PKG C1 `suntory-theme-0.0.0-poc.5.tgz`
**Result: `SP-03-GATE = FAIL`** — the execution, evidence delivery and safety
boundaries are complete; the negative product evidence below is real and
reproducible.

This directory is the evidence for one execution. It does **not** accept the
gate; acceptance belongs to the independent reviewer.

## 1. Scope

In scope (frozen register row `SP-03`, copied verbatim to
`frozen-rows/register-SP-03.tsv`):

- single-language, multi-locale and configured-default-ja routing;
- translation identity (`translationKey` / declared id) and the absence of
  synthetic counterparts and fake hreflang;
- CJK search isolation (Pagefind), including the frozen query matrix;
- the 13 binding outcomes on the 10 required fixtures (`gate-coverage.tsv`
  row: `binding=13`, `required_fixtures` copied to
  `frozen-rows/gate-coverage-SP-03.tsv`);
- the UI dictionary / locale isolation in `minimum_sufficient_scope`.

Out of scope and not run: packaging (SP-01), taxonomy/identity/permalink
(SP-04), feeds/base (SP-05), upgrade/rollback (SP-08), security scanner
obligations (SP-10/SP-12), SPEC, Gate B, release, PR merge.

## 2. Frozen inputs verified before use

| Input | Identity | Verification |
|---|---|---|
| Q-FIXTURE | `research/shared-poc-q-fixture@0e108359228e834b7d15c85ad58161da1c86f6dd` | `sha256sum -c SHA256SUMS` exit 0 (671 entries); `SHA256SUMS` sha256 `cc7b6dcf…`; tree digest recomputed to `3caa8c1e…` (642 files, 5 symlinks) with the frozen algorithm |
| Q-PKG | `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` | `sha256sum -c SHA256SUMS` exit 0 (271 entries) |
| C1 tarball | `suntory-theme-0.0.0-poc.5.tgz` | sha256 `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2`, 17827 bytes — exact match |
| Q-SP v7 | `8559fc22…` | not consumed: the SP-03 register row declares `security_acceptance_binding = NONE`; no Q-SP obligation applies |
| Product baseline | `dev = f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` | task branch `sp-03-poc` created from this commit |

Frozen trees were extracted read-only into scratch storage. No frozen byte was
rewritten, no tarball was repacked, `main` and `dev` were not touched.

## 3. Runtime and worktree

- host `DevBox`, Linux 7.0.0-44-generic x86_64; node v24.22.3, npm 11.19.1.
- Independent Multica worktree, branch `sp-03-poc` at `f3f1c085…`; sibling
  agent worktrees untouched.

## 4. Method

The Q-FIXTURE spec fixes the *fixture input dialect* and states that field
spellings are placeholders which downstream candidate construction must map to
the candidate SPEC. The harness therefore contains one explicit adapter
(`harness/map-fixture.mjs`) and records every decision per site in `mapping/`:

- config: `suntory.yaml` -> `suntory.config.yaml` (site title, IANA time zone,
  default/supported locales, content root, `build.instant` from `fixture.json`);
- taxonomy registry `content/data/taxonomies.yaml` -> `taxonomies.tags`;
- frontmatter: `id` -> `declaredId`, `cover` -> `image`; bare YAML timestamps
  quoted because the C1 schema requires strings; `category`/`alias` dropped
  (no C1 field); for pages, `published` and post-only keys dropped;
- locale-major content (`content/<locale>/posts`) -> C1 locale-suffix layout
  (`content/posts`, `content/posts/<locale>`);
- tag values: a fixture value matching a registered term id or a registered
  per-locale label maps to that term id; a value matching neither is a **free
  tag** and is left untouched so the candidate's own free-tag behaviour
  (SP-04 OUT-0347) decides the build.

`features`, `removed`, `devPrivatePreview`, `comments`, `analytics`, `vndb` have
no C1 counterpart and are recorded as `UNMAPPED`.

Each site gets a disposable consumer that installs the frozen tarball as a real
`file:` dependency and runs the installed package, never the source tree.

### Binding run and diagnostic run

The frozen required sites `single-en`, `multi-en-ja`, `multi-default-ja` and
`cjk-zh-ja` contain free tags (`POC_SENTINEL_POS_SITEMAP`, `unregistered-tag`,
`AI`) that belong to the **SP-04** free-tag outcome OUT-0347, not to SP-03.
C1 rejects them (`[TAXONOMY_UNKNOWN_TERM]`), so the required sites do not
build. That is recorded as the **binding** result and is not repaired.

To still collect SP-03 locale evidence, a second, clearly separated
**diagnostic** consumer per site is built with `--register-free`, which
registers those free tags as implicit terms (simulating the SP-04 fallback).
Diagnostic rows are marked `mode=DIAGNOSTIC` in
`outcome-coverage-diagnostic.tsv` and **never** decide the gate. They show
whether the locale/identity semantics themselves are implemented.

All checks are PASS/FAIL/NOT_VERIFIED; a check that cannot run is
`NOT_VERIFIED` and never PASS. Six negative controls prove the detectors can
fail (`controls.tsv`).

## 5. Results

79 assertions (`assertions.tsv`), 56 recorded commands with exit codes
(`commands.tsv`).

| Gate | Verdict | Basis |
|---|---|---|
| SP-03-GATE | **FAIL** | 13 binding outcomes: 3 PASS, 3 FAIL, 7 NOT_VERIFIED; 3 gate-level assertion failures; only 1 of 5 positive required sites builds |

### Binding fixture outcomes

`outcome-coverage.tsv`:

| Outcome | Fixture | Surface | Expected | Observed | Verdict |
|---|---|---|---|---|---|
| OUT-0326 | FX-LANG-SINGLE | build | PRESENT | ERROR (`TAXONOMY_UNKNOWN_TERM`) | **FAIL** |
| OUT-0327 | FX-LANG-SINGLE | html | PRESENT | ABSENT (no build) | NOT_VERIFIED |
| OUT-0328 | FX-LANG-MULTI-PREFIX | html | PRESENT | ABSENT (no build) | NOT_VERIFIED |
| OUT-0329 | FX-LANG-DEFAULT-JA | html | PRESENT | ABSENT (no build) | NOT_VERIFIED |
| OUT-0330 | FX-LANG-DEFAULT-JA | sitemap | PRESENT | ABSENT (no build) | NOT_VERIFIED |
| OUT-0331 | FX-LANG-PARTIAL | html | PRESENT | ABSENT (no build) | NOT_VERIFIED |
| OUT-0332 | FX-LANG-PARTIAL | sitemap | ABSENT | ABSENT (no build) | NOT_VERIFIED |
| OUT-0333 | FX-LANG-ORPHAN | html | PRESENT | ABSENT (no build) | NOT_VERIFIED |
| OUT-0334 | FX-LANG-CROSS-SLUG | build | PRESENT | PRESENT | **PASS** |
| OUT-0337 | FX-CFG-DUP-LOCALE | build | ERROR | ERROR `[CONFIG_LOCALE_DUPLICATE]` | **PASS** |
| OUT-0338 | FX-CFG-UPPER-LOCALE | build | ERROR | ERROR `[CONFIG_LOCALE_TAG]` | **PASS** |
| OUT-0354 | FX-CJK | pagefind | PRESENT | ABSENT (no `_pagefind`) | **FAIL** |
| OUT-0496 | FX-MATRIX-SEARCH-QUERIES | pagefind | PRESENT | ABSENT (no index) | **FAIL** |

`fixture-consumption.tsv` records all 10 required fixtures.

### Diagnostic observation (non-binding)

`outcome-coverage-diagnostic.tsv` — with the SP-04 free tags registered, the
same sites build and **all nine locale/identity outcomes pass**:

- OUT-0326/0327 single-language: default unprefixed, no locale prefix dirs, no
  locale-switch JS;
- OUT-0328 en default unprefixed, ja under `/ja/`;
- OUT-0329 ja default unprefixed, en under `/en/`, Japanese body at the
  unprefixed URL;
- OUT-0330 changing the configured default is a URL migration: the same post
  moves between `/posts/hello-world/` and `/ja|en/posts/hello-world/`, with no
  meta-refresh or redirect file;
- OUT-0331/0332/0333 no synthetic counterpart, no fake hreflang and no sitemap
  entry for a missing translation; the orphan translationKey produces no
  counterpart (`identity-observations.tsv`);
- OUT-0334 same slug in two locales is two distinct pages.

Search remains **FAIL** in the diagnostic too: C1 emits no Pagefind index.

### Gate-level assertion failures

| Assertion | Verdict | Basis |
|---|---|---|
| `gate-pagefind-integration` | **FAIL** | candidate source contains no pagefind/search integration (`logs/41-gate-surface.txt`) |
| `gate-ui-dictionary` | **FAIL** | no UI dictionary/i18n layer; `minimum_sufficient_scope` requires one across all configured locales |
| `gate-ui-hardcoded-english` | **FAIL** | views hard-code English UI copy (`Archive`, `llms.txt`, `Tag:`) |

### Why the gate fails

1. **Required inputs do not build.** All four positive locale sites fail with
   `[TAXONOMY_UNKNOWN_TERM]` because C1 has no free-tag fallback. This is the
   SP-04 binding outcome OUT-0347, but it makes the SP-03 required fixtures
   unbuildable, so SP-03's own binding outcomes cannot be observed on the
   frozen input.
2. **No search surface.** C1 has no Pagefind integration at all; OUT-0354 and
   OUT-0496 cannot be met.
3. **No UI dictionary.** The retained i18n scope requires a localized UI
   dictionary; C1 emits hard-coded English chrome.

These are real candidate-product defects, reproducible from the frozen bytes.
They are not delivery defects of this execution.

## 6. Negative controls

`controls.tsv` — all six detected: tampered candidate byte; injected fake
missing-translation URL flips OUT-0332; injected synthetic counterpart flips
OUT-0331; injected `/en/` prefix flips OUT-0328; an accepted duplicate locale
flips OUT-0337; a present Pagefind index flips OUT-0354 away from FAIL.

## 7. Remaining blockers and scope

- No frozen input, branch or worktree was modified; no scope violation.
- SP-03 acceptance is blocked by the candidate defects above, not by missing
  evidence.
- SP-04 free-tag support (OUT-0347), Pagefind integration and a UI dictionary
  are required before a re-run can pass. This execution does not implement
  them.
- `NOT_VERIFIED` items are recorded as such and are not downgraded to complete.

## 8. Reproduce

```sh
FIXTURE_DIR=<q-fixture evidence dir> QPKG_DIR=<q-pkg evidence dir> \
WORK=<scratch dir> OUT=<this directory> \
  bash harness/run.sh all
```

Subcommands: `frozen | sites | outcomes | controls | aggregate`. `SHA256SUMS`
covers every evidence file except itself.
