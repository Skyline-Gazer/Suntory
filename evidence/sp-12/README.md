# SP-12 — Diagnostics, negative controls and security-subgate evidence

**Task:** THEB-19. Graph nodes/edges: `SP-12-START → SP-12-EXECUTED` (E055/E056/E057
prerequisites, E077 execution) and the acceptance chain
`SP-12-EXECUTED → SP-12-SECURITY-ACCEPTED → SP-12-ACCEPTED`
(E105/E109/E110), with decision edges E156 (OD-01), E171 (ICR-OD-04),
E180 (ICR-OD-11), E186 (ICR-OD-16) and E232 (SEC-FIX-EXECUTED →
SEC-FIX-REGRESSION-PASSED). Node and edge rows are copied verbatim to
`frozen-rows/effective-dependency-*.tsv`.

**Candidate under test:** frozen Q-PKG C1 `suntory-theme-0.0.0-poc.5.tgz`,
sha256 `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2`,
17827 bytes.

**Result: `SP-12-GATE = FAIL`.** Candidate evidence collection is complete and
reproducible, but three binding outcomes fail and the mandated security subgate
does not pass. This directory is one execution's evidence. It does **not**
accept the gate, does **not** decide OD-01 / ICR-OD-04 / ICR-OD-11 /
ICR-OD-16, and does **not** claim the AUTH-08 fixes were tested on C1.
Acceptance belongs to the independent reviewer as `EVIDENCE_ACCEPTANCE`.

## 1. Scope

Frozen register row `SP-12` (`frozen-rows/register-SP-12.tsv`) requires:
exit codes and fail-closed behaviour unchanged; removed features/config produce
explicit diagnostics; legacy password migration diagnostic; scanner assertions
only under Q-SP. Security acceptance binding: OD-01 + Q-SP (via ICR-OD-11) +
AUTH-08 fix evidence + legacy fixtures.

Frozen coverage (`frozen-rows/gate-coverage-SP-12.tsv`): `binding=210`,
`candidate=5`, `conflict=0`, `not_verified=0`, with 27 required fixtures and 5
optional agent fixtures. The joined table
(`frozen-rows/sp12-outcomes-joined.tsv`) carries all 215 rows; every one is
evaluated exactly once in `outcome-coverage.tsv` (`coverage-complete` PASS).

Outcome verdicts: **207 PASS, 3 FAIL, 5 CANDIDATE_PROBE**. A candidate probe is
recorded and never counted as acceptance, even when its observation passes.

Out of scope and not run: SP-12 acceptance itself, Owner decisions, other
gates, SPEC approval, Gate B, release, PR merge.

## 2. Frozen inputs verified before use

| Input | Identity | Verification |
|---|---|---|
| Q-FIXTURE | `research/shared-poc-q-fixture@0e108359228e834b7d15c85ad58161da1c86f6dd` | `sha256sum -c SHA256SUMS` exit 0; `SHA256SUMS` sha256 `cc7b6dcf…`; tree digest recomputed to `3caa8c1e…` (642 files, 5 symlinks) |
| Q-PKG | `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` | `sha256sum -c SHA256SUMS` exit 0 |
| C1 tarball | `suntory-theme-0.0.0-poc.5.tgz` | sha256 and byte length exact; installed package bytes equal the extracted tarball (`installed-parity` PASS) |
| Q-SP v7 | `research/shared-poc-q-sp@8559fc22cf8ec11a7b1b998a280b37d9c8e5ee68` | `sha256sum -c SHA256SUMS` exit 0; scanner sha256 `8a0c9a07…` |
| Audit | `audit-and-analysis@2d3be761df75c10dbc72c2dbb0c8573941d47c70` | ref verified for the ICR/OD contract rows copied to `frozen-rows/` |
| Product baseline | `dev = f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` | task branch created from this commit; `main`/`dev` untouched |

Frozen trees were extracted read-only. No frozen byte was rewritten; no tarball
was repacked; the adapter writes only a derived consumer tree.

## 3. Runtime and worktree

- host `DevBox`, Linux 7.0.0-44-generic x86_64; node v24.22.3, npm 11.19.1;
  no network dependency beyond the recorded npm install of `astro 7.4.13`.
- independent Multica worktree; branch `sp-12-evid` from `f3f1c085…`.
- one disposable consumer installs the frozen tarball as a real `file:`
  dependency; each case resets only its content tree and rebuilds.
  `TMPDIR` is pinned to disk-backed scratch because `/tmp` is tmpfs here.
- `environment.json` records host/toolchain/branch/baseline/candidate digest.

## 4. Method

Q-FIXTURE fixes the *fixture input dialect* only; its spec states field
spellings are placeholders for candidate construction to map to the candidate
SPEC. `harness/adapter.mjs` performs that mapping and records every decision in
`mapping/` using `MAPPED / PASS_THROUGH / DROPPED / UNMAPPED / ABSENT /
PRESERVED`. Diagnostics inputs are never sanitised: unknown keys, legacy
`password`/`encrypted`/`passwordHint`, unknown frontmatter and malformed YAML are
forwarded so the candidate itself produces (or fails to produce) the diagnostic.

