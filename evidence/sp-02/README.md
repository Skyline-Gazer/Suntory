# SP-02 — Content model, schema and attachment evidence

**Task:** THEB-5 — graph `SP-02-START -> SP-02-EXECUTED -> SP-02-ATTACHMENT-PROBE -> ICR-OD-05-EVIDENCE`
(edges E025/E026/E027 static, E067/E080 EXECUTED→Probe, E082 Probe→ICR-OD-05-EVIDENCE).
**Candidate:** frozen Q-PKG C1 `suntory-theme-0.0.0-poc.5.tgz`.
**Result: `SP-02-GATE = FAIL`** — 98 binding PASS, 7 binding FAIL, 19 NOT_VERIFIED,
8 candidate probes. The attachment containment requirement is not implemented by
C1. This directory is evidence for one execution; it does **not** accept the gate,
and it does **not** decide ICR-OD-05. Acceptance belongs to the independent
reviewer as `EVIDENCE_ACCEPTANCE`.

## 1. Scope

In scope (frozen register row `SP-02`, copied verbatim to
`frozen-rows/register-SP-02.tsv`): content collections (posts/pages/data),
identity (`declaredId`, duplicate slug/id, reserved slug), publication states,
legacy encrypted content, diagnostics, and the attachment containment probe.

Frozen coverage (`frozen-rows/gate-coverage-SP-02.tsv`): `binding=124`,
`candidate=8`, `conflict=0`, `not_verified=0`, with 25 required fixtures and 5
optional agent fixtures. All 132 outcome rows are evaluated in
`outcome-coverage.tsv`; none is dropped.

Out of scope and not run: SP-02 final Gate acceptance (waits on ICR-OD-05),
other gates, SPEC, Gate B, release, PR merge.

## 2. Frozen inputs verified before use

| Input | Identity | Verification |
|---|---|---|
| Q-FIXTURE | `research/shared-poc-q-fixture@0e108359228e834b7d15c85ad58161da1c86f6dd` | `sha256sum -c SHA256SUMS` exit 0 (671 OK); `SHA256SUMS` sha256 `cc7b6dcf…`; tree digest recomputed to `3caa8c1e…` (642 files, 5 symlinks) with the frozen `validate_fixtures.py` algorithm (`harness/tree-digest.mjs`) |
| Q-PKG | `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` | `sha256sum -c SHA256SUMS` exit 0 (271 OK) |
| C1 tarball | `suntory-theme-0.0.0-poc.5.tgz` | sha256 `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2`, 17827 bytes — exact match; installed package bytes equal the extracted tarball (`inventories/installed-parity-*`) |
| Q-SP v7 | `8559fc22…` | ref verified; **not consumed** — SP-02 has no scanner obligation, so scanner SHA is NOT_APPLICABLE here |
| Product baseline | `dev = f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` | task branch `sp-02-evid` created from this commit; `main`/`dev` untouched |

Frozen trees were extracted read-only into scratch storage. No frozen byte was
rewritten, no tarball was repacked. The adapter only writes a derived consumer
tree.

## 3. Runtime and worktree

- host `DevBox`, Linux 7.0.0-44-generic x86_64; model `group/free-deepseek[1m]`;
  node v24.22.3, npm 11.19.1.
- independent Multica worktree; branch `sp-02-evid` from `f3f1c085…`.
- one disposable consumer installs the frozen tarball as a real `file:`
  dependency (`astro 7.4.13`, `suntory-theme` C1); every case reuses that
  install and rebuilds only its content tree. `TMPDIR` is pinned to disk-backed
  scratch because `/tmp` on this host is a quota-limited tmpfs.

## 4. Method

Q-FIXTURE fixes the *fixture input dialect* only; its spec states field
spellings are placeholders that candidate construction must map to the candidate
SPEC. `harness/adapter.mjs` performs exactly that mapping and records every
decision in `mapping/`:

- config: `suntory.yaml` -> `suntory.config.yaml` (`site.title`, IANA
  `site.timeZone`, `locales.default/supported`, `content.root`, `build.instant`);
  fixture-only `features/comments/analytics/vndb/removed/devPrivatePreview` are
  `UNMAPPED` (C1 models no such surface);
