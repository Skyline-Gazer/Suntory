# REA-WP-08 (REA-G08) Audit-07 general runtime report

## Method

Principal harness `cursor` / `composer-2.5`. Admission base `git merge-base` ancestor of delivered tip from `2f7f1944f898f031d392583408660e2b321f8796`. Product tree read-only at `B=5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd`; shards E1/E2/E3 with isolated scratch builds under `docs/audit/retrospective-2026-12/wp-08/.scratch/`.

## Derived performance budget

Effective option **B** with **ICR-OD-10=D** per `issue#15 comment 7468573713`, proposal pin `fa4716372dbdd7a44fa3428177d77025f21fb69f`.

## Coverage

Frozen denominator **115** criteria; disposition rows **115**. Verdicts: {'REA_VERIFIED_PASS': 102, 'AUDIT_OMISSION': 3, 'NOT_APPLICABLE': 1, 'FAIL': 5, 'UNVERIFIED': 2, 'NOT_COMPARABLE': 2}.

## Build determinism (G08:perf:006)

Repeated `pnpm build` at baseline B does **not** yield a byte-stable `dist/` manifest: `G08:perf:006` is **FAIL** because `dist_manifest_sha256` differs across the three committed root-build samples in `shards/E3/raw/build-metrics-root.json`. That product nondeterminism is why build receipts and raw metrics are committed once (`reproducible: false` on the observation row) while audit **verdicts** must still reproduce from those inputs via `finish.py --step regen` and the `verdicts_reproduce` validator check.

## Limitations

- F-66 motion equivalence deferred to REA-WP-09 (see `criteria/exclusions.jsonl`).
- Several E2 security/runtime and Playwrightaxe criteria remain UNVERIFIED in this producer pass; no UNVERIFIED row is treated as PASS.
- Firefly A/B browser recordings for Audit-07 were not re-run where G02 static anchors suffice; compare SHA `5de25c40` at read-only `rea-wp-02-test-firefly` when WP-09 consumes motion scenarios.

## Reproduce

```sh
git checkout $(git rev-parse HEAD)
python3 docs/audit/retrospective-2026-12/wp-08/scripts/finish.py
```
