# SP-05 evidence — sitemap / feeds / SEO (THEB-9)

Gate: **SP-05** of the Shared PoC gate set. Candidate: **C1 = `suntory-theme@0.0.0-poc.5`**.
Product baseline: `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` (frozen `dev`).
Branch under test: `sp-05-poc` (evidence only; the candidate source is frozen and was not modified).

**Local gate verdict: `FAIL`.**
Binding rows: `pass=9 fail=5 not_verified=153`; approved NOT_VERIFIED `1`; conflict-history `1`.
Diagnostic (non-binding) rows: `pass=153 fail=14 not_verified=1`.
This is an executor result, not acceptance; the Suntory Reviewer decides.

## 1. Scope and authority

- The authoritative SP-05 obligations are the **169 frozen `gate-outcome-coverage.tsv` rows** for `SP-05`, joined to `expected-outcomes.tsv` and to the 25 fixture ids in `surface-contract.tsv`.
- `execution-input-contract.tsv` contains **no SP-05 rows** (it covers SP-02 and others), so it adds no SP-05 execution input.
- That file's source column cites `shared-poc-protocol.md §6`. **No such document exists anywhere in the frozen fixture tree** (verified with `find -iname '*protocol*'`, no matches). The cited text could not be consulted; no obligation was invented from it.
- The SP-05 register row (verbatim copy in `frozen-rows/register-SP-05.tsv`) declares `security_acceptance_binding = NONE (no separate security subgate)`, `experiment_authorization = AUTH-01`, prerequisite `Q-FIXTURE + Q-PKG`.
- Free tags are legal under SP-04 (`OUT-0347`, `AUTH-ICR-OD-06`), while C1 rejects unknown taxonomy terms. That cross-gate disagreement is reported here, not resolved here.

## 2. Frozen inputs and integrity

| Input | Digest | Verified |
| --- | --- | --- |
| candidate `suntory-theme-0.0.0-poc.5.tgz` (17827 B) | `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2` | sha256 + size |
| Q-FIXTURE tree | `3caa8c1ea7cd2733b6b6f803d7659ffc4b1170bba1edb1123432c7bd6db26af5` | tree digest (642 files, 5 symlinks) |
| Q-FIXTURE `SHA256SUMS` | `cc7b6dcfcbe2acc1c94c82343fa9960b375dd74dbcddf3377a772e0a321761b2` | `sha256sum -c` all OK |
| Q-SP v7 scanner `scan-leaks-qsp.mjs` | `8a0c9a07062c36a1b74b1a2a394f3bd64f109a8dcede39de113b58d880592984` | `sha256sum`, matches the issue |
| Q-SP v7 `fixtures/fixture-spec.json` | file `9d8975bfc47800093de6003bef91f66e60926d728d230b35324c7a270105008f`; embedded `"digest"` `68eee1ec…` | frozen `SHA256SUMS` agrees; see discrepancy note below |

The candidate was consumed read-only and installed as `file:./suntory-theme-0.0.0-poc.5.tgz`; no repack, no replacement, no source patch. All frozen digests were checked **before** any experiment (`assertions.tsv`, `logs/00-…`, `logs/01-…`, `logs/02-…`, `logs/03-…`, `logs/05-…`, `logs/06-…`). The product-baseline check compares the branch point (`git merge-base HEAD origin/dev`) with `f3f1c085…`, and asserts that the only commits on top of it touch `evidence/sp-05/`.

**Digest-label discrepancy (recorded, not resolved by amendment):** the issue text calls `68eee1ec…` the SHA256 of Q-SP `fixtures/fixture-spec.json`. That value is actually the source-spec digest **embedded inside** the JSON; the file's own SHA256 is `9d8975bf…`, which is what the frozen tree's `SHA256SUMS` lists. Both values were checked. SP-05 consumes neither value (the scanner digest is the applicable security input and it matches exactly), so this does not change any SP-05 observation; it is surfaced for the integrator.

## 3. Method