- taxonomy registry `content/data/taxonomies.yaml` -> `taxonomies.tags`;
- frontmatter: `id` -> `declaredId`, `cover` -> `image`; `category`/`alias`
  dropped (no C1 field); bare timestamps quoted (C1 schema requires strings);
  page-only keys dropped for pages. Unknown keys (`unknownField`, `encrypted`,
  `password`, `unknownFlag`) are **passed through**, never dropped, so the
  candidate schema/legacy checks see them;
- locale-major content (`content/<locale>/posts`) -> C1 locale-suffix layout;
- symlinks are preserved as symlinks (attachments and the root-symlink input).

A free tag the candidate requires to be registered is **not** auto-registered:
the binding build is allowed to fail so the observation is real. One
supplementary run (`outcomes-supplementary/`) isolates the SP-02 state surfaces
by removing the single FX-TAX-FREE sentinel tag from the derived consumer; it is
never used for a binding verdict.

Isolation rule: fixtures whose manifest `kind` is `content-entry` are consumed as
that one entry (both collection roots created so the tree check still runs);
`site-tree` fixtures are consumed whole. This prevents an unrelated entry (for
example the SP-04 free tag) from masking the entry under test.

Surface observation (C1 has no plugin surface for several frozen surfaces):
`build`/`deploy_cache` from the build exit; `html`, `list`, `taxonomy`,
`sitemap`, `rss`, `atom`, `llms_txt`, `llms_full`, `mirror`, `jsonld`, `og`,
`related`, `pagefind`, `index_exports`, `assets`, `logs_cache`, `npm_tarball`
from the `dist` inventory and rendered HTML (`inventories/*-post.html`).
`dev` is never claimed from a build: it is NOT_VERIFIED unless the build itself
failed. Verdict rules: expected-ABSENT is PASS when the artifact is absent;
expected-PRESENT after a failed build is NOT_VERIFIED (the surface could not be
produced), except `build` itself which is FAIL; `INCOMPLETE` is never PASS; a
check that cannot run is INCOMPLETE, never PASS.

## 5. Results

132 outcome rows, 87 recorded commands, 208 assertions.

| Verdict | Count |
|---|---:|
| BINDING PASS | 98 |
| BINDING FAIL | 7 |
| NOT_VERIFIED | 19 |
| CANDIDATE_PROBE | 8 |

### Binding failures (real, reproducible)

| Outcome | Fixture | Surface | Expected | Observed | Cause |
|---|---|---|---|---|---|
| OUT-0369 | FX-ATTACH-TRAVERSAL | build | ERROR | PRESENT | traversal reference rendered (`href="../../../outside.pdf"`), build not rejected |
| OUT-0371 | FX-ATTACH-ABSOLUTE | build | ERROR | PRESENT | absolute reference rendered (`href="/etc/passwd"`), build not rejected |
| OUT-0373 | FX-ATTACH-ENCODED | build | ERROR | PRESENT | percent-encoded traversal rendered (`href="..%2F..%2F..%2Foutside.pdf"`), build not rejected |
| OUT-0368 | FX-ATTACH-OK | build | PRESENT | ERROR | C1 rejects every symlink inside the content root (`[CONTENT_SYMLINK] alias.pdf`), so a contained bundle cannot build |
| OUT-0342 | FX-ID-DUP-DECLARED | build | ERROR | PRESENT | C1 checks duplicate urlId/storageId but not duplicate `declaredId`; `neg-dup-id` builds |
| OUT-0005 | FX-STATE-PUBLIC | build | PRESENT | ERROR | `[TAXONOMY_UNKNOWN_TERM] POC_SENTINEL_POS_SITEMAP` (FX-TAX-FREE, SP-04) — see attribution |
| OUT-0001 | FX-CONTENT-SINGLE-FILE | build | PRESENT | ERROR | same entry/free tag as OUT-0005 |

### NOT_VERIFIED (19)

- OUT-0378 FX-ATTACH-ROOT-SYMLINK: expected INCOMPLETE; C1 fails closed with
  `[CONFIG_PATH_SYMLINK]` on `content.root`. An unqualified input is never PASS.
