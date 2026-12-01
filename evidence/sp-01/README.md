# SP-01 — Install, packaging and distribution boundary

**Task:** THEB-4 (graph node `SP-01-START -> SP-01-EXECUTED`, edge E066)
**Candidate:** frozen Q-PKG C1 `suntory-theme-0.0.0-poc.5.tgz`
**Result: `SP-01-GATE = FAIL`** — the workflow, evidence delivery and safety
boundaries are complete; the negative product evidence below is real and
reproducible.

This directory is the evidence for one execution. It does **not** accept the
gate; acceptance belongs to the independent reviewer.

## 1. Scope

In scope (frozen register row `SP-01`, copied verbatim to
`frozen-rows/register-SP-01.tsv`):

- tarball whitelist reflects retained scope (G-P11-40, G-P11-45, SEC-R11-12);
- both npm and pnpm clean install/build/check/preview, engines (G-P11-41);
- the local packed candidate is installed and exercised before publish
  (G-P11-43);
- the 9 binding fixture outcomes on `FX-OPTIONAL-DEFAULT-OFF` and
  `FX-REMOVE-ABSENCE`, plus the 1 `NOT_VERIFIED` limitation (OUT-0399);
- the required site inputs `SITE-SINGLE-EN`, `SITE-MULTI-EN-JA`,
  `SITE-UPGRADE`, consumed with C1.

Out of scope and not run: G-P11-42 (upgrade/rollback, SP-08), G-P11-44
(post-release, DEFERRED), Q-SP scanner obligations, SPEC, Gate B, release,
publish, PR merge.

## 2. Frozen inputs verified before use

| Input | Identity | Verification |
|---|---|---|
| Q-FIXTURE | `research/shared-poc-q-fixture@0e108359228e834b7d15c85ad58161da1c86f6dd` | `sha256sum -c SHA256SUMS` exit 0; `SHA256SUMS` sha256 `cc7b6dcf…`; tree digest recomputed to `3caa8c1e…` (642 files, 5 symlinks) with the frozen `validate_fixtures.py` algorithm |
| Q-PKG | `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` | `sha256sum -c SHA256SUMS` exit 0 (271 entries) |
| C1 tarball | `suntory-theme-0.0.0-poc.5.tgz` | sha256 `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2`, 17827 bytes — exact match |
| Q-SP v7 | `8559fc22…` | scanner sha256 `8a0c9a07…` recorded; not consumed (no SP-01 scanner obligation) |
| Product baseline | `dev = f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` | task branch `sp-01-poc` created from this commit |

Frozen trees were extracted read-only into scratch storage. No frozen byte was
rewritten, no tarball was repacked, `main` and `dev` were not touched.

## 3. Runtime and worktree

- host `DevBox`, Linux 7.0.0-44-generic x86_64; model `group/free-deepseek[1m]`;
  multica CLI 0.13.0; Claude Code 2.1.326; node v24.22.3, npm 11.19.1, pnpm 12.23.0.
- Independent Multica worktree, branch `sp-01-poc` at `f3f1c085…`; the sibling
  worktrees of other agents are untouched (`task-contract.tsv`).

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
- fixture `package.json`/`pnpm-lock.yaml` of `SITE-UPGRADE` dropped because they
  pin the forbidden historical `poc.1`; C1 is installed instead.

`features`, `removed`, `devPrivatePreview`, `comments`, `analytics`, `vndb` have
no C1 counterpart and are recorded as `UNMAPPED`; the absence outcomes below are
assertions about exactly those surfaces. The mapping never resolves a semantic
gap: unregistered free tags and the missing search index are reported, not
silenced.

Each site/manager pair gets a disposable consumer that installs the frozen
tarball as a real `file:` dependency (`dependencies.suntory-theme`), and runs
the installed package, never the source tree. Installed package bytes are
compared against the extracted frozen tarball.

All checks are PASS/FAIL/NOT_VERIFIED; a check that cannot run is `INCOMPLETE`
and never PASS. Five negative controls prove the detectors can fail
(`controls.tsv`).