1. `frozen` — verify Q-PKG and Q-FIXTURE digests, copy the SP-05 rows verbatim from the frozen dataset, assert 169 gate rows.
2. For each required site, build a minimal consumer (Astro 7.4.13 + the packed C1), map the frozen fixture dialect through the documented adapter, and `npm install` + `npx astro build`.
   - **Binding** mapping is strict: fixture dialect only, free tags untouched, unknown keys passed through so the candidate schema decides (fail closed).
   - **Diagnostic** mapping is a declared deviation used only to observe behaviour: unknown taxonomy terms are registered, and one derived site (`state-combos-future`) keeps only the FUTURE-UNLISTED entry so SP-10 legacy-encrypted and SP-02 invalid-date constructs do not mask the SP-05 surface. Diagnostics never decide the gate.
3. `outcomes` — evaluate every frozen SP-05 outcome against the built `dist/` (XML well-formedness, sitemap locs, alt links, RSS/Atom channel+items, canonical/hreflang, OG, JSON-LD, related, mirror, list/taxonomy containment), plus dev-only routes served by `astro dev`.
4. `controls` — 10 negative controls, each planting a defect a detector must catch.
5. `aggregate` — join the frozen rows with the observations, validate classification/expectation/surface/fixture identity, then compute the verdict (`FAIL` if any binding FAIL, `PARTIAL` if only NOT_VERIFIED, else `PASS`).

The adapter is `harness/map-fixture.mjs` (fixture dialect → C1 SPEC: `suntory.yaml` → `suntory.config.yaml`, locale-major content → locale-suffix layout, `id` → `declaredId`, `cover` → `image`, drop `category`/`alias`/`legacyGuid`, quote bare timestamps). Checks live in `harness/detect.mjs` and `harness/check-outcomes.mjs`.

## 4. Results

Gate row coverage: **169/169**. Binding rows: **167** (`9/5/153`). Conflict-history rows observed as conflict, never pass/fail: **1** (`OUT-0049`, noindex taxonomy). Approved NOT_VERIFIED: **1** (`OUT-0390`, legacy GUID serializer).

### Binding FAILs (5)

| Outcome | Fixture | Surface | Observed |
| --- | --- | --- | --- |
| OUT-0389 | FX-FEED-LEGACY-GUID | rss | GUID is `urn:suntory:post:<id>:<locale>`, expected frozen `urn:post:<declaredId>` |
| OUT-0414 | FX-FEED-COLLISION | build | duplicate `declaredId` accepted silently; build exit 0, no collision diagnostic |
| OUT-0005 | FX-STATE-PUBLIC | build | strict site does not build → build behaviour unobservable (`TAXONOMY_UNKNOWN_TERM`) |
| OUT-0025 | FX-STATE-UNLISTED | build | same build failure |
| OUT-0045 | FX-STATE-NOINDEX | build | same build failure |

The three `build` FAILs are a direct consequence of the strict binding build failing on the frozen free-tag constructs, not a separate defect claim: the candidate exits 1 in `astro:config:setup` with `[TAXONOMY_UNKNOWN_TERM]` for `POC_SENTINEL_POS_SITEMAP`, `unregistered-tag`, `AI`, etc. Because a required site does not build, its build surface cannot be observed as PRESENT, and the honest verdict for those rows is FAIL rather than PASS.

All other binding rows (153) are `NOT_VERIFIED`: their site could not be built under the strict dialect, so no observation exists. They are not counted as passes.

### Diagnostic findings (non-binding, 14 FAIL)

These isolate real C1 behaviour once the adapter unblocks the build; they do **not** decide the gate:

- `OUT-0404` — no `robots.txt` emitted.
- `OUT-0405` — `/blog/` canonical, hreflang and internal links are correct, but `og:*` is missing.
- `OUT-0389` / `OUT-0408` / `OUT-0409` — feed identity format `urn:suntory:post:<id>:<locale>` instead of the frozen `urn:post:<declaredId>` (RSS and Atom).
- `OUT-0414` — no feed-id collision detection; duplicate `declaredId` accepted.
- `OUT-0010` — related block absent on public post.
- `OUT-0014` — pagefind output absent.
- `OUT-0018` / `OUT-0038` / `OUT-0058` — OG tags absent for public / unlisted / noindex.
- `OUT-0039` / `OUT-0059` — JSON-LD present on unlisted and noindex pages, expected ABSENT.
- `OUT-0353` — markdown mirror keeps the raw `:::` container instead of deterministic degradation.

