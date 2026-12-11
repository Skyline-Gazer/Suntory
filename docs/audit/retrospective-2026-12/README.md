# Suntory REA retrospective audit — consolidated index (REA-WP-10)

Baseline **B** = `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd`. Cutoff **UTC** = `2026-12-08T14:56:40Z`.
Admission tip (REV-09 receipt) = `0e3bdd62b4285af19910cf9df24f8d92f40c68b3`.

## Reproduce consolidation

```bash
cd /home/ian/orca/workspaces/Suntory/rea-wp10-audit
python3 docs/audit/retrospective-2026-12/scripts/consolidate_all.py
python3 docs/audit/retrospective-2026-12/scripts/validate_wp10.py
```

## Accepted upstream QA receipts

| WP | Gate | Verdict | Receipt commit | Path |
|---|---|---|---|---|
| REA-WP-01 | REA-G01 | PASS_WITH_LIMITATIONS | `821baea5a207` | `docs/audit/retrospective-2026-12/wp-01/attempt-02/qa-receipt-v2.json` |
| REA-WP-02 | REA-G02 | PASS_WITH_LIMITATIONS | `51d088fcc3de` | `docs/audit/retrospective-2026-12/wp-02/qa-receipt.json` |
| REA-WP-03 | REA-G03 | PASS_WITH_LIMITATIONS | `6de9a1df2ee5` | `docs/audit/retrospective-2026-12/wp-03/attempt-02/qa-receipt.json` |
| REA-WP-04 | REA-G04 | PASS_WITH_LIMITATIONS | `08b55414c3e1` | `docs/audit/retrospective-2026-12/wp-04/qa-receipt-v6.json` |
| REA-WP-05 | REA-G05 | PASS_WITH_LIMITATIONS | `da78453a970b` | `docs/audit/retrospective-2026-12/wp-05/qa-receipt-v2.json` |
| REA-WP-06 | REA-G06 | PASS_WITH_LIMITATIONS | `9a95b560722f` | `docs/audit/retrospective-2026-12/wp-06/qa-receipt.json` |
| REA-WP-07 | REA-G07 | PASS_WITH_LIMITATIONS | `2f7f1944f898` | `docs/audit/retrospective-2026-12/wp-07/qa-receipt.json` |
| REA-WP-08 | REA-G08 | PASS_WITH_LIMITATIONS | `a3d4d0e58961` | `docs/audit/retrospective-2026-12/wp-08/qa-receipt-r2.json` |
| REA-WP-09 | REA-G09 | PASS_WITH_LIMITATIONS | `0e3bdd62b428` | `docs/audit/retrospective-2026-12/wp-09/qa-receipt.json` |

## Consolidated machine-readable artifacts

- `README.md`
- `report.md`
- `remediation-plan.md`
- `delta-register.jsonl`
- `post-cutoff-delta-register.jsonl`
- `compliance-seal.json`
- `consolidated/criteria-evidence-index.tsv`
- `consolidated/findings-index.tsv`
- `consolidated/gate-index.tsv`
- `consolidated/coverage-table.tsv`

Compliance seal: `compliance-seal.json` (digests of consolidated outputs).

WP-10 producer handoff lives under `wp-10/` (`manifest.json`, `evidence.jsonl`, `report.md`, `handoff-commit.json`).

