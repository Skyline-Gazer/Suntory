# R9 — Authoring & Consumer Experience Evidence Bundle

Date: 2026-11-30 (UTC)
Issue: #15 / R9
Canonical product baseline: `Skyline-Gazer/Suntory@9df2a1a2ebe895c277ea267434476acff7758fd6` (`main`, Matrix v2 frozen baseline)
Controlling brief: `docs/analysis/2026-11-30-suntory-integrated-architecture-research-brief.md` @ `a1732e98a7297c2903807ccafd874421dc34fd04` (canonical `audit-and-analysis`)
Research target: proposed single npm package `suntory-theme` (does not exist yet)

## Gate note (read first)

Matrix v2 is delivered and independently reviewed PASS at `ed769139` (`docs/evidence/2026-11-29-g3-cross-audit/ACCEPTANCE-matrix-v2.md`), and the closeout/errata is at `0225e602`/`a1732e98`.

**Gate status (updated in the closeout correction round, D1):** Owner acceptance of Matrix v2 was later verified as recorded — issue #3 comment `7267208979` (2026-11-30T02:40:17Z) explicitly accepts Matrix v2 as the frozen research input and accepts the C1–C5 correction commits (`a1732e98`). Gate A is cleared; #15 proceeds with research execution (R9 included). The paragraphs below describe the situation **at execution time** and are retained for honesty of the record.

At execution time no explicit Owner acceptance record had yet been found on issue #3 or in Project #19 (`Product Scope & Trim` remained `In Review`; #15 body still stated `BLOCKED`). R9 proceeded under the Owner's direct R9 commission; the acceptance was subsequently backfilled by the Owner.

## What was actually verified

The target package `suntory-theme` does not exist yet, so a true packed consumer of `suntory-theme` is **NOT_VERIFIED**. The PoC uses:

1. **Astro 7.4.13 fixtures** for clean init, content schema, draft/validation, duplicate slug, locale suffix, base path, dev/preview, npm/pnpm install and lockfile behavior.
2. **`shirones@0.1.6`** (the closest real, published Astro theme package from the same lineage) as a **prior-art packed consumer** for `init`, install, build, upgrade/rollback, user-data preservation, npm-vs-pnpm behavior and error recovery.
3. **Static audit** of the canonical Suntory product at `9df2a1a` for its current build/deploy/config contracts.

The evidence is therefore evidence about the *mechanisms and prior art*, not acceptance of the future `suntory-theme` package.

## Environment

| Item | Value |
|---|---|
| Host | Linux x64 (DevBox), 2026-11-30 |
| Node | v24.22.3 |
| npm | 11.19.1 |
| pnpm (shim) | 10.34.9 (`/usr/bin/pnpm`) |
| Corepack | 0.36.0 |
| npm registry | `https://registry.npmmirror.com` |
| Astro latest (`npm dist-tag latest`) | **7.4.13**, published 2026-11-18T17:33:44Z (tag `astro@7.4.13`); npm `time.modified` 2026-11-19T01:15:31Z |
| Product Node requirement | `>=22.23.4` (Astro 7.4.13 official prerequisite) |
| Product pnpm pin | `pnpm@12.23.0` (`packageManager`) |

`shirones@0.1.6` declares `engines.node >=26.13.0`; npm reports `EBADENGINE` on Node 24.22.3 and pnpm did not hard-fail. Its wiki says Node 22.12+, which contradicts the published `engines` field. This is recorded as a consumer-trust defect, not as Suntory fact.

## Evidence classes

- **VERIFIED_STATIC**: read from a pinned source/doc at a recorded SHA/URL.
- **VERIFIED_RUNTIME**: observed in this session with the recorded command and log.
- **INFERRED**: reasoned from static/runtime evidence, not directly executed.
- **NOT_VERIFIED**: not executed, not available, or blocked.

Each log below records the command context and raw output (trimmed only where noted).

## Logs

