# #154 DEP-COMPAT Godel Lane Closure Report

Generated 2026-12-16. Evidence root `/tmp/s154-dep-p06-godel`. This report closes the Godel lane from evidence already collected. No new install matrix, build, retry, product edit, remote edit, or historical replay was performed.

## Candidate binding and integrity

| Item | Value |
|---|---|
| Work package | `#154 WP-SIMPLIFY-DECOUPLE-CI`, task 5.3, `DEP-COMPAT` |
| Candidate commit | `300b08f147da1848eef3e969a14713360a092f17` |
| Candidate tree | `cbc117c6250d320cbdde3a002b1afd57be467c36` |
| Baseline and final `git diff --binary` SHA-256 | `ccae1de51f0d9f2d115e8b66ac6d65afe979176ef13d8b08402ed75d89f808fc` |
| Baseline and final `git archive HEAD` SHA-256 | `98cd68cd9ab1bbe6dd6ba64e12ab1bf205b317f861346e30d9f94fabc85f942d` |
| Capacity before and after | `/dev/sda2`, 118G size, 88G used, 30G available, 75% |
| Candidate archive verification | `exact_tree_match=true`, 688 files, aggregate SHA-256 `0a5d6a416a794236a777659b4227080748ae88f2d3012acb2916c7fb91c19b67` |

The four pre-existing uncommitted candidate files were unchanged between baseline and final checks. Their preserved SHA-256 values are in `evidence/baseline/modified-candidate-files.sha256` and `evidence/integrity/modified-candidate-files.sha256`, both with file SHA-256 `307af1e2ed800e6eaeb652a9596e60d39c8c10c924f65d300cb3157ea846b059`.

The reused packed tarball is `suntory-theme-6.17.0.tgz` with SHA-256 `f77ec195d6f163f8b2794d6624c1edc9d60848648e249f877fa6048c414b04d9`. Its copied scratch input at `work/pack/suntory-theme-6.17.0.tgz` has the same digest. The installed package binding is `package.json` SHA-256 `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615` and `dist/integration/index.js` SHA-256 `c219983f2f0b8c4a1ae4b572577e7e76893c67a762684362b2192769fdf02410` in both strict consumers.

## Tooling and inputs

| Tool or input | Version or digest |
|---|---|
| Node | `v24.22.3`, `/usr/bin/node`, SHA-256 `a7ec1b37e6ff9d187e4198c5b6df9a4eb1c74dd31804fb3bac55cc4ceca1ac01` |
| npm | `11.19.1` |
| Private pnpm | `12.23.0`, `work/pnpm-tool/pnpm`, SHA-256 `7bcda7cb0dceafa61d36b9921055f3d7443a6414d8454aaefd343e0d09d39d55` |
| Private pnpm package metadata | `work/pnpm-tool/package.json`, SHA-256 `1a418bc7954bac0189d6eb23f043c459a095c756e7fcbb62d3aaee642b17ec5e` |
| MDX fixture `src/pages/dep-compat-fixture/index.mdx` | SHA-256 `93585b94c83bbe018badba8c2a3651bc7a598649d1a95687cf00c5cec4b44b44` |
| MDX fixture `src/pages/dep-compat-fixture/ProbePanel.astro` | SHA-256 `a3975081380acb2fcf518d7d75e4b255e3cce194fd1be630265d84cc70ddae5d` |
| Candidate archive verification receipt | SHA-256 `4a3d448025f773ca79cbde955b7ae1f0df64bdcf87c6d6a7d994d2055f5dfe3f` |

## Command outcomes

### Reused npm strict evidence

The npm strict evidence was reused from `$HOME/workspace/tmp/s154-5-pack/evidence/npm-strict` and was not rerun.

| Check | Command | Exit | Raw artifact SHA-256 |
|---|---|---:|---|
| Strict install | `npm install --strict-peer-deps --registry=https://registry.npmjs.org/` | 0 | `install.log` `d0fc167e59f58189f41b7878627e4c4c00bc6ac2b686946dd070e9b0e539cc6b` |
| Dependency tree | `npm ls --all --json` | 0 | `npm-ls-all.json` `28df3638c91f2016589f292630f08c9668a6d8d283f5ef36820475137694b82c` |
| Lockfile | Produced by strict install | 0 | `package-lock.json` `fbfd9964324ce19f099db62f1c80c772314e1e1a15030a5bb166a188b0ac73d3` |
| Six package explanations | `npm explain <package>` for all six records | 0 each | Files under `$HOME/workspace/tmp/s154-5-pack/evidence/npm-strict/explain` |
| Verification | `node evidence/npm-strict/verify-npm-strict.mjs .` | 0 | `npm-strict-verification.json` `2bbdbc42d0e72f2af644704db6d3ec13e0c09c29bdba98d88ce137e39c9af5f2` |

The four reused strict npm builds all exited 0. They cover default locales `en` and `zh-cn` at both `/` and `/blog/`, with 222 dist files per cell and resolved resource checks for the direct same-filename link and nested relative link. These four builds did not include the MDX fixture.

