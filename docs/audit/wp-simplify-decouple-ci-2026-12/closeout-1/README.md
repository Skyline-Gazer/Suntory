# #154 closeout-1 — historical I4E recovery and DEP-COMPAT status

This archive records the independent Gate closeout checkpoint for `WP-SIMPLIFY-DECOUPLE-CI` / `GATE-SIMPLIFY-DECOUPLE-CI` at candidate `300b08f147da1848eef3e969a14713360a092f17` (tree `cbc117c6250d320cbdde3a002b1afd57be467c36`).

## Result

- **Historical I4E primary identity recovery: PASS.** The exact original `i4e-baseline-352e4388e.txt` (`SHA-256 23811e478e51380d4721eafb971a710d737b39e224e6271662d93f0a3730dcd7`) and `i4e-baseline-probe.mjs` (`SHA-256 46f7f5b1226e5e103d75d1f2e4b53e38df2ad22bc58e59f1bb503e5f67e2c700`) were recovered and independently authenticated. The probe is published byte-for-byte. The baseline capture contains absolute user-home paths and is published only as a clearly labeled redacted derivative.
- **Historical contractor/Gate chain: PASS.** The exact contractor receipt, contract v1.1, round-2 RED/GREEN, round-2 Gate receipt/verdict, final clean-RED capture, and round-3 receipt were recovered as exact Git objects. Unsafe absolute paths are redacted in the published derivatives. Commit `f083146e1bd86bf6eed0d8b3a7ebd5d6d6bc9c84` was verified as an exact unreachable prior Gate commit; no historical verdict is inherited.
- **Task 5.3: independently verified PASS.** The historical identity limitation is closed without replacement qualification. The `task-tracking-state.json` checkpoint records Task 5.3 checked; it is working-tree tracking only and does not change the approval-bound revision-2 bytes.
- **DEP-COMPAT: FAIL CLOSED.** The six npm root `extraneous` records are attributed as optional-hoisting residue, and both strict installs and graph inspections pass. Active DEP-COMPAT v3 §2.3/P-06 provides no waiver or conditional-acceptance route. Either Owner attribution under §2.5 or approval and separate activation of the narrow v3.2 proposal is required.
- **Runtime condition: FAIL.** The fresh pnpm packed-consumer MDX build exits 1 because `@takumi-rs/core` cannot load the native Linux binding and its WASM fallback is missing. This is a genuine runtime failure and independently blocks Task 5.2 and the Owner's absence-of-failures condition.
- **Gate disposition: FAIL CLOSED for activation and final acceptance.** No activation, cutover, integration, ruleset mutation, release, deployment, main promotion, or lifecycle advancement is authorized by this evidence. Stage-2 remains locked.

## Missing or inaccessible historical records

- The original `$HOME/orca/workspaces/Suntory/starfish/.scratch/gate-i4e-clean-red.txt` remains inaccessible because the ORCA workspace is absent.
- The original round-3 Gate receipt expected at `987ccf8008a6d16360838e188d8b94e23772151d51ef4e8eeb5107beaaf9853d`, round-3 verdict expected at `8a723ac9ddf39d5495e5410dfde90aaa224d2a422e51c971e700cd3c1ce898e9`, round-3 review expected at `c0454c7c8577e40e633251247c6980f70f9f142c18fbca7a1756b3308981c5d0`, and round-3 cownose artifacts remain missing or inaccessible.
- These gaps are preserved as gaps. No historical Gate verdict was reconstructed or inherited.

## Publication and sanitization

- `provenance.json` maps exact source identities to published paths and SHA-256 digests, distinguishes exact originals from redacted derivatives, and records missing or inaccessible evidence.
- Exact originals containing no private absolute paths are in `originals/`. Unsafe originals remain only in restricted source stores; their published copies are in `redacted-derivatives/` and include explicit derivative markers.
- `inventories/` lists the exact associated evidence object identities for commits `f083146e` and `df107ea` without publishing private raw file contents.
- The independent Gate assessment is `gate-owner-assessment.md`; the separate independent review is `independent-review-averroes.md`.
- `SHA256SUMS` covers every published file in this directory except itself.