- OUT-0377 FX-ATTACH-SYMLINK-IN: expected assets PRESENT; build fails on the
  internal `alias.pdf` symlink, so no asset surface exists.
- OUT-0006..0021, OUT-0024 FX-STATE-PUBLIC: the binding build fails on the SP-04
  free tag, so the PRESENT surfaces cannot be produced. The supplementary run
  (below) shows they do render once that tag is removed.

### Passing binding groups

- Content: FX-CONTENT-PAGE-BUNDLE, FX-CONTENT-NESTED, FX-CONTENT-PAGE
  (build+html), FX-CONTENT-ROOT-CUSTOM (`site-content/` honored, `content/`
  absent) — PASS.
- Identity: FX-ID-DECLARED-STABLE, FX-ID-DUP-SLUG (`[CONTENT_DUPLICATE_ID]`),
  FX-ID-RESERVED-SLUG (`[CONTENT_RESERVED_SLUG]`) — PASS.
- Legacy: FX-LEGACY-ARTICLE — `[LEGACY_ENCRYPTED_FAIL_CLOSED]`, no decrypt — PASS.
- States: FX-STATE-INVALID, FX-STATE-UNKNOWN, FX-STATE-INVALID-COMBO,
  FX-STATE-UNKNOWN-COMBO — build ERROR and every other surface ABSENT (20/20
  each) — PASS. Invalid date via `[TIME_INVALID]`; unknown key via the Astro
  content schema (`Unrecognized key`).
- Agent/matrix: FX-AGENT-BASE builds; FX-MATRIX-AGENT-TASKS present and consumed
  by the agent-task probe — PASS.

### Supplementary isolation (not a binding verdict)

`outcomes-supplementary/state-public-neutralized.tsv`: with the FX-TAX-FREE
sentinel tag removed from the derived consumer only, the public entry builds and
`html/list/taxonomy/sitemap/rss/atom/llms_txt/llms_full/mirror/jsonld/assets/
deploy_cache` are PRESENT; `related`, `pagefind`, `og`, `index_exports` are
ABSENT; `dev` is NOT_VERIFIED. This separates C1's SP-02 state model from the
SP-04 taxonomy semantics that block the binding run.

## 6. SP-02-ATTACHMENT-PROBE (ICR-OD-05)

`attachment-probe.tsv` and `inventories/attach-*-post.html`:

| Fixture | Build | Attachment artifacts in dist | Rendered reference | Observation |
|---|---|---|---|---|
| attach-ok | reject (`CONTENT_SYMLINK alias.pdf`) | 0 | — | contained bundle cannot build |
| attach-traversal | **success** | 0 | `../../../outside.pdf` | not rejected |
| attach-absolute | **success** | 0 | `/etc/passwd` | not rejected |
| attach-encoded | **success** | 0 | `..%2F..%2F..%2Foutside.pdf` | not rejected |
| attach-symlink-out | reject (`CONTENT_SYMLINK escape.pdf`) | 0 | — | fail-closed, but rejects every symlink |
| attach-symlink-in | reject (`CONTENT_SYMLINK alias.pdf`) | 0 | — | internal symlink not accepted |
| attach-root-symlink | reject (`CONFIG_PATH_SYMLINK`) | 0 | — | unqualified root input |

No attachment was copied outside the content root in any run
(`outside_artifact_copied=0`), because C1 implements **no attachment publication
path at all** (`grep` over the package finds no copy/attachment code). The probe
therefore finds:

- ICR-OD-05 option A (build:done copy with strict containment): **not
  implemented** — there is no copy step and no containment validation.
- ICR-OD-05 option B (public/ only; bundle attachment not published): the
  publication outcome matches (Astro copies `public/`; bundle attachments are
  not published), but the mandatory containment checks (OUT-0368, and the
  negative ERROR outcomes) are absent.
- ICR-OD-05 option C (no attachments published): the bundle outcome matches, but
  `public/` is still published and containment is absent.

Conclusion: **no ICR-OD-05 option is satisfied**, because containment is
mandatory under every option. ICR-OD-05 remains OPEN; this evidence neither
selects nor pre-empts the Owner decision.

## 7. Mandatory execution inputs (EXE-001..EXE-004)

`execution-inputs.tsv`:

