# SP-06 — LLM export (`llms.txt`, `llms-full.txt`, Markdown mirror)

**Task:** THEB-10 (graph node `SP-06-START -> SP-06-EXECUTED`, edge E071; `SP-06-EXECUTED -> SP-06-ACCEPTED` is E121)
**Candidate:** frozen Q-PKG C1 `suntory-theme-0.0.0-poc.5.tgz`
**Result: `SP-06-GATE = FAIL`** — the execution, evidence delivery and safety
boundaries are complete; the negative product evidence below is real and
reproducible.

This directory is the evidence for one execution. It does **not** accept the
gate; acceptance belongs to the independent reviewer.

## 1. Scope

In scope (frozen register row `SP-06`, copied verbatim to
`frozen-rows/register-SP-06.tsv`): `domain = LLM export`,
`condition = llms.txt/llms-full/mirror every locale; all eligible; deterministic;
no truncation; legacy protected hard-excluded`, `security_gate_refs = RH-19`,
`security_acceptance_binding = NONE`.

- the 64 binding outcomes on the 5 required fixtures
  `FX-STATE-PUBLIC`, `FX-STATE-UNLISTED`, `FX-STATE-NOINDEX`,
  `FX-MARKDOWN-EXT`, `FX-LEGACY-ARTICLE` (`gate-coverage.tsv` row: `binding=64`,
  `conflict=1`), plus the 1 retained `CONFLICT_HISTORY` row OUT-0049;
- the mandatory execution inputs EXE-008..EXE-012 (per-locale export surfaces,
  base-aware links, transition export membership);
- determinism of the exported bytes.

Out of scope and not run: SP-04 taxonomy/free-tag semantics, SP-03 i18n routing,
SP-05 sitemap/feed SEO, SP-08 upgrade/rollback, packaging (SP-01), the Q-SP
scanner obligations, SPEC, Gate B, release, PR merge. This execution does not
repair a candidate defect and does not judge another gate.

## 2. Frozen inputs verified before use

| Input | Identity | Verification |
|---|---|---|
| Q-FIXTURE | `research/shared-poc-q-fixture@0e108359228e834b7d15c85ad58161da1c86f6dd` | `sha256sum -c SHA256SUMS` exit 0 (671 entries); `SHA256SUMS` sha256 `cc7b6dcf…`; tree digest recomputed to `3caa8c1e…` (642 files, 5 symlinks) with the frozen algorithm |
| Q-PKG | `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` | `sha256sum -c SHA256SUMS` exit 0 (271 entries) |
| C1 tarball | `suntory-theme-0.0.0-poc.5.tgz` | sha256 `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2`, 17827 bytes — exact match |
| Q-SP v7 | `8559fc22…` | scanner sha256 `8a0c9a07…` recorded; no SP-06 scanner obligation (`security_acceptance_binding = NONE`) |
| Product baseline | `dev = f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` | task branch `sp-06-poc` created from this commit |

Frozen trees were extracted read-only into scratch storage. No frozen byte was
rewritten, no tarball was repacked, `main` and `dev` were not touched.

## 3. Runtime and worktree

- host `DevBox`, Linux 7.0.0-44-generic x86_64; node v24.22.3, npm 11.19.1.
- Independent Multica worktree, branch `sp-06-poc` at `f3f1c085…`; sibling
  agent worktrees untouched (`task-contract.tsv`).
- The `astro dev` probe runs port-scoped, is stopped through `astro dev stop`
  plus a pid fallback, and the stop is asserted (`dev-stop-*`).

## 4. Method

Q-FIXTURE fixes the *fixture input dialect* and states that field spellings are
placeholders that downstream candidate construction must map to the candidate
SPEC. The harness therefore contains one explicit adapter
(`harness/map-fixture.mjs`) and records every decision per site in `mapping/`:
config `suntory.yaml` -> `suntory.config.yaml`; taxonomy registry ->
`taxonomies.tags`; frontmatter `id` -> `declaredId`, `cover` -> `image`; bare
timestamps quoted; `category`/`alias` dropped; locale-major content ->
C1 locale-suffix layout; legacy keys (`encrypted`, `password`, `passwordHint`)
pass through unchanged so the candidate's own fail-closed rule decides.
`site.base` is written to the consumer `astro.config.mjs` (`/blog/` for
`FX-BASE-URLS`). `features`, `removed`, `devPrivatePreview`, `comments`,
`analytics`, `vndb` have no C1 counterpart and are recorded as `UNMAPPED`.

