# #154 Generation 8 physical peer analysis

This directory contains a bounded, read-only analyzer for two strict consumer installs and the prepared P-17 katex baseline.

## Files

- `analyze.mjs` reads installed package locations, peer declarations, package-manager graphs, raw diagnostics, consumer configuration, and the prepared baseline.
- `baseline-katex.json` records the repository baseline for the pre-existing `katex` override and its nonparticipation in `astro`, `@astrojs/mdx`, and `@astrojs/markdown-satteri` peer resolution.
- `vendor/semver` is a read-only copy of semver 7.8.6 used for Node 24 range checks.

## Invocation

Run from the assigned worktree with Node 24:

```bash
node analyze.mjs \
  --matrix-run <matrix-run> \
  --npm-consumer <matrix-run>/consumers/npm \
  --pnpm-consumer <matrix-run>/consumers/pnpm \
  --pack <matrix-run>/pack/suntory-theme-6.17.0.tgz \
  --expected-pack-sha256 <expected-sha256> \
  --out <scratch>/s154-final-peer \
  --repo <assigned-worktree>
```

The analyzer does not install dependencies, run builds, contact the network, or modify consumer trees. It reads the existing matrix command ledger and raw artifacts, verifies their hashes, and writes sanitized output only under `--out`.

## Checks

- Resolves every peer from the installed package's actual location by walking `node_modules` upward.
- Checks semver validity and satisfaction with Node 24 and semver 7.8.6.
- Records optional peer absences separately from missing required peers.
- Traverses the full `suntory-theme` dependency closure and checks all peer declarations in that closure.
- Scans installed packages for any peer or dependency resolution that lands on npm root hoisting residue.
- Verifies the six npm root extraneous packages, their flags and versions, nested bundled copies, bundle declarations, and declared ranges.
- Classifies every manager graph diagnostic with evidence and reports unclassified items.
- Checks consumer configuration for overrides, resolutions, suppression, forced installs, resolution hooks, and katex overrides.
- Re-verifies the repository baseline digests and the pre-existing katex override enumeration.
- Binds the installed `suntory-theme` manifest to the packed tarball.

## Proof boundary

This analyzer verifies physical installed peer resolution and captured evidence for the supplied consumers. It does not execute installs, builds, or browser tests. A full install-time environment snapshot is not present in the matrix ledger, so the ledger's `env_overrides=null` and effective manager configuration are reported as the environment evidence boundary.