- **Isolation.** A `content-entry` fixture is consumed as that one entry, with
  both collection roots created; `site-tree` fixtures are consumed whole. This
  keeps an unrelated entry from masking the entry under test.
- **Build surface.** Observed from the real `astro build` exit code and log; an
  `ABSENT` build expectation is about the withheld entry, not about whether the
  site built.
- **Dev surface.** A real Astro 7 dev server is started (background daemon),
  `/` and `/posts/<slug>/` are fetched, and the exact daemon PID is stopped
  afterwards. A server that cannot start is `NOT_VERIFIED` unless the production
  build failed closed on the same input with an actionable diagnostic, in which
  case the dev surface is `FAIL_CLOSED` (observed absence by construction).
- **PRUNE.** A genuine two-build probe per fixture: build the same entry with
  the restricting flags removed (public artifact present), restore the frozen
  entry byte-for-byte, rebuild in the same consumer, and require
  `pre_present && !post_present`. It is never inferred from one build.
- **Scanner spec.** No frozen SP-12 scan spec exists; the frozen artefact is the
  Q-SP v7 scanner plus the sentinel vocabulary
  (`fixtures/matrices/surface-sentinels.tsv`). `harness/scan-spec.mjs` derives the
  spec mechanically from the artifact: every text file is a `required_file`,
  required surfaces are the (depth class, extension) pairs actually present,
  all ten `POC_SENTINEL_NEG_*` strings are declared markers and forbidden, and
  binary bytes are counted and disclosed as NOT_VERIFIED.
- **Negative controls.** NC1 a one-byte tarball change is rejected; NC2 a clean
  config produces no unknown-key diagnostic; NC3 an injected private artifact
  flips the ABSENT expectation to FAIL; NC4 an unknown command exits 64 with
  `CLI_UNKNOWN_COMMAND`; NC5 a clean site still builds. All five are DETECTED
  (`controls/controls.tsv`).

## 5. Binding results

All nine `state` fixtures pass all 20 surfaces each (build/html/list/taxonomy/
related/sitemap/rss/atom/pagefind/llms/llms-full/mirror/og/jsonld/index exports/
assets/logs-cache/npm-tarball/dev/deploy-cache). The five two-build PRUNE probes
pass (`security/prune-probes.tsv`). Config/schema/CLI fixtures produce the
expected fail-closed diagnostics (`security/config-diagnostics-raw.tsv`), and
legacy encrypted content is rejected with `LEGACY_ENCRYPTED_FAIL_CLOSED`.

Three binding outcomes fail on C1:

| Outcome | Fixture | Expected | Observed | Evidence |
|---|---|---|---|---|
| OUT-0431 | FX-CFG-DEPRECATED-KEY | `WARN` on build: known deprecated key warns with replacement and the build succeeds (D-03 / ICR-OD-04) | `ERROR`: `[CONFIG_UNKNOWN_KEY]` and the build fails | `logs/20-validate-deprecated-key.log`, `logs/30-build-deprecated-key.log` |
| OUT-0439 | FX-CFG-MISSING-SCHEMA | `ERROR`: validator says run `astro sync`, exit 2 (D-13) | validator exits 0 with only `CONTENT_PAGES_MISSING` warning; build succeeds | `logs/20-validate-missing-schema.log`, `logs/30-build-missing-schema.log` |
| OUT-0387 | FX-PRIVATE-PREVIEW-OPTIN | `PRESENT` on dev: explicit local opt-in serves a local preview only (ICR-OD-16a) | dev serves 404 for the private entry; the adapter records `devPrivatePreview` as `UNMAPPED` because C1 has no such option | `devprobe/preview-optin.json`, `mapping/preview-optin.tsv` |

These are candidate defects, not harness errors: each was reproduced against a
clean install of the frozen tarball, and each expectation is copied from the
frozen outcome row.

## 6. Security subgate — FAIL

`security/auth08-c1-vs-dev.tsv` separates dev-source evidence from C1 evidence.
The dev fix is PR #27 (`552b4f23`, `f3f1c085` merge); it is **not** in C1, and
the evidence does not pretend otherwise.