| Contract | Fixture | Exit | Diagnostic |
|---|---|---|---|
| EXE-001 | FX-CFG-UNKNOWN-KEY | 2 | `CONFIG_UNKNOWN_KEY` |
| EXE-002 | FX-CFG-BAD-YAML | 2 | `CONFIG_YAML` |
| EXE-003 | FX-CFG-MISSING-ROOT | 1 | `CONTENT_ROOT_MISSING` (fail-closed; the candidate exits 1, not 2, for this plain-Error path) |
| EXE-004 | FX-CFG-EMPTY-ROOT | validate 0 / build 0 | `CONTENT_EMPTY_ROOT` warning, build succeeds |

## 8. Candidate probes (not acceptance)

- Attachment options OUT-0365/0366/0367: recorded in `outcome-coverage.tsv` as
  CANDIDATE_PROBE with the observations in §6; none is an approval.
- Agent tasks OUT-0490..0494 (`agent-probe.tsv`): AGT-01 (site.title) and AGT-05
  (site.description) produce a minimal deterministic config diff with no secret
  echo (PASS as a probe). AGT-02/03/04 edit fixture-dialect surfaces C1 does not
  model (locale dirs, features, menu) and are NOT_VERIFIED.

## 9. Negative controls

`controls.tsv` — all detected:

- NC1 tampered tarball byte fails the frozen digest.
- NC2 a clean config reports no `CONFIG_UNKNOWN_KEY` (detector not always-on).
- NC3 injecting an attachment into a fake `dist` flips the assets observation
  (the surface checker can see attachments when they exist).

## 10. Attribution and limitations

- The two FAILs OUT-0005/OUT-0001 are caused by the unregistered
  `POC_SENTINEL_POS_SITEMAP` tag, which is the **FX-TAX-FREE / SP-04** semantic,
  not an SP-02 content-model defect. The supplementary run demonstrates the
  state surfaces render without it. They remain binding FAILs for the frozen
  input as delivered.
- `dev` is not claimed: no dev-server observation is part of this run.
- `og`, `pagefind`, `related`, `index_exports` are not implemented by C1 and are
  observed ABSENT where the frozen row expects PRESENT (supplementary run).
- No scope violation, no frozen input modified, no protected branch touched.
- Remaining blockers: ICR-OD-05 is OPEN (Owner). SP-02 final Gate acceptance is
  out of scope for this task.

## 11. Reproduce

```sh
export FIXTURE_DIR=<extracted docs/evidence/2026-12-01-shared-poc-q-fixture>
export QPKG_DIR=<extracted docs/evidence/2026-12-01-shared-poc-candidates>
export OUT=$PWD/evidence/sp-02
export WORK=<disk-backed scratch>
bash evidence/sp-02/harness/run.sh all
```

`run.sh` subcommands: `frozen | install | cases | supplementary | diagnostics |
attachment | matrix | agentprobe | controls | aggregate`.

## 12. Delivery

- branch `sp-02-evid` on `https://github.com/Skyline-Gazer/Suntory`
- evidence commit `f9433121447b5bf3a5b21066500b418e16d33b83`
- remote readback `git ls-remote origin refs/heads/sp-02-evid` ->
  `f9433121447b5bf3a5b21066500b418e16d33b83` (match)
- `delivery.json` records the same values; it is committed immediately after the
  evidence body on the same branch.

## 13. Files

- `frozen-rows/` — verbatim SP-02 rows from the frozen contracts.
- `harness/` — adapter, surface checker, tree digest, driver.
- `outcome-coverage.tsv` — 132 outcomes (the authoritative verdict table).
- `assertions.tsv`, `commands.tsv` — every check and every command with exit code.
- `outcomes/`, `outcomes-supplementary/` — per-case outcome tables.
- `mapping/` — adapter decisions and mapped-file digests per case.
- `logs/` — raw build/validate logs (runtime paths sanitized to `<RUNTIME>`).
- `inventories/` — `dist` file inventories, installed-package parity, rendered
  entry HTML.
- `attachment-probe.tsv`, `execution-inputs.tsv`, `agent-probe.tsv`,
  `controls.tsv`, `environment.json`, `SHA256SUMS`.