| File | Contents | Class |
|---|---|---|
| `logs/01-toolchain.txt` | Host, Node/npm/pnpm/corepack, npm config, Astro dist-tag/release, shirones registry metadata | VERIFIED_RUNTIME |
| `logs/02-shirones-init.txt` | `shirones init` from a completely empty folder: scaffold counts, corepack switch, install, content count | VERIFIED_RUNTIME |
| `logs/03-install-build-ci.txt` | Fresh npm/pnpm install and build, base-path output, `npm ci`, `pnpm install --frozen-lockfile`, lockfile mismatch | VERIFIED_RUNTIME |
| `logs/04-content-diagnostics.txt` | Matrix v2 posts schema: Firefly frontmatter, Hugo frontmatter, unknown key, duplicate slug (two clean builds), locale suffix | VERIFIED_RUNTIME |
| `logs/05-dev-preview-check.txt` | `astro dev` HTTP 200 (base `/my-blog/`), `astro preview` HTTP 200, `astro check` prerequisite failure | VERIFIED_RUNTIME |
| `logs/07-shirones-pnpm-consumer.txt` | Real pnpm consumer: `info`, `astro check` 0 errors, warm build, missing content base warning, base handling source references | VERIFIED_RUNTIME |
| `logs/08-shirones-npm-consumer.txt` | Real npm consumer: upgrade/rollback 0.1.6→0.1.5→0.1.6, user-data hash unchanged, EBADENGINE/install-scripts warnings | VERIFIED_RUNTIME |
| `logs/09-npm-peer-and-build.txt` | npm missing-peer diagnostics (actionable install command) and full npm build failure (`@material/.../dynamic_color` extensionless ESM) | VERIFIED_RUNTIME |
| `logs/10-preinstall-guard.txt` | Published-package `preinstall: only-allow pnpm` fixture under npm 11 and pnpm 10: script is skipped/ignored, not a reliable gate | VERIFIED_RUNTIME |

`logs/06-*` is intentionally absent; base-path evidence is in `logs/03-install-build-ci.txt`.

## Fixtures

| File | Purpose |
|---|---|
| `fixtures/posts.schema.ts` | Matrix v2 posts schema copied from canonical `src/content.config.ts` (posts collection) |
| `fixtures/base-path-fixture.txt` | Astro `base: "/my-blog"` config and test page |
| `fixtures/shirones-template.txt` | Prior-art package-mode `astro.config.mjs`, content config, and typed site config |
| `fixtures/shirones-0.1.6-package-contract.json` | Published package exports/files/deps/peers/engines/scripts |
| `fixtures/shirones-0.1.6-scripts-engines.json` | Published package scripts/engines/packageManager/files |

## Reproducible commands (summary)

```sh
# toolchain / Astro
node -v; npm -v; pnpm -v; corepack --version
npm view astro dist-tags.latest
gh api repos/withastro/astro/releases/tags/astro%407.4.13

# clean Astro consumer
npm create astro@latest astro-minimal -- --template minimal --no-install --no-git --skip-houston --no-ai --yes
npm install && npm run build
pnpm install && pnpm run build

# content diagnostics (Matrix v2 posts schema)
npm run build   # valid Firefly frontmatter
npm run build   # Hugo date/lastmod frontmatter -> published Required
npm run build   # unknown key -> silently accepted
npm run build   # duplicate slug -> one route, nondeterministic winner
npm run build   # hello.ja.md -> /posts/helloja/

# real packed consumer (prior art)
node <shirones>/bin/cli.mjs init
pnpm exec astro check
pnpm run build
npm install <shirones-0.1.6.tgz>
npm run build   # fails at @material/material-color-utilities
npm install shirones@0.1.5 && npm install shirones@0.1.6   # user hash unchanged

# CI semantics
npm ci
pnpm install --frozen-lockfile
pnpm install --frozen-lockfile   # after adding a dependency without lock update -> ERR_PNPM_OUTDATED_LOCKFILE
```

Exact outputs are in `logs/`. The PoC directories were `/tmp/r09-poc/*` and are disposable; they are not part of the repository.

## Limitations

1. No `suntory-theme` tarball exists; the end-to-end target consumer is **NOT_VERIFIED**.
2. `shirones@0.1.6` is prior art, not the target package; its npm build failure may be package-specific.
3. `npm ci` failed on this host for a `sharp` optional-dependency lockfile mismatch (`Missing: @img/sharp-linuxmusl-x64@`), including a sharp-only project. Current verdict (D3): **environment-related, cause not fully isolated** — npm version (11 vs 10) and registry (npmmirror vs upstream) variables were not separated; retest per issue #18 before classifying as an npm bug or a mirror defect. Retest with npm 10 / upstream registry before declaring npm CI unsupported.
4. Build timing/memory was measured on this host with warm caches (pnpm store, image cache). Cold/fresh-machine timing is an upper bound, not a distribution.
5. The deployment matrix is based on official platform docs read on 2026-11-30; no actual deployment was performed (authorized non-goal).
6. No Owner acceptance of Matrix v2 was recorded **at execution time**; subsequently verified and recorded in the gate note above (issue #3 comment `7267208979`).