| Item | Requirement | C1 verdict |
|---|---|---|
| SEC-R11-04 | new-post argv normalisation; no write outside content root | `NOT_VERIFIED` — C1 ships only `validate`/`check`; the surface does not exist in the tested artifact |
| SEC-R11-02 | VNDB whitelist + containment; disabled ⇒ no build-time write | `NOT_VERIFIED` — C1 has no VNDB generator |
| SEC-R11-12 | `private`/`files`/`publishConfig` + tarball audit | `PASS` — metadata complete, no packed file outside `files[]` (npm-implicit files only) |
| SEC-R11-16 | Q-SP qualification; no PASS on unscanned bytes | `PASS` — qualification and independent verification both PASS; C1 package and dist scans PASS with full accounting |
| RH-22 | duplicate locale / unknown config key diagnostics | `PASS` — `CONFIG_LOCALE_DUPLICATE`, `CONFIG_UNKNOWN_KEY` |
| G-P11-31a | allowed client projection builds and exposes the public value | `PASS` |
| G-P11-31b | one secret that must not appear in client output | `NOT_VERIFIED` — C1's strict schema admits no secret-bearing config field |
| G-P11-32 | synthetic secret absent from diagnostics/outputs | `PASS` — config secret rejected and redacted, never echoed |
| RH-33 / G-P11-30 | client import of a theme server-only module must fail naming import and boundary | **`FAIL`** — the positive projection builds, but `import { loadSiteConfig } from "suntory-theme/config"` in a client script also builds with exit 0: no server-module isolation boundary |
| G-P11-33 / G-P11-53 | diagnostics name file/path; legacy password, hint and body never echoed | `PASS` — inspected for the synthetic password, hint and body sentinels; none present |
| G-P11-10..19 | scanner exit codes, INCOMPLETE semantics, required files/surfaces, accounting | `PASS` — qualified by the Q-SP reproduction (104/104 scenarios, CLI 7/7, obligations 27/27) |

**SEC-FIX-REGRESSION-PASSED is not established** (E109 unmet): three AUTH-08
items are NOT_VERIFIED on the tested artifact. With RH-33 also failing, the
`SP-12-SECURITY-ACCEPTED` subgate is **FAIL**. Per the frozen register row this
blocks SP-12 acceptance and overall PoC acceptance; it does not block
independent non-security candidate experiments. No PASS was obtained by
shrinking scope.

## 7. Q-SP scanner evidence

`logs/70-qsp-tests.log` — self-tests exit 0.
`logs/71-qsp-qualify.log` — `QSP_QUALIFICATION=PASS` (104/104 scenarios, 27/27
obligations, scanner sha256 `8a0c9a07…`).
`logs/72-qsp-verify.log` — `QSP_VERIFICATION=PASS`, `failures=none`,
`incomplete=none`, verified against the pinned Git objects from the task repo.
C1 package scan: PASS, exit 0, 39/39 files text-scanned, 6 required surfaces
satisfied, accounting ok. Agent-base dist scan: PASS, exit 0, 9/9 text files,
5 surfaces. Injected control: appending `POC_SENTINEL_NEG_BODY` to `index.html`
produces one *unexpected* hit and exit 1 — the scan is sensitive to a single
injected marker. Binary artifacts remain counted-only and NOT_VERIFIED.

## 8. Assertions and controls

`assertions.tsv`: **292 PASS, 6 FAIL, 8 NOT_VERIFIED** (306 rows). The six FAIL
rows are the three binding outcome failures above, the duplicated
`build-missing-schema` harness assertion for OUT-0439, `rh-33-negative`, and
`sec-fix-regression`. The eight NOT_VERIFIED rows are the five candidate probes
(recorded, never acceptance), SEC-R11-04, SEC-R11-02, and G-P11-31b.

`commands.tsv` records 125 commands with exit codes and log paths; runtime roots
are replaced with role labels (`<Q-FIXTURE>`, `<Q-PKG>`, `<Q-SP>`, `<WORK>`,
`<REPO>`) so commands stay reproducible without leaking machine paths.

## 9. Residual unknowns and limitations

- SEC-R11-04 / SEC-R11-02 are dev-source fixes with no surface in C1. They can
  only be regression-tested on a build that ships those commands.
- G-P11-31b is not exercisable on C1: the strict schema (D-01) rejects every
  unknown key, and a value in a public field is public by contract.
- Binary artifacts (images/fonts) are counted, never text-scanned: NOT_VERIFIED.
- The dev surface on fail-closed inputs is recorded as `FAIL_CLOSED` (absence by
  construction), not as a 404 observation.
- Fixture-dialect keys C1 does not model (`features`, `comments`, `analytics`,
  `vndb`, `removed`, `devPrivatePreview`) are `UNMAPPED`; their absence
  assertions still hold, but no positive behaviour can be exercised.
- The five agent outcomes are unapproved candidate probes (AUTH-AGENT-TASKS-OPEN)
  and are never acceptance results.

## 10. Reproduce

```sh
export FIXTURE_DIR=<extracted q-fixture evidence dir>
export QPKG_DIR=<extracted q-pkg evidence dir>
export QSP_DIR=<extracted q-sp evidence dir>
export AUDIT_DIR=<extracted audit evidence dir>     # optional
export WORK=<disk-backed scratch dir>               # outside /tmp
export OUT=<this evidence/sp-12 dir>
bash harness/run.sh all
```

`harness/run.sh` also accepts a single phase: `frozen | install | config |
states | preview | agent | legacy | scan | security | controls | aggregate`.
Verify this archive with `sha256sum -c SHA256SUMS` from this directory.

## 11. Integrity and scope statement

Frozen refs were only read. The task branch contains this evidence and the
harness; nothing was pushed to `main`/`dev`, no history was rewritten, no frozen
input was repaired, and no candidate tarball was rebuilt. Every verdict above
is PASS, FAIL, NOT_VERIFIED or CANDIDATE_PROBE; no PASS was manufactured by
reducing required scope, and no NOT_VERIFIED was upgraded.
