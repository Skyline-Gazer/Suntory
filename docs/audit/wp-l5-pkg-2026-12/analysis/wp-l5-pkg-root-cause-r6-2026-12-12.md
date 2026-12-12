# WP-L5-PKG — root-cause analysis for the r5 P-06 failure (2026-12-12)

Scope: why a clean pnpm consumer of the packed `suntory-theme@6.17.0` (r5 candidate `f7517d19c`, tarball
`5facbcaba342a79066be6c97b090eb0d0b3f34a8ea0246d6244488c897cfd7b8`) failed `pnpm run build` at
`/og/hello.png` with `Cannot find @takumi-rs/core-linux-x64-gnu`, and what the smallest correct
package-side correction is. Established by GC preflight and independently reproduced and extended by the
independent Gate Owner in round 6.

## 1. What the package declares

- Packed `package/package.json` (r5): `"takumi-js": "^2.22.1"`.
- Repository `pnpm-lock.yaml` (r5): `takumi-js@2.22.1`, `@takumi-rs/core@2.22.1`, and every platform
  optional package including `@takumi-rs/core-linux-x64-gnu@2.22.1`.

## 2. Mechanism

1. A `^` range lets a fresh consumer resolve the newest compatible release. Both the r5 gate fixture and
   GC's r5 reproduction resolved **`takumi-js@2.23.2`** — a version this repository never verified.
2. `@takumi-rs/core@2.23.2` declares its platform bindings as `optionalDependencies`.
3. `registry.npmmirror.com` returns **HTTP 404** for `@takumi-rs/core-linux-x64-gnu@2.23.2` and **200** for
   `2.22.1`; `registry.npmjs.org` returns 200 for both (measured 2026-12-12).
4. pnpm drops an optional dependency it cannot fetch without failing the install, so the consumer lockfile
   contained every platform variant except the two linux-x64 ones, and the build failed late, while
   prerendering `/og/hello.png`, with a bare module-resolution error.
5. With the npm official registry the r5 tarball builds: GC's fresh consumer (exit 0) produced
   `dist/og/hello.png` at 1200×630. `rules/safety.md` §构建期网络 requires the official registry precisely
   because mirrors break optional dependencies, so the r5 failure occurred outside the contracted
   consumer environment — but it is a real consumer-visible failure mode of the shipped package.

## 3. Distinctions checked and excluded

| Candidate cause | Finding |
|---|---|
| Missing or omitted native dependency installation | Not the cause: the dependency is declared by `@takumi-rs/core`; it is dropped because the registry cannot serve it |
| Registry / optional-dependency resolution | **The cause** (404 on the mirror for the drifted version) |
| Consumer dependency-version drift | **The enabling condition** (`^2.22.1` → 2.23.2) |
| Native loader / module-resolution context | Not the cause: the loader works whenever the binding is installed |
| Astro/Vite SSR and prerender bundling | Not the cause: `/og/hello.png` renders correctly once the binding is present |
| Workspace vs isolated-consumer behaviour | Not the cause: the failure reproduces in a clean isolated consumer |
| Package manager / platform / arch / libc | Not the cause: linux x64 gnu on both registries; npm and pnpm behave alike once resolution succeeds |

## 4. Correction applied in round 6

Pin `takumi-js` to the exact lockfile version `2.22.1` (declaration tightening; the resolved graph does not
change), prove the lockfile change is specifier-only, and add a durable regression that the packed manifest
pins exactly the version `pnpm-lock.yaml` resolves. Round-6 candidate `6d307fa04`; tarball
`6a2185fe8fe1396485a34fff65f3cbc8fba65175afb112177fc9e334628d159d`.

## 5. Verification after correction

- Official registry, clean pnpm consumer of the r6 tarball: install and build exit 0; lockfile resolves
  `takumi-js@2.22.1` and `@takumi-rs/core-linux-x64-gnu@2.22.1`; `dist/og/hello.png` decodes to 1200×630.
- Mirror regression control: the r5 tarball still fails at `/og/hello.png` there; the r6 tarball installs
  and builds (independent Gate Owner, receipt `wp-l5-pkg-gate-receipt-2026-12-12-r6.json`).

## 6. Residual, recorded not fixed

The class remains for any future dependency whose platform binding an arbitrary registry may omit: pnpm
still drops an unfetchable optional dependency silently. The exact pin removes the observed trigger and
keeps the shipped graph at a version the repository verifies; it does not make pnpm report a missing
optional dependency. No speculative hardening was performed under the r6 authorization.