## 5. Results

100 assertions (`assertions.tsv`), 51 recorded commands with exit codes
(`commands.tsv`).

| Gate | Verdict | Basis |
|---|---|---|
| G-P11-40 | **FAIL** | tarball is within the `files` whitelist, has no lifecycle scripts, no content/fixtures/tests, no removed-feature assets — but the declared whitelist lists `README.md`, which the tarball does not contain, so “file set equals whitelist” is not met |
| G-P11-41 | **PASS** | npm and pnpm packed install, build, `astro check` and `astro preview` all exit 0 on the optional-default-off consumer; preview served `/posts/public/` and `/` with 200; `engines.node =>=22.23.4` equals the product baseline; peer `astro ^7.4.13` matches the pinned 7.4.13 |
| G-P11-43 | **PASS** | the frozen tarball file (not a registry version, not a simulated package) is installed by both managers, resolves inside `node_modules`, is byte-identical to the tarball, and is exercised: build, check, `--version`, `validate --json` |
| G-P11-45 | **PASS** | all 11 export targets resolve and are inside the whitelist; necessary build-time source (`src/routes`, `src/views`) is allowed; no tests/content/fixtures |
| SEC-R11-12 | **FAIL** | `private: true` and the `files` whitelist are present and the tarball audit is clean, but `publishConfig: {access: public}` is present; the frozen residual records SEC-R11-12 as `OPEN_NOT_PASSED` |
| Binding outcomes | **FAIL** | 8 PASS, 1 FAIL (OUT-0398), 1 NOT_VERIFIED (OUT-0399) |

### Binding fixture outcomes

`outcome-coverage.tsv` (npm primary, pnpm agrees on every row):

| Outcome | Fixture | Surface | Expected | Observed | Verdict |
|---|---|---|---|---|---|
| OUT-0394 | FX-OPTIONAL-DEFAULT-OFF | build | PRESENT | PRESENT | PASS |
| OUT-0395 | FX-OPTIONAL-DEFAULT-OFF | html | PRESENT | PRESENT | PASS |
| OUT-0396 | FX-OPTIONAL-DEFAULT-OFF | assets | ABSENT | ABSENT | PASS (no feature assets exist in the output at all) |
| OUT-0397 | FX-OPTIONAL-DEFAULT-OFF | logs_cache | ABSENT | ABSENT | PASS |
| OUT-0398 | FX-OPTIONAL-DEFAULT-OFF | pagefind | PRESENT | **ABSENT** | **FAIL** |
| OUT-0399 | FX-OPTIONAL-DEFAULT-OFF | routes | NOT_VERIFIED | — | NOT_VERIFIED (needs runtime network observation) |
| OUT-0400 | FX-REMOVE-ABSENCE | build | PRESENT | PRESENT | PASS |
| OUT-0401 | FX-REMOVE-ABSENCE | html | PRESENT | PRESENT | PASS |
| OUT-0402 | FX-REMOVE-ABSENCE | routes | ABSENT | ABSENT | PASS |
| OUT-0403 | FX-REMOVE-ABSENCE | assets | ABSENT | ABSENT | PASS |

The scope fixtures build identically under npm and pnpm
(`outcome-manager-parity-*`). `logs_cache` was checked against the build log
and `node_modules/.astro`; `assets`/`routes` against the full `dist` inventory
and every HTML/JS/CSS/XML/TXT/MD reference.

### Required site inputs

`fixture-consumption.tsv`:

| Input | Consumers | Build | Observation |
|---|---|---|---|
| SITE-SINGLE-EN | npm | **FAIL** | C1 rejects `TAXONOMY_UNKNOWN_TERM term=POC_SENTINEL_POS_SITEMAP` |
| SITE-MULTI-EN-JA | npm | **FAIL** | C1 rejects `TAXONOMY_UNKNOWN_TERM term=unregistered-tag` |
| SITE-UPGRADE | npm | PASS | install/build/check/CLI validate pass with user `public/` and `src/` files present |
| FX-OPTIONAL-DEFAULT-OFF | npm, pnpm | PASS | binding outcomes above |
| FX-REMOVE-ABSENCE | npm, pnpm | PASS | binding outcomes above |

