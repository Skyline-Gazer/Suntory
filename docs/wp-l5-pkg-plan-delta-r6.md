# WP-L5-PKG — PLAN Delta r6 (bounded packaging correction)

Source: Owner Decision — WP-L5-PKG r6, room `WP-l5`, message `3d042719-dfe3-4f06-9546-02a8f882d1ee`,
2026-12-12. This delta extends the authorized implementation scope through a versioned PLAN delta. It
does not change the SPEC, the frozen acceptance predicates, or retained product behavior. One WP, one
Gate, one accountable Contractor, one independent Gate Owner.

## 1. Authoritative identities (verified by GC from disk and GitHub, 2026-12-12)

| Item | Value |
|---|---|
| Repository | `Skyline-Gazer/Suntory` |
| WP / Gate | `WP-L5-PKG` / `GATE-L5-PKG` |
| PR / branch | #127 / `l5-pkg` |
| Frozen contract | `dispatch/wp-l5-pkg-cbe-contract.md`, sha256 `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418` (recomputed; unchanged) |
| Approved baseline | `9c37b6258ca350638e06474e722e28f36b4157af`, tree `f48fefab99fc55d182f12afed500eda28428445d` (recomputed; baseline is an ancestor of the candidate) |
| Applicable delta r2 | `docs/wp-l5-pkg-contract-delta-r2.md`, sha256 `883ba11c691a29670e9f7b57e8622695645a12ad96f2b99000fbe5060f0099c3` (recomputed; unchanged) |
| Failed r5 candidate | `f7517d19c601a7c9df1d746c0dcac6816b631f95`, tree `efd9836b451efd2b824acb5ce31c8bd8065da393` |
| Failed r5 tarball | `suntory-theme-6.17.0.tgz`, sha256 `5facbcaba342a79066be6c97b090eb0d0b3f34a8ea0246d6244488c897cfd7b8` |
| r5 Gate receipt (superseded verdict) | `wp-l5-pkg-gate-receipt-2026-12-12-r5.json`, sha256 `e679939b…` |
| r5 Gate errata (accepted) | `wp-l5-pkg-gate-errata-2026-12-12-r5.json`, sha256 `0002a663…` |
| Authoritative FAIL re-adjudication | `wp-l5-pkg-gate-readjudication-p06-2026-12-12-r5.json`, sha256 `153849994c9a37bbc96eff109c34af0189366f19b7904b6c88315a8963170aba` (recomputed) |
| Workspace binding | `~/workspace/suntory-continuity/workspace-binding/workspace-binding.v1.json`; `CHECK_OK:workspace_identity` confirmed |
| Executor state | worktree `~/workspace/suntory-worktrees/l5-pkg`, HEAD `f7517d19c`, clean, no live worker on this work |

Round 5 remains **FAIL**. Nothing in this delta erases, overwrites or converts r5 evidence.

## 2. Established root cause (GC preflight; the Contractor must reproduce it independently)

The failure is a **consumer dependency-version drift interacting with a registry that omits an optional
native package**, not a native-loader, bundling, Astro/Vite SSR or package-generation defect.

Evidence chain, all reproduced by GC:

1. The packed manifest declares `takumi-js: ^2.22.1` (read from the r5 tarball's `package/package.json`).
   The repository lockfile resolves `takumi-js@2.22.1` and `@takumi-rs/core@2.22.1` with every platform
   optional package, including `@takumi-rs/core-linux-x64-gnu@2.22.1`.
2. A fresh consumer therefore resolves **`takumi-js@2.23.2`** (a version the repository never verified).
   `@takumi-rs/core@2.23.2` declares the platform bindings as `optionalDependencies`.
3. On `registry.npmmirror.com`, `@takumi-rs/core-linux-x64-gnu@2.23.2` returns **HTTP 404**
   (`2.22.1` returns 200). pnpm drops an optional dependency it cannot fetch without failing the install,
   so the consumer lockfile contains every platform variant except the two linux-x64 ones.
4. `pnpm run build` then fails while prerendering `/og/hello.png` with
   `Cannot find @takumi-rs/core-linux-x64-gnu`.
5. With the **npm official registry**, the same r5 tarball installs and builds successfully: exit 0,
   `dist/og/hello.png` is a 1200×630 8-bit RGB PNG. GC verified this in
   `~/workspace/l5-pkg-gc-verify/r6-pre/official/` (fresh dir, fresh lockfile, pnpm 10.34.9).
6. `rules/safety.md` §构建期网络 states the contracted environment: 依赖安装走 npm 官方源（镜像源会破坏可选依赖）.
   The r5 reproduction and the r5 gate fixture both ran against the mirror, i.e. outside the contracted
   consumer environment.
7. A probe with `takumi-js` pinned to the exact lockfile version `2.22.1` resolves
   `@takumi-rs/core-linux-x64-gnu@2.22.1` on the mirror (200) and on the official registry.

Consequence: the packed theme currently lets a consumer install a takumi version the repository never
verified, and where a registry lacks that version's native optional package the failure appears late and
opaquely. The correction must make the shipped package deterministic without changing the contracted
environment.

## 3. Required correction (smallest package-side change supported by the evidence)

1. Pin `takumi-js` to the exact lockfile version **`2.22.1`** in `package.json` and therefore in the
   generated packed manifest (`scripts/build-theme-package.mjs` output). This is a **declaration
   tightening, not a version change**: the resolved graph stays at `2.22.1`, which the repository already
   builds and tests against. No upgrade, downgrade or replacement of any dependency version is authorized.
2. Prove the lockfile change is specifier-only: the set of resolved package names, versions and
   integrity values is identical before and after (scripted comparison; stop and report on any difference).
3. Do **not** add `@takumi-rs/core-*` platform packages to `dependencies`, `optionalDependencies`,
   `peerDependencies` or `bundledDependencies`; do not add overrides, package extensions, hooks or
   consumer-side remediation.
4. If, and only if, the evidence shows the exact pin alone does not restore the contracted build, report
   the finding and the proposed minimal alternative before implementing anything further.

## 4. Prohibited workarounds (verbatim, Owner Decision §5)

Do not obtain P-06 PASS by:

- Manually installing additional consumer dependencies.
- Modifying the starter to supply dependencies that the theme must provide.
- Consumer-side overrides, package extensions, or uncontracted hoisting.
- Reusing repository node_modules, workspace links, or contaminated consumer lockfiles.
- Vendoring node_modules into the tarball.
- Introducing preinstall, install, postinstall, or prepare hooks.
- Disabling OG generation, removing routes, suppressing errors, or substituting placeholder output.
- Weakening assertions or substituting another package manager.
- Restricting supported environments without Owner approval.

The ordinary contracted consumer procedure must succeed.

## 5. Retained constraints

- Frozen contract bytes `9cdb3fae…` and delta r2 `883ba11c…` unchanged; no edit to either.
- P-03 installation-script restrictions; P-04 dependency classification and adapter isolation; approved
  exports and `files` inventory; package-level `private: true`; existing OG rendering behavior.
- D1–D7 corrections and retained publication semantics; all existing security boundaries.
- No new packaging framework, no unrelated refactoring, no version bump, no publication, no deployment.

## 6. TDD and evidence requirements

- Genuine defect-specific RED **before** implementation, against the failed r5 tarball
  (`5facbcab…`) in a clean isolated consumer on the registry that exhibits the defect (npmmirror),
  recording: consumer manifest, fresh lockfile, `pnpm install` and `pnpm run build` exit codes and output,
  the missing native package, Node/pnpm/OS/arch/libc, registry configuration.
- GREEN after implementation: fresh isolated consumer, official registry (`https://registry.npmjs.org/`),
  ordinary `pnpm add <tarball>` / `pnpm install` + `pnpm run build`, **no additional consumer package**,
  exit 0, and `dist/og/hello.png` present, decodable, 1200×630, not blank or a placeholder.
- Mirror robustness control: the same corrected tarball also builds in a fresh consumer on npmmirror.
  This is a regression control for the observed failure, not a new acceptance predicate.
- A durable regression test at the appropriate existing layer, reusing the consumer harness where one
  exists: the packed manifest must pin `takumi-js` exactly and that version must equal the lockfile's
  resolved version; include a positive and a negative control.
- npm consumer and repository-native regressions as required by the existing policy.

## 7. Write scope (exact)

Authorized writes, and nothing else:

- `package.json` — the `takumi-js` specifier only.
- `pnpm-lock.yaml` — the importer specifier for that dependency, proven specifier-only.
- `scripts/build-theme-package.mjs` — only if the packed-manifest generation does not already carry the
  specifier through unchanged.
- One existing or new test file at the package-boundary/consumer layer for the durable regression.
- `docs/wp-l5-pkg-plan-delta-r6.md` — this delta, committed byte-identically.
- The r6 receipt `wp-l5-pkg-remediation-2026-12-12-r6.json` (contract evidence, in the continuity tree).

Any other file requires a reported justification before the write.

## 8. Executor and runtime

- One accountable Contractor, Codex + `gpt-6.3-astra`, High reasoning effort, fresh session, worktree
  `l5-pkg` at `f7517d19c`. Runtime per Contract Delta r2 §6, which is the latest applicable authorization
  for r6 (the r5 cursor authorization `441e0b7b…` covered r5 only). Record the actual execution identity;
  no silent substitution.
- One independent Gate Owner afterwards, fresh session, same runtime basis, isolated worktree, full
  amended P-01–P-14 at the exact candidate, tree and tarball, with current required CI. GC verifies the
  material root-cause claims and evidence integrity but issues no gate verdict.

## 9. Acceptance evidence

- Candidate commit and tree, tarball SHA-256, packed-manifest dependency table.
- RED transcript and GREEN transcript with the consumer manifests and lockfiles they ran against.
- Specifier-only lockfile proof.
- OG artifact evidence: file, dimensions, decode result.
- Regression test output with positive and negative controls; npm consumer and repo-native results.
- Required CI at the candidate head.

## 10. Boundaries

PR #127: HOLD. Merge authorization: NOT_GRANTED. Stage-2: LOCKED. No dependency-version change, version
bump, npm publication, deployment, protected-ref mutation, other-repository modification or unrelated
scope expansion. No additional WP, Gate, governance role or approval layer.