Each site gets a disposable consumer that installs the frozen tarball as a real
`file:` dependency and runs the installed package, never the source tree.
`surfaces.tsv` records the operational observation contract for every surface;
20 of them are defined, `related` is explicitly flagged `HARNESS_INFERRED`
because the frozen fixture carries no probe for it.

### Binding run and diagnostic run

The frozen required sites `single-en` (`POC_SENTINEL_POS_SITEMAP` tag) and
`multi-en-ja`/`base-blog` (`unregistered-tag`) contain free tags that belong to
the **SP-04** free-tag outcome OUT-0347, not to SP-06. C1 rejects them with
`[TAXONOMY_UNKNOWN_TERM]`; `legacy-protected` is rejected with
`[LEGACY_ENCRYPTED_FAIL_CLOSED]`. Those build failures are recorded as the
**binding** result and are not repaired.

To still collect SP-06 export evidence, a second, clearly separated
**diagnostic** consumer per free-tag site is built with `--register-free`, which
registers those tags as implicit terms (simulating the SP-04 fallback).
Diagnostic rows are marked `mode=DIAGNOSTIC` and prefixed `DIAG-` in
`assertions.tsv`, and **never** decide the gate. `legacy-protected` has no
diagnostic run: registering tags cannot change a fail-closed rejection.

All checks are PASS/FAIL/NOT_VERIFIED/CONFLICT; a check that cannot run is
`NOT_VERIFIED` and never PASS. Six negative controls prove the detectors can
fail (`controls.tsv`).

## 5. Results

217 assertions (`assertions.tsv`), 51 recorded commands with exit codes
(`commands.tsv`). Every exported text artifact the verdicts rest on is retained
under `artifacts/<site>-<mode>/` (llms.txt, llms-full.txt, sitemap, feeds, mirror
files and the post HTML), so each row can be re-derived without rebuilding.

| Gate | Verdict | Basis |
|---|---|---|
| SP-06-GATE | **FAIL** | 65 binding rows: 0 PASS, 3 FAIL, 61 NOT_VERIFIED, 1 CONFLICT history; the four positive required sites do not build |

### Binding fixture outcomes

`outcome-coverage.tsv` (65 rows):

| Fixture | Outcomes | Observed |
|---|---|---|
| FX-STATE-PUBLIC | OUT-0005 build | **FAIL** — `[TAXONOMY_UNKNOWN_TERM] term=POC_SENTINEL_POS_SITEMAP` |
| FX-STATE-UNLISTED | OUT-0025 build | **FAIL** — same site, same free tag |
| FX-STATE-NOINDEX | OUT-0045 build | **FAIL** — same site, same free tag |
| FX-STATE-PUBLIC/UNLISTED/NOINDEX | remaining 57 surfaces | NOT_VERIFIED — no dist to inspect |
| FX-MARKDOWN-EXT | OUT-0351/0352/0353 | NOT_VERIFIED — no dist |
| FX-LEGACY-ARTICLE | OUT-0360 `llms_full` ABSENT | NOT_VERIFIED — build rejected fail-closed, so no export surface exists to inspect |
| FX-STATE-NOINDEX | OUT-0049 taxonomy | CONFLICT (frozen matrix YES vs OD-03/OD-C) — retained, never a pass |

### Diagnostic observation (non-binding)

`outcome-coverage-diagnostic.tsv` — with the SP-04 free tags registered the
sites build and **55 of 64 outcomes pass**. The export machinery itself is
largely correct:

- `llms.txt`, `llms-full.txt` and the Markdown mirror exist for the eligible
  posts and exclude unlisted, noindex, private, draft, scheduled and expired
  entries (OUT-0015/0016/0017 against OUT-0035/0036/0037 and OUT-0055/0056/0057);
- every eligible public post appears in `llms.txt` (`gate-llms-all-eligible`),
  `llms-full.txt` carries the full body (`gate-llms-no-truncation`), and there is
  one mirror artifact per eligible post (`gate-mirror-per-post`);
- two independent builds export byte-identical artifacts over 24 files
  (`gate-deterministic`);
- the build log carries no `POC_SENTINEL_NEG_*`/`POC_SECRET_*` value
  (`gate-legacy-hard-excluded`).

Eight diagnostic outcomes fail, all reproduced from the built dist:

