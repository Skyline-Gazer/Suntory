**Independent QA result for `9504182b`**

The captured matrix is internally consistent for its own graphs and outputs. It is insufficient to mark Task 5.2 complete because the npm graph differs from the hosted P15 graph and the locked-install commands differ from active DEP-COMPAT v3 §2.1.

- **Identity:** candidate `9504182b9da48af1dc2c553d15bc5cde9aef4677`, tree `1a26702669da7ea427a3d9c11d9a0131318104`. Worktree is clean. Final binding is `02ea5944…`, verifier log `bcd14159…`.
- **Evidence manifests:** both continuity manifests verify. `attempt3-locked-result.json` is `a62ba790…`; `attempt3-cells-result.json` is `c6508deb…`. Summaries are locked `501aaeab…`, npm `6f5c72be…`, and pnpm `7a860471…`.
- **Strict installs:** npm and pnpm exited `0` from the locked run. Both used the official registry, strict peer enforcement, and run-local caches/stores. Neither install used a shared cache. Executed commands were `npm ci --strict-peer-deps` and `pnpm install --frozen-lockfile --strict-peer-dependencies`.
- **Artifact:** all tarball copies hash to `c5f5402e8d8173e8a6e604083a717a8fbd3efb58763c85e4afa2db08939736b7`, 608,010 bytes. In both installs, `package.json` and all 11 packed `dist` files match the tarball byte-for-byte. Symlink checks found 34 npm links and 1,854 pnpm links, with zero absolute, broken, or escaped links.
- **Graphs and locks:**
  - npm lock matches the captured normalized lock `6cd69b2c…`. Current npm graph is `b2612f8b…`, 1,629 nodes, with zero invalid, missing, overridden, extraneous, or peer-missing records.
  - Hosted P15 npm graph is `9b815fc0…`, 1,643 nodes. It differs by the six captured extraneous top-level subtrees. The graph gate correctly remains failed for the captured graph.
  - pnpm graph `ed049560…`, 1,551 nodes, matches the hosted P15 graph exactly. Its lock `ed3a0b01…` also matches exactly. Both graph commands exited `0`.
- **Cell checks:** eight cells produced 64/64 passing cell checks, comprising 8/8 builds, capacity checks, default-locale configurations, inventories, MDX checks, PNG checks, route checks, and locale-isolation checks. No continuation cell ran an install.
- **MDX:** all eight rendered pages contain `Probe 2026` from frontmatter code, the imported `ProbePanel` element with `data-dep-compat-mdx-component="from-component"`, and `fenced-code-block` in rendered code.
- **OG PNG:** 24/24 files passed independent signature, chunk CRC, IHDR, palette, zlib decompression, scanline-length, and filter validation at `1200×630`. The same three digests occur in every cell: `en-bundle.png` `70ae6d46…`, `hello.png` `0e17b12c…`, `zh-bundle.png` `634a9070…`.
- **Locale/base output:** all 16 route pages have the correct canonical URL, configured default locale, no duplicate base segment, no forbidden route, and zero bad contractual resource paths. All 32 attachment resolutions match the expected bytes and locations.

**Gaps**

1. The four npm cells bind to `b2612f8b…`, while hosted P15 binds to `9b815fc0…`. No cell result or pnpm evidence transfers across that boundary.
2. The matrix proves strict locked installs, not the exact DEP-COMPAT v3 §2.1 fresh-directory commands `npm install <tarball>` and `pnpm add <tarball>`.
3. All eight cells reuse the two retained installations. This establishes build behavior from those installs, not eight independent fresh-install executions.

Task 5.2 therefore remains open beyond this matrix. Prior matrix evidence receives no cross-graph credit.

**Signed-by-role correction — Independent QA (`Averroes`)**

My previous text omitted characters from the tree identity. Re-reading Git and all five matrix receipt files gives these exact 40-character identities:

- Candidate commit: `9504182b9da48af1dc2c553d15bc5cde9aef4677`
- Candidate tree: `1a26702669da7ea427a3d9c11d9a1e0131318104`
- Parent commit: `03ed25f0d1d728abcc95a7a42796adc02ae2e185`

Command output confirmed each is 40 characters. The locked, npm-cell, and pnpm-cell summaries, both continuity result files, and `final-binding.json` repeat the corrected commit and tree values.

No requalification was performed. The evidence errors, graph boundaries, limitations, and scope of my review are unchanged. Task 5.2 remains open on the previously stated grounds. No product or Git changes, activation, integration, cutover, or cleanup occurred.