### Binding PASSes (9) — behaviours confirmed

- Timezone semantics: bare `2026-11-01` in Asia/Tokyo → `Sat, 31 Oct 2026 15:00:00 GMT`; explicit instant preserved (`OUT-0380`, `OUT-0381`).
- Expiry: boundary day still present, expired page absent and pruned from sitemap (`OUT-0382`, `OUT-0383`, `OUT-0384`).
- Identity stability under rename with link change (`OUT-0412`, `OUT-0421`) and identity change under path move (`OUT-0413`).
- trans-v3 sitemap prune of removed locales (`OUT-0422`).

Diagnostic-only confirmations also include: base-aware sitemap/RSS under `/blog/`, XML escaping, locale feed ids distinct, deterministic fallback identity, and all 20 derived FUTURE-UNLISTED outcomes.

## 5. Negative controls

`controls/controls.tsv`: **10/10 DETECTED**. Base-less `<loc>`, base-aware negative, base-less URL leakage, unescaped `<script>` in a feed, escaped-control, GUID change, missing robots, build log in deploy output, missing `og:title`, and a wrong bare-date instant. A control PASSES only when the planted defect is caught, so the harness is demonstrably able to fail.

## 6. Missing / unsupported checks

- **Q-SP scanner**: verified (`8a0c9a07…`); the register nonetheless declares `security_acceptance_binding=NONE`, so no separate security subgate is claimed.
- **Q-SP fixture-spec digest label**: the issue-cited `68eee1ec…` is not the file's SHA256; recorded as `NOT_VERIFIED` for the label, with the file's real digest verified against the frozen `SHA256SUMS`.
- **Strict-build surfaces** for the five failed sites: no observation exists → `NOT_VERIFIED`, never PASS.
- **OUT-0390** legacy GUID serializer: approved `NOT_VERIFIED`; the legacy GUID fixture field is intentionally dropped by the adapter.
- **OUT-0049**: retained as `CONFLICT` exactly as frozen; not resolved.
- No evaluation of deployment/CDN behaviour; not in the frozen SP-05 surface set.

## 7. Reproduce

```sh
FIXTURE_DIR=<q-fixture evidence dir> \
QPKG_DIR=<q-pkg evidence dir> \
WORK=<disk-backed scratch dir> OUT=evidence/sp-05 \
bash evidence/sp-05/harness/run.sh all
```

Phases can be rerun separately (`frozen|sites|outcomes|controls|aggregate`). `WORK/tmp` is used for XML parsing because `/tmp` is tmpfs on this host. Exact commands and exit codes are in `commands.tsv`; every raw log is under `logs/`.

## 8. Evidence map

| File | Content |
| --- | --- |
| `task-contract.tsv` | task, scope, baseline, frozen digests, counts, delivery fields |
| `environment.json` | toolchain and worktree layout |
| `assertions.tsv` | harness assertions (91: 84 PASS, 6 FAIL, 1 NOT_VERIFIED) |
| `commands.tsv` | every command and exit code (append-only; the frozen phase was rerun last to add the Q-SP digests and the corrected baseline check, so its rows follow the site phases) |
| `frozen-rows/` | verbatim SP-05 register, coverage, expected, surface, manifest rows |
| `outcome-coverage.tsv` | 169 binding observations with detail |
| `outcome-coverage-diagnostic.tsv` | 169 diagnostic observations |
| `gate-verdicts.tsv`, `summary.json` | computed verdict and per-class counts |
| `fixture-consumption.tsv` | all 25 required fixture ids, mapped site, binding/diagnostic build exit |
| `controls/controls.tsv` | negative controls |
| `logs/`, `inventories/`, `mapping/`, `outcomes/` | raw build/dev logs, dist inventories, adapter reports, per-site outcomes |

## 9. Blockers and hand-off

- The gate cannot pass at SP-05 while the C1 strict build rejects fixture free tags that SP-04 permits, and while feed identity uses a different format from the frozen expectation. Both are candidate/contract issues for the Owner and the candidate author; this task does not change frozen inputs or the candidate.
- `SHA256SUMS` covers this evidence directory; `delivery.json` records the evidence commit and the remote readback after push.
