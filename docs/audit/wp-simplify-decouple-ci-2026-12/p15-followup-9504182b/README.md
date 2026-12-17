# Task 5.2 fresh consumer evidence and decision

The limited P-15 record on 16f804e4 remains as approved. Keep the original hosted result on 9504182b and both graph identities intact. This report grants no active execution credit. See [activation evidence](https://github.com/Skyline-Gazer/Suntory/tree/a0f53ab7813ed0757704e109d64ff40550fe60a8/docs/audit/wp-simplify-decouple-ci-2026-12/p15-activation-16f804e4).

## Results

Candidate 9504182b9da48af1dc2c553d15bc5cde9aef4677 tree 1a26702669da7ea427a3d9c11d9a1e0131318104. Node 24.22.3, npm 11.19.1, pnpm 12.23.0. Exact tarball SHA-256 c5f5402e8d8173e8a6e604083a717a8fbd3efb58763c85e4afa2db08939736b7. Each manager used one isolated strict install from the retained lock and four builds across both bases and both default locales. Each cell has eight passing checks. See the per-manager JSON extracts for outputs, graph, lock and raw receipt hashes. Preserve the aggregate npm failure. The pnpm graph matches. Neither locked command substitutes for §2.1. Prior evidence stays scoped to its actual inputs.

1. Initial tool discovery selected pnpm 10.34.9 outside the project. Qualification stopped before the matrix. Subsequent runs bound the verified 12.23.0 executable.
2. Fresh strict npm install changed magic-string 1.5.0 to 1.5.1. Lock drift stopped dependent builds.
3. With only local tarball markers materialized, strict npm ci and frozen pnpm install exited zero. npm failed exact graph comparison. Separate build receipts measure each actual installation. The earlier graph failure remains recorded.
4. A separate clean strict npm install of the tarball with the captured lock reproduced the locked npm graph byte for byte. No builds repeated. npm-comparison.json records the differences. The six theme-triggered extraneous roots in the hosted graph and their eight descendants are absent from the locked graph. This establishes no peer failure and confers no cross-graph qualification credit.

Private receipt SHA-256 values in order for locked installs, cells and final probe are a62ba7909e240386b19a06700ee7242ae6ee8916fa63bc1796acbd55a45620a7, c6508deba90acf2b608a97b05721dda85b44c75b30a350eccfecb6facf335830 and 979327de6be376a3c797928579b21ccb153b01d6dc8bc3768441a05eec04e912. Private receipts preserved on ext4. Cleanup deferred. No storage savings claimed.

## Decision boundary

The Gate Owner recommends accepting a separate prospective npm matrix binding for this candidate. The decision would scope the four npm build observations only to b2612f8bb5b16ddf1514a9d5d68a2d017c6e23af701cecc8219e88a7ca5f3856 under lock 6cd69b2c573a9b01c4dad7b3ac8880d20c60db7acb9f93d906f949689ac66a40. It cannot relabel the hosted run, change the activation tuple, waive §2.1, or supply a missing P-15 execution. Retain the original hosted graph 9b815fc05e823936b4616d2080695db9ee63597b45c4f228de0aa42c5eff7e64. Require fresh execution matched to its own inputs for any future applicable revision. If exact hosted-graph matrix coverage remains required, the npm scope stays blocked. No further unchanged retries.

The protected OpenSpec ledger passed strict validation at 12/26. Task 5.2 stays open. Product Gate FAIL CLOSED. No integration decision requested. See cutover.md for the separate future decision requirements.