### Fresh pnpm strict install and graph

| Check | Command | Exit | Raw artifact SHA-256 |
|---|---|---:|---|
| Private pnpm version | `/tmp/s154-dep-p06-godel/work/pnpm-tool/pnpm --version` | 0 | `evidence/pnpm/version.stdout` `84a532e2f3ff95712b674f57ade343a3601a956b873d5d29576e84243b15c95b` |
| Strict install | `/tmp/s154-dep-p06-godel/work/pnpm-tool/pnpm --store-dir /tmp/s154-dep-p06-godel/work/pnpm-store --registry=https://registry.npmjs.org/ add --strict-peer-dependencies file:../pack/suntory-theme-6.17.0.tgz` | 0 | `evidence/pnpm/install.stdout` `03f350e9d4d28847a9a2e83035f3529ec32572097c7587be6ac8ed6a28d1803d` |
| Strict install stderr | Same command | 0 | Empty file SHA-256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| Official registry tree | `/tmp/s154-dep-p06-godel/work/pnpm-tool/pnpm list --depth Infinity --json --registry=https://registry.npmjs.org/` | 0 | `evidence/pnpm/registry-check/list-official.stdout` `88a70d2a7e05bb20beaa7f34a183080078125e0e19b47144f52cd65cb357c563` |
| Lockfile | Produced by strict install | 0 | `work/pnpm-strict-consumer/pnpm-lock.yaml` `2984c222f25bf21b46953f672dffc4cf26cfed957f7a14dbb9037d4103c05ee4` |

The successful pnpm install added 563 packages and reported 576 downloads. The recorded default pnpm registry was `https://registry.npmmirror.com/`. The final install and list commands explicitly selected `https://registry.npmjs.org/`. The official list output contains 1,531 `registry.npmjs.org` URL occurrences, zero mirror URL occurrences, and one local tarball resolution for `suntory-theme@6.17.0`.

No policy-suppression flag was used in the successful strict commands. The recorded effective config contains `registry=https://registry.npmjs.org/` and `storeDir=/tmp/s154-dep-p06-godel/work/pnpm-store`. It records no `minimumReleaseAge` or trust-policy key.

Six earlier pnpm install attempts are preserved under `evidence/pnpm/attempt1` through `evidence/pnpm/attempt6`. Each exited 1 with `ERR_PNPM_STORE_DIR_OPEN_OPERATION_LOCK` and `Read-only file system (os error 30)`. The separate `evidence/pnpm/diagnostic` command exited 1 because ptrace was denied.

### Fresh packed-consumer MDX builds

Both fresh build copies used the exact candidate tarball, Node 24, `BASE_URL=/`, default locale `zh-cn`, and the same MDX fixture hashes listed above.

| Manager | Command | Exit | Raw output SHA-256 |
|---|---|---:|---|
| npm | `BASE_URL=/ /usr/bin/node node_modules/astro/bin/astro.mjs build` | 0 | stdout `912ee90e80115226d106c2ed0916aa44baf27c8b74b7ab1de6d3974893d3f548`, stderr `e002a19e720774928f8678d727ed1794a873a4e03e6eadc0f88389474af3bfa8` |
| pnpm | `BASE_URL=/ /usr/bin/node node_modules/astro/bin/astro.mjs build` | 1 | stdout `abecad1c3606d778b062d7966ff22ae9e6c646a0c01df5387bfd96988c5c0eae`, stderr `485091f7e4d8cfd20bf3c686b02848a6dbf10e01a3db37a94deb1c037d31ef38` |

The npm build completed 29 pages and reported `attachments published=4 deduplicated=0 bundles=2`. The rendered fixture at `evidence/builds/npm/mdx-zh-default-root/dist/dep-compat-fixture/index.html` has SHA-256 `88e1909484756f5240d397622aa40288a599af46c5c7121dcaa5d2098573d1b2` and contains `Probe 2026`, `data-dep-compat-mdx-component="from-component"`, and `fenced-code-block`.

The pnpm build exited 1 during `/og/en-bundle.png` rendering. The error states that the native `@takumi-rs/core` backend cannot load `@takumi-rs/core-linux-x64-gnu` and that the fallback `@takumi-rs/core-wasm32-wasi` module is missing. The installed native package exists at `node_modules/.pnpm/@takumi-rs+core-linux-x64-gnu@2.22.1/node_modules/@takumi-rs/core-linux-x64-gnu`, and a relative symlink exists at `node_modules/.pnpm/@takumi-rs+core@2.22.1/node_modules/@takumi-rs/core-linux-x64-gnu`. A partial `dist/dep-compat-fixture/index.html` was emitted, but the build exit was nonzero and that output is not treated as successful rendered evidence.

### Preserved environment and orchestration attempts