| Outcome | Fixture | Surface | Expected | Observed | Detail |
|---|---|---|---|---|---|
| OUT-0018 | FX-STATE-PUBLIC | og | PRESENT | **ABSENT** | the post page has no `og:*` meta at all |
| OUT-0038 | FX-STATE-UNLISTED | og | PRESENT | **ABSENT** | same |
| OUT-0058 | FX-STATE-NOINDEX | og | PRESENT | **ABSENT** | same |
| OUT-0039 | FX-STATE-UNLISTED | jsonld | ABSENT | **PRESENT** | the unlisted page still emits `application/ld+json` |
| OUT-0059 | FX-STATE-NOINDEX | jsonld | ABSENT | **PRESENT** | the noindex page still emits `application/ld+json` |
| OUT-0014 | FX-STATE-PUBLIC | pagefind | PRESENT | **ABSENT** | C1 emits no `_pagefind` index |
| OUT-0010 | FX-STATE-PUBLIC | related | PRESENT | **ABSENT** | no related-content block on the post page |
| OUT-0353 | FX-MARKDOWN-EXT | mirror | PRESENT | **ABSENT** | the mirror emits the raw `:::note` container and mermaid fence verbatim, which the frozen detail "contains no raw container" does not allow |

OUT-0353 is the only LLM-export-specific failure; it is recorded literally
against the frozen detail sentence. OUT-0010 is an inferred surface and is
flagged as such in `surfaces.tsv`; OUT-0014/0018/0038/0058/0039/0059 are
observations about adjacent public surfaces that the frozen SP-06 rows bind.

OUT-0049 remains `CONFLICT` in both runs; it is not a pass.

### Mandatory execution inputs

`execution-inputs.tsv` — EXE-008..EXE-012 all PASS:

- EXE-008: both `en` (default, unprefixed) and `ja` export `llms.txt`,
  `llms-full.txt`, sitemap, rss and atom; neither locale's `llms.txt` links the
  other locale's posts; membership recorded per locale;
- EXE-009: canonical `https://poc.example.com/blog/posts/hello-world/`, 11
  sitemap locs, 0 base-less URLs, `/blog/`-prefixed llms and feed links;
- EXE-010/011/012: v1 `alpha beta gamma`; v2 `alpha-renamed delta` (beta
  unlisted, old `alpha` pruned); v3 `epsilon` (beta noindex, delta private,
  gamma deleted) — membership matches the fixture declarations in all three.

### Negative controls

`controls.tsv` — all six detected: tampered candidate byte; unlisted post
injected into `llms.txt` flips OUT-0035; noindex mirror artifact flips OUT-0057;
unlisted URL injected into the sitemap flips OUT-0031; JSON-LD injected into the
unlisted page flips OUT-0039; the public post removed from `llms.txt` flips
OUT-0015.

## 6. Why the gate fails

1. **Required inputs do not build.** All five required fixtures sit in sites C1
   rejects (`[TAXONOMY_UNKNOWN_TERM]` for `single-en`; `legacy-protected` is
   rejected `[LEGACY_ENCRYPTED_FAIL_CLOSED]`). The SP-04 free-tag gap (OUT-0347) is the
   root cause for `single-en`/`multi-en-ja`/`base-blog`; SP-06 records it, does
   not judge SP-04, and does not repair it.
2. **The diagnostic run exposes real export-adjacent defects**: OUT-0353 (raw
   container in the Markdown mirror), OUT-0014 (no search index), OUT-0010 (no
   related block), and OG/JSON-LD state handling (OUT-0018/0038/0058 present
   requirement unmet; OUT-0039/0059 noindex/unlisted exclusion unmet).
3. The LLM-export core (membership, per-locale coverage, base awareness,
   transition pruning, determinism, legacy fail-closed) behaves correctly in the
   diagnostic run and in the transition inputs.

These are real candidate-product defects, reproducible from the frozen bytes.
They are not delivery defects of this execution.

## 7. Remaining blockers and scope

- No frozen input, branch or worktree was modified; no scope violation.
- SP-06 acceptance is blocked by the candidate defects above, not by missing
  evidence.
- SP-04 free-tag support is required before the binding SP-06 run can observe
  the state surfaces; a Pagefind index, OG metadata, correct JSON-LD state
  gating, a related-content block and container-free mirror output are required
  for a re-run to pass.
- `NOT_VERIFIED` and `CONFLICT` records are kept as such and are not downgraded.

## 8. Reproduce

```sh
FIXTURE_DIR=<q-fixture evidence dir> QPKG_DIR=<q-pkg evidence dir> \
QSP_DIR=<q-sp evidence dir> WORK=<scratch dir> OUT=<this directory> \
  bash harness/run.sh all
```

Subcommands: `frozen | sites | outcomes | exec-inputs | controls | aggregate`.
`SHA256SUMS` covers every evidence file except itself.