Both site failures are the same semantic gap: the fixtures model free tags
(`FX-TAX-FREE`, expected “unregistered free tag falls back to implicit term”),
which is the **SP-04** binding outcome OUT-0347, while C1 requires every tag to
be a registered term. SP-01 records the observation and does not judge SP-04.

### Negative controls

`controls.tsv` — all five detected: tampered tarball byte, unexpected tarball
entry, missing export target, injected removed-feature asset, and pagefind
presence/absence flipping OUT-0398.

## 6. Findings

1. **OUT-0398 FAIL — no search index.** C1 produces no pagefind output; the
   `dist` inventory of both scope fixtures contains no `_pagefind` artifact and
   no search index. Binding for SP-01.
2. **G-P11-40 FAIL — whitelist equality.** `files` declares `README.md`; the
   tarball has 39 entries and no README. No extra/unexpected file exists, so the
   tarball is a strict subset of the declared whitelist.
3. **SEC-R11-12 FAIL — `publishConfig` present** (`access: public`) on a
   `private: true` package. Publish is still refused by `private: true`; the
   literal frozen condition is not met and the residual is already
   `OPEN_NOT_PASSED`.
4. **Required site inputs unusable under C1** for the free-tag semantics
   (details above), which blocks collecting site-level behaviour on those two
   trees. Not an SP-01 packaging defect.

## 7. Not claimed

No SP-04/SP-08/SP-10 verdict, no scanner run, no upgrade/rollback, no runtime
network observation, no SPEC, Gate B, release or publish, and no acceptance.
`SP-01-ACCEPTED` remains for the reviewer.

## 8. Reproduction

```sh
# read-only extractions of the frozen trees (any scratch location)
git archive research/shared-poc-q-fixture docs/evidence/2026-12-01-shared-poc-q-fixture | tar -x -C "$SCRATCH"
git archive research/shared-poc-candidates docs/evidence/2026-12-01-shared-poc-candidates | tar -x -C "$SCRATCH"

FIXTURE_DIR="$SCRATCH/docs/evidence/2026-12-01-shared-poc-q-fixture" \
QPKG_DIR="$SCRATCH/docs/evidence/2026-12-01-shared-poc-candidates" \
WORK=/path/on/disk/scratch OUT="$PWD/evidence/sp-01" \
bash evidence/sp-01/harness/run.sh all
```

Network access to the npm registry is required to install `astro@7.4.13`,
`@astrojs/check@0.9.12` and `typescript@6.0.3` into the disposable consumers.
`/tmp` on this host is tmpfs; use a disk-backed `WORK`.

## 9. File map

```
assertions.tsv            100 assertions: status, id, detail, evidence path
commands.tsv              every command with exit code and log path
gate-verdicts.tsv         gate -> verdict with the assertions that produced it
outcome-coverage.tsv      the 10 SP-01 binding outcomes, expected vs observed
outcome-parity            npm/pnpm agreement per scope fixture
fixture-consumption.tsv   required fixture inputs and their build result
controls.tsv              five negative controls
task-contract.tsv         task/graph/authority/frozen-input bindings
environment.json          runtime, toolchain, worktree, frozen digests
frozen-rows/              exact frozen contract rows used (byte copies)
tarball/                  listing, whitelist analysis, exports, removed-feature scan
mapping/                  fixture -> C1 mapping decision + mapped file hashes
inventories/              dist file inventories, asset/log scans, parity hashes
logs/                     raw command output, sanitized (<WORK>, <REPO>, <Q-…>)
outcomes/                 per-manager outcome tables
harness/                  the whole harness (run.sh + five node scripts)
SHA256SUMS                checksums of every file above except itself
```