| Attempt | Exit | Recorded cause |
|---|---:|---|
| `evidence/builds/attempts/npm-mdx-zh-default-root-attempt2-sandbox-EPERM` | 1 | Astro font plugin could not listen on `0.0.0.0`, `listen EPERM` |
| `evidence/builds/orchestration-attempts/attempt1-empty-unbound-BASE_URL` | 127 | Runner stopped under `set -u` before any build process ran |
| Earlier sandbox attempt overwritten before preservation | 1 | Recorded stdout SHA-256 `95810cf2ad3033acae2e982d5ab51bfadb17065c026005b01e90c4a577aee40e`, stderr SHA-256 `1176d5f82b22dd882e1df949c68bb2b56d4b93cdd7e777b4840731f850516793` |

The raw stdout for the overwritten attempt was not retained. This gap is recorded in `evidence/builds/attempts/attempt1-preservation-gap.txt`.

## Attribution of the six records

Raw package metadata and `npm explain` receipts establish this theme dependency chain.

`suntory-theme@6.17.0` -> `@tailwindcss/vite@4.3.5` -> `@tailwindcss/oxide@4.3.5` -> optional `@tailwindcss/oxide-wasm32-wasi@4.3.5`

`@tailwindcss/oxide-wasm32-wasi@4.3.5` declares all six packages in both `dependencies` and `bundledDependencies`. The npm strict tree contains one top-level extraneous occurrence of each package and a bundled nested occurrence under the optional WASM package.

| Package | npm top-level extraneous version | Bundled nested version | pnpm bundled version |
|---|---:|---:|---:|
| `@emnapi/core` | `1.11.3` | `1.11.3` | `1.11.3` |
| `@emnapi/runtime` | `1.11.3` | `1.11.3` | `1.11.3` |
| `@emnapi/wasi-threads` | `1.2.3` | `1.2.3` | `1.2.3` |
| `@napi-rs/wasm-runtime` | `1.3.0` | `1.2.2` | `1.2.2` |
| `@tybys/wasm-util` | `0.10.5` | `0.10.3` | `0.10.3` |
| `tslib` | `2.9.1` | `2.8.1` | `2.8.1` |

Attribution receipts are `$HOME/workspace/tmp/s154-5-pack/evidence/npm-strict/named-dependency-summary.json`, the six files under `$HOME/workspace/tmp/s154-5-pack/evidence/npm-strict/explain`, and the installed package metadata in both scratch consumers. This attribution is a raw diagnostic finding. It does not by itself accept the six records.

## Raw dependency diagnostics

The npm `npm ls --all --json` output traversed 1,645 dependency objects, of which 1,459 carried versions. It reported zero `invalid`, zero `missing`, zero `overridden`, and exactly six root `extraneous` records, matching the six packages in the attribution table. Its 12 problem entries are all `extraneous`, with one root aggregate entry and one entry on each of the six records. `npm explain` exited 0 for all six packages.

The official-registry pnpm tree contains 1,533 versioned nodes including the root project. It contains 1,532 resolved fields, with 1,531 official registry URLs and one local tarball resolution. The scan found zero `invalid`, zero `missing`, zero `extraneous`, and zero `overridden` records.

## Policy conclusion

Attribution of all six records through the theme dependency chain and package-manager metadata is established. Strict npm install and dependency-tree inspection completed with exit 0 and no invalid, missing, or overridden records, while retaining exactly six root extraneous records. The fresh npm MDX packed-consumer build at `/` with default locale `zh-cn` completed successfully, and the reused npm strict checks cover both default locales at `/` and `/blog/`.

Strict pnpm install and dependency-tree inspection completed with exit 0 and a clean graph, but the pnpm packed-consumer build has a genuine runtime failure. The requested condition of absence of genuine dependency or runtime failures is therefore not established. This report does not establish a causal link between that runtime failure and the six optional-hoisting records.

The six records are not classified as acceptable by this report. No waiver was created. No Gate PASS, full qualification, or historical I4E identity is claimed.

## Remaining gaps

- The pnpm packed-consumer MDX build exited 1 and produced no successful rendered fixture output.
- pnpm `/blog/` and the remaining pnpm base and default-locale cells were not run after the root pnpm build failed.
- The fresh npm MDX build covers only `/` with default locale `zh-cn`. The four reused strict npm builds did not include MDX.
- The overwritten npm sandbox attempt has recorded hashes and exit status but no retained raw stdout.
- Reused npm strict evidence remains in the external prior evidence root and was not recreated during this lane.

## Evidence index

- Scratch evidence root is `/tmp/s154-dep-p06-godel/evidence`.
- Reused npm strict evidence is under `$HOME/workspace/tmp/s154-5-pack/evidence/npm-strict`.
- Candidate archive verification is `$HOME/workspace/tmp/s154-5-pack/evidence/candidate-archive-verification.json`.
- Candidate packed-consumer verification is `$HOME/workspace/tmp/s154-5-pack/evidence/candidate-packed-consumer-verification.json`.
- Digest manifest is `/tmp/s154-dep-p06-godel/SHA256SUMS`.
