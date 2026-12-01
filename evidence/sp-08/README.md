# SP-08 — C1/C2 Upgrade & Rollback Evidence (THEB-13)

Status: **CANDIDATE_EVIDENCE_READY_FOR_REVIEW**. This is execution evidence, not
gate acceptance. SP-08-ACCEPTED and G-P11-42-ACCEPTED are produced by independent
review.

## Scope

Exercise the frozen Q-PKG C1 (`suntory-theme-0.0.0-poc.5.tgz`) and C2
(`suntory-theme-0.0.0-poc.6.tgz`) as packed dependencies against the frozen
Q-FIXTURE `SITE-UPGRADE` tree, running **C1 -> C2 -> C1** for both npm and pnpm,
and record the four binding outcomes plus the G-P11-42 assertions.

No SPEC, Gate B, release, publish, PR merge, or frozen-input modification is in
scope. C2 is consumed only by SP-08. `poc.1`-`poc.4` are not used.

## Frozen inputs (verified before execution)

| Input | Identity | Result |
|---|---|---|
| Q-FIXTURE | `research/shared-poc-q-fixture@0e108359` tree `3caa8c1e…`, SHA256SUMS `cc7b6dcf…` | `sha256sum -c` OK (671), tree digest matches |
| Q-PKG | `research/shared-poc-candidates@921d3ec1`, SHA256SUMS | `sha256sum -c` OK (271) |
| C1 | poc.5, `6d45afad…c4d2`, 17827 bytes | digest + byte count match |
| C2 | poc.6, `8ad22bc6…0ad38`, 17970 bytes | digest + byte count match |
| Q-SP scanner | `8a0c9a07…2984` | recorded only; SP-08 has no scanner obligation |

C1/C2 packed file sets are identical; the packed overlay changed set is exactly
`package.json`, `src/config.d.ts`, `src/config.js`, `src/respond.js`. C2 renames
`feeds.limit` to `feeds.maxItems` and keeps the old key as a `[CONFIG_DEPRECATED_KEY]`
warning.

## Result — binding outcomes

| Outcome | Fixture | Expected | npm | pnpm |
|---|---|---|---|---|
| OUT-0486 | FX-UPGRADE-USER-DATA (build) | STABLE | PASS | PASS |
| OUT-0487 | FX-UPGRADE-USER-DATA (deploy_cache) | PRESENT | PASS | PASS |
| OUT-0488 | FX-UPGRADE-REMOVED-KEY (build) | ERROR | **FAIL** | **FAIL** |
| OUT-0489 | FX-UPGRADE-ROLLBACK (build) | PRESENT | PASS | PASS |

- **OUT-0486 PASS** — the 5-file user inventory (`content/`, `suntory.config.yaml`,
  `public/`, `src/`) is byte-identical across C1 -> C2 -> C1.
- **OUT-0487 PASS** — the only changed paths across the upgrade are
  `package.json` and the lockfile (`package-lock.json` / `pnpm-lock.yaml`).
- **OUT-0489 PASS** — rollback rebuilds with C1 and leaves every user file
  unchanged; the rollback changed set relative to pre-upgrade is empty.
- **OUT-0488 FAIL** — the removed key **fails the build closed** (exit 1,
  `[CONFIG_UNKNOWN_KEY]`), but the diagnostic **does not name the removed key**.
  Both C1 and C2 emit only:

  ```
  [CONFIG_UNKNOWN_KEY] file=suntory.config.yaml path=(root) expected=no unknown keys received=unrecognized_keys fix=remove unknown keys; values are redacted
  ```

  The frozen outcome detail requires "a migration message naming it"; the
  candidate has no removed-feature namespace and no removed-key migration
  diagnostic. `feeds.limit` in C2 shows the candidate *can* name a renamed key
  (`[CONFIG_DEPRECATED_KEY] path=feeds.limit …`), but the fixture's removed keys
  (`removed.music.enable`, `removed.gallery.enable`) are only reported as an
  unnamed root-level unknown key. This is a real candidate defect, recorded as
  found; it is not worked around and not converted to a pass.

## Gate G-P11-42

| Requirement | Verdict | Evidence |
|---|---|---|
| 0.1.x -> 0.1.y -> rollback (two immutable versions, both managers) | PASS | `upgrade-*-build-*`, versions poc.5/poc.6/poc.5 |
| user content/config hashes unchanged | PASS | OUT-0486 |
| removed features do not alter user content | PASS | removed-key probes on a config copy; user inventory unchanged |
| migration diagnostics for a removed key | **FAIL** | OUT-0488; diagnostic does not name the key |
| force path backs up | NOT_VERIFIED | candidate CLI exposes only `validate`/`check`; no force/init/upgrade path (ICR-OD-14 conformance is PARTIAL) |

**G-P11-42: FAIL** (binding outcome OUT-0488 fails; force-backup NOT_VERIFIED).
**SP-08 gate: FAIL** for this execution. Upgrade/rollback and user-data protection
pass; the removed-key migration-diagnostic requirement does not.

## Experiment design

Per manager (`npm`, `pnpm`), in an isolated consumer built from `SITE-UPGRADE`:

1. scaffold consumer, install C1, map the fixture dialect to the candidate SPEC
   (frontmatter `id`->`declaredId`, bare timestamps quoted), build.
2. snapshot the user inventory, full project inventory and manifest/lockfile.
3. removed-key probe at C1 on a config copy (validate + build, then restore).
4. switch dependency to C2, install, build, snapshot, compute changed paths.
5. removed-key probe at C2, plus the `feeds.limit` deprecated-key probe.
6. switch dependency back to C1, install, build, snapshot, compute changed paths.
7. restore via `npm ci` / `pnpm install --frozen-lockfile`.

The base upgrade site must build, so the fixture `removed:` block is not mapped
into it; the removed-key experiment feeds `fixture.json#removed_keys` verbatim
into a separate config copy (the candidate SPEC has no removed-feature
namespace). Fixture `package.json`/`pnpm-lock.yaml` are dropped because they pin
forbidden `poc.1`.

## Negative controls

NC1 tampered C2 byte rejected by the frozen digest; NC2 user-inventory
comparison is sensitive to a one-byte change; NC3 the removed-key naming
detector recognises a diagnostic that names the key; NC4 the changed-path
detector reports an injected user-file change; NC5 the overlay changed-set
predicate rejects an injected fifth path. See `controls.tsv`.

## Evidence index

- `task-contract.tsv` — task identity, graph refs, frozen rows, scope.
- `frozen-rows/` — exact frozen TSV rows copied from the source refs.
- `assertions.tsv`, `commands.tsv` — every check and exact command/exit code.
- `outcome-coverage.tsv`, `outcomes/{npm,pnpm}.tsv` — binding outcomes.
- `upgrade/` — per-manager before/upgrade/rollback inventories, changed-path
  lists, manifests, and removed-key diagnostics.
- `tarball/` — C1/C2 listing, hashes and overlay changed set.
- `mapping/` — fixture-dialect mapping reports.
- `logs/` — raw command logs.
- `controls.tsv`, `environment.json`, `summary.json`, `gate-verdicts.tsv`.
- `SHA256SUMS` — digest of every evidence file.

## Reproduce

```sh
FIXTURE_DIR=<q-fixture evidence dir> QPKG_DIR=<q-pkg evidence dir> \
QSP_DIR=<q-sp evidence dir> P4B_DIR=<p4b evidence dir> P4E_DIR=<p4e evidence dir> \
WORK=<scratch dir> bash evidence/sp-08/harness/run.sh all
```

`run.sh` never mutates the frozen fixture, C1 or C2; all consumers live under
`WORK`.
