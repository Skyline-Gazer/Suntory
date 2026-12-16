# P17 static diff against baseline `b6eec48002f4f186b0afa840c81d1a737a90c020`

**Boundary.** This is a static P17 evidence inventory and diff. It does not establish dependency-graph non-participation, override independence, or acceptance.

## 1. Identities

| Item | Value |
|---|---|
| Baseline commit | `b6eec48002f4f186b0afa840c81d1a737a90c020` |
| Baseline tree | `12a1dcdfd74375906357e23fb3cd3f72faf45722` |
| Candidate commit | `a8bbb30e3f58a4df48a367c47e36264880d94108` |
| Candidate tree | `39bda937ab9784502880768ee7171aab466a7278` |

## 2. P17-relevant file inventory

The scanned set covers package manifests, workspace configuration, lockfiles, package-manager configuration, pnpmfiles, and workflows.

| Path | Baseline SHA-256 | Candidate SHA-256 | Change |
|---|---|---|---|
| `.github/workflows/asset-provenance.yml` | `583dfbac8f953c0ec57c9f94f69f507472563707625cea4a276c12e40b333ea1` | `7ab942be791ac5d2d0734da4f23e5b98de8b3546a8ebe5f36eeaf69d690c3662` | changed |
| `.github/workflows/biome.yml` | `e992b83cd001993f358babc8e71379a99facab06fbd3bb8c6593ba1cf7379d3c` | `39adf3b81f805992482a0295a25a4d48c3ff32e10293391547585a0e19d0dc6b` | changed |
| `.github/workflows/build.yml` | `9460e70b1569f4ca429dc2dbf3b6651fdcaa80dd658bc68166cd4976a30f9378` | `00849d6d2a72a0938121ba8f4114e24b4add9adad016acb5b4aa334a8ab45062` | changed |
| `.github/workflows/deploy.yml` | `123b59d0443af633b9059789aa0479a77a2d28d409251cfbd77e40246b7695da` | `123b59d0443af633b9059789aa0479a77a2d28d409251cfbd77e40246b7695da` | unchanged |
| `.npmrc` | `4ec1123b83f083f1b10326239b4a7092667170e973f561cbf9e2d2421f0e0dc0` | `4ec1123b83f083f1b10326239b4a7092667170e973f561cbf9e2d2421f0e0dc0` | unchanged |
| `package.json` | `20e069078edd3d28b6b3f2926a8361c1736176f0b463c7bc25dcf4dd779b856c` | `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615` | changed |
| `pnpm-lock.yaml` | `9e4cc5c6ad92a09f8e2a97099fa47724e38ec0dd79fc7e44e0d2a8c64f3d7d06` | `2378a83d26d8245a167d0c1f8dc4c2ba72ab2e926d7b2fd68c40474a36d25176` | changed |
| `pnpm-workspace.yaml` | `2d7477ea58ecaf265cd3ff36d7d3787de06ee57b52d50579e75a6b1afbc89622` | `2d7477ea58ecaf265cd3ff36d7d3787de06ee57b52d50579e75a6b1afbc89622` | unchanged |
| `starter/package.json` | `7075dc9ee67d47a7e6b7f14e88b0c1d4ed17dbb46a02f05a7567c8034e6b65d4` | `7075dc9ee67d47a7e6b7f14e88b0c1d4ed17dbb46a02f05a7567c8034e6b65d4` | unchanged |

## 3. Exact override and suppression facts

### Workspace override

`pnpm-workspace.yaml` is byte-identical at baseline and candidate.

```yaml
overrides:
  katex: "^0.19.1"
```

The override is at line 9. This is a pre-existing baseline fact.

### Lockfile override block

Both baseline and candidate `pnpm-lock.yaml` contain the same override block.

```yaml
overrides:
  katex: ^0.19.1
```

The block is at lines 184 and 185. `pnpm-lock.yaml` changed elsewhere, but a zero-context diff against the baseline contains no hunk with `overrides` or `katex`. The override block was not introduced, modified, relocated, or repurposed in the static diff.

### Package and manager configuration

- `package.json` changed, but neither baseline nor candidate contains `overrides`, `resolutions`, `pnpm`, or `peerDependencyRules` keys.
- `.npmrc` is unchanged and contains only `manage-package-manager-versions = true`. It contains no peer-suppression setting.
- `starter/package.json` is unchanged and contains no P17-relevant override or suppression entry.
- `.github/workflows/asset-provenance.yml`, `biome.yml`, and `build.yml` changed, while `deploy.yml` is unchanged. A line scan of baseline and candidate workflows found no `overrides`, `resolutions`, `peerDependencyRules`, `legacy-peer-deps`, `strict-peer-deps=false`, `strict-peer-dependencies=false`, `--force`, `--legacy-peer-deps`, `ignoreMissing`, or `ignorePatchHash`.

## 4. Candidate static enumeration

| Metric | Value |
|---|---:|
| Files scanned | 9 |
| Config keys found | 2 |
| Override entries found | 2 |
| Suppression or force flags found | 0 |
| Named peer override entries | 0 |
| Enumeration complete | true |
| Independent graph classification still required | true |

The two override entries are `pnpm-workspace.yaml:9` and `pnpm-lock.yaml:185`, both for `katex`. Static enumeration does not prove that `katex` is outside the `astro`, `@astrojs/mdx`, or `@astrojs/markdown-satteri` peer-resolution graph.

## 5. Five P17 activation duties

These duties are recorded in `docs/contract-activation-dep-compat-2026-12-14.md` and retained by prospective v3.1. This controls bundle does not resolve them.

| Duty | Static evidence in this bundle | Remaining gap |
|---|---|---|
| 1. Complete enumeration of pre-existing overrides across applicable manifests, workspace configuration, lockfiles, and manager configuration | 9 files scanned, 2 override entries at `pnpm-workspace.yaml:9` and `pnpm-lock.yaml:185`, no suppression or force flags | Enumeration is static and candidate-bound to the scanned set. Independent review must verify the applicable file inventory. |
| 2. Per-entry classification supported by dependency-resolution evidence | Both entries are `katex` and remain `requires_graph_classification` | Actual strict npm and pnpm dependency graphs and machine-checkable classification evidence are required. |
| 3. Evidence that retained overrides do not participate in `astro`, `@astrojs/mdx`, or `@astrojs/markdown-satteri` peer resolution | Static diff shows the override is not named for any of the three peers | Graph-path evidence is required. Static name inspection does not establish non-participation. |
| 4. Evidence that this WP did not introduce, modify, replace, relocate, or repurpose an override | `pnpm-workspace.yaml` is unchanged. The lockfile override block is unchanged. No package resolver keys or suppression flags were introduced in the scanned diff. | Independent review must verify the complete change set and lockfile regeneration context. |
| 5. Evidence that compatibility does not depend on a pre-existing override | No dependency-independence evidence exists in this controls bundle | Actual strict graphs and comparison or removal analysis are required. |

## 6. Commands used for static diff inspection

```text
git diff --name-status b6eec48002f4f186b0afa840c81d1a737a90c020 a8bbb30e3f58a4df48a367c47e36264880d94108 -- package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc .github/workflows
git diff --unified=0 b6eec48002f4f186b0afa840c81d1a737a90c020 a8bbb30e3f58a4df48a367c47e36264880d94108 -- pnpm-lock.yaml
```

No tests were run for this diff.
