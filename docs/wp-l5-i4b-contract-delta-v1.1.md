# WP-L5-I4B contract delta v1.1 — Playwright wiring, probe removal, F2 level and RED reconstruction (2026-12-13)

Amends `docs/wp-l5-i4b-contract.md` (`9d997bf3…`). Additive only.

## 1. Why this delta exists

The round-1 candidate (`f518d61ae6c6ceb1b16b768fb6d00bfcc9c7854a`, PR #137) changed one path
§1 did not name and shipped a test probe into the product. It also delivered without archived RED
captures. The first is a dispatch-scope omission; the second is a candidate defect against §4. The
third is a TDD-evidence defect.

## 2. Authorized path (added to §1)

- `playwright.config.ts` — permitted only to register the new spec as an additional Playwright
  project. The existing projects and their `testDir`/`testMatch` entries must stay unchanged.

## 3. The probe is a defect and must be removed

`src/components/features/WpL5I4bTabNavProbe.svelte` is imported and rendered by
`src/components/layout/NavMenuPanel.astro` with `client:load`, so a "Probe A / Probe B" tab strip
renders inside the mobile navigation panel of every page. That changes the shipped product's
visible output, which §5 prohibits, and it is not a test artifact.

Remove the probe component and its import and render site. After removal,
`NavMenuPanel.astro` must differ from the base only by the G changes (the icon resolver and the
`<img>` branch); diff it against `289f40dc` and show that diff.

## 4. F2 may be proven by server-rendering the component

`TabNav` is not reachable on any built route in the default configuration (`bangumi`, `bilibili`
and the other grids are disabled), which is why a probe was reached for. It must not be.

Prove F2 by rendering `TabNav.svelte` on the server in a node test — Svelte 5 exposes `render` from
`svelte/server` — and asserting on the returned markup: the active tab carries
`aria-current="true"`, every inactive tab carries none, and the negative control fires. This is a
unit-level proof and it replaces the browser-level row for F2 in §3. F3, F4 and F6 remain
browser-level and are testable against the live navbar.

## 5. RED must be reconstructed

§4 requires a retained RED capture per behaviour-changing item; round 1 archived none. Reconstruct
what is reconstructible by running the same tests against a base `289f40dc` tree that carries only
the test files, and state plainly which items cannot be reconstructed and why:

- F1: the build assertion run against a base build.
- F2: the server-render test run against base `TabNav.svelte`.
- F3, F4, F6: the Playwright spec run against a base build (its dropdown tests need no probe).
- G3, G4: the structural and unit assertions run against base source.
- G2: the resolver test imports a module that does not exist at base, so its RED is a load error,
  not a predicate failure. Do not present it as RED; say so.

Each reconstructed RED must fail for its intended predicate, and the capture must be retained with
its command line and the shell exit status as the shell reports it — not a status read after a pipe.

## 6. Unchanged

Every other item stands: scope, F1–F6, G1–G5, H1–H4, the TDD rules, the prohibited list and the
retained obligations. `src/config/navBarConfig.ts` stays unchanged.

## 7. Acceptance effect

The Gate evaluates the candidate against the contract plus this delta. A candidate that still ships
the probe fails. A candidate without retained RED captures fails §4.
