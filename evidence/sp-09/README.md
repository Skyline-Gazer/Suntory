# SP-09 — Retained frontend navigation (evidence)

**Task:** THEB-14 — graph `SP-09-START -> SP-09-EXECUTED` (E046/E047/E048 static, E074).
**Candidate:** frozen Q-PKG C1 `suntory-theme-0.0.0-poc.5.tgz`
(`6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2`, 17827 bytes).
**Executed on:** product `dev` `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2`; task branch `sp-09-evid`.

**Result: `SP-09-GATE = FAIL`** — 32 PASS, 9 FAIL, 1 NOT_VERIFIED, 4 candidate probes NOT_EXECUTED (C3 handoff).
All eight navigations work, back/forward works, and no-JS / locale isolation pass, but the retained
navigation baseline itself is not in C1: no client router, no scroll restoration, no theme state,
no focus management and no in-page language switch.

This directory is the evidence body of **one execution**. It does not accept the gate: SP-09 final
acceptance waits on ICR-OD-10 (SP-09-GATE). A reviewer may at most record `EVIDENCE_ACCEPTANCE`
here. `ICR-OD-10` stays OPEN/UNAPPROVED: the four-router comparison is C3 (AUTH-06) and was not run.

## 1. Scope

In scope, copied verbatim to `frozen-rows/`:

- register row `SP-09`: `RETAINED_IMPL_ACCEPTANCE`; minimum PoC reduced to retained navigation;
  security gate refs RH-02/RH-27/RH-28; owner decision ICR-OD-10;
- `gate-coverage.tsv` SP-09: `binding=0`, `candidate=4`, `conflict=0`, `not_verified=0`,
  required fixture `SITE-MULTI-EN-JA`, optional `FX-ROUTER-A..D`, site container `SITE-MULTI-EN-JA`;
- `gate-outcome-coverage.tsv`: all four SP-09 rows are `CANDIDATE_PROBE` (`OUT-0499..OUT-0502`);
  there are no binding outcome rows for SP-09;
- `execution-input-contract.tsv`: `EXE-019`/`EXE-020` `RETAINED_NAVIGATION_ACCEPTANCE` (REQUIRED),
  `EXE-021` `SITE-MULTI-EN-JA` `MANDATORY_EXECUTION_INPUT` (REQUIRED), `EXE-022..025`
  `CANDIDATE_PROBE_HANDOFF` (optional C3 handoff, not this task's obligation).

Out of scope and not run: the C3 four-router comparison (`FX-ROUTER-A..D`), Q-SP scanner
qualification, SPEC, Gate B, release, PR merge, and SP-09 final acceptance.

## 2. Frozen inputs verified before use

| Input | Identity | Verification |
|---|---|---|
| Q-FIXTURE | `research/shared-poc-q-fixture@0e108359228e834b7d15c85ad58161da1c86f6dd` | `sha256sum -c SHA256SUMS` exit 0 (671 OK); `SHA256SUMS` sha256 `cc7b6dcf…`; tree digest recomputed to `3caa8c1e…` (642 files, 5 symlinks) with the frozen `validate_fixtures.py` algorithm |
| Q-PKG | `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` | `sha256sum -c SHA256SUMS` exit 0 (271 OK); C1 digest/bytes exact |
| Q-PKG freeze | `c7e31f8e7978183a42d42cf231c9af26d3f2a788` | commit exists |
| Q-SP v7 | `research/shared-poc-q-sp@8559fc22cf8ec11a7b1b998a280b37d9c8e5ee68` | `sha256sum -c` exit 0 (130 OK); scanner `8a0c9a07…` matches. **Discrepancy:** `fixtures/fixture-spec.json` hashes to `9d8975bf…`, not the `68eee1ec…` stated in the task brief, and no file in the frozen tree matches the brief digest. The frozen tree is internally consistent (its own SHA256SUMS declares `9d8975bf…`). Q-SP is **not consumed**: SP-09 has no scanner obligation and Q-SP never blocks SP-01..SP-09. Reported, not repaired. |
| Product baseline | `dev = f3f1c085…`, `main = 9df2a1a2…` | both refs re-read with `git ls-remote`; `main`/`dev` untouched |

Frozen trees were extracted read-only with `git archive` into disk-backed scratch. No frozen byte
was rewritten and no tarball was repacked.

## 3. Method

**Candidate install.** The Q-PKG shared consumer scaffold `poc/shared-poc/consumer` is copied to a
derived consumer and the frozen C1 tarball is added as a real `file:` dependency
(`dependencies.suntory-theme`). `diff -r` between the extracted tarball and
`node_modules/suntory-theme` is empty, so the installed bytes are the frozen C1 bytes. The build
uses one injected instant (`SUNTORY_BUILD_INSTANT=2026-12-01T00:00:00Z`) from the fixture contract.
The primary run builds the scaffold as shipped (18 pages, exit 0).

**Frozen fixture run.** `SITE-MULTI-EN-JA` is mapped into a second scaffold copy with the frozen
adapter copied from SP-02 (`harness/fixture-adapter.mjs`, sha256 `3a229066…`) plus an explicit
locale-layout step (`harness/locale-layout.mjs`) that moves `content/<locale>/posts` to C1's
`content/posts` + `content/posts/<locale>` layout and appends every move to the mapping report.
Unmappable fixture keys are recorded as `UNMAPPED`/`DROPPED`, never silently resolved.

- **Primary fixture attempt (C-04, FAIL):** build exit 1 —
  `[TAXONOMY_UNKNOWN_TERM] path=content/posts/hello-world.md term=unregistered-tag`. The tag is the
  intentional SP-04 free-tag surface, outside SP-09 scope.
- **Supplementary run (C-05, PASS):** the single free tag is registered with the adapter's
  documented `--extra-term`; the fixture site builds (20 pages) and is used **only** for
  supplementary navigation evidence, never for a binding verdict.

**Browser probe.** `harness/nav-probe.mjs` serves the built `dist` and drives headless Chromium:

- 8 real anchor navigations per run, recording URL, `h1`, a `window` marker (lost on a full document
  load), load-event delta and navigation type;
- browser back/forward, scroll restoration measured at a 360×90 viewport so the document is
  genuinely scrollable, focus/`Tab` behaviour, theme surface, reduced-motion emulation, no-JS context;
- language: `html lang`/`dir`, body cross-locale links, `hreflang` alternates, cross-locale route
  status (own 200 vs cross 404), home listing isolation, per-locale sitemap `<loc>` sets.

**Detector controls.** `harness/detector-controls.mjs` injects the surface each detector looks for
(script, transition + reduced-motion rule, theme toggle, focused heading) and confirms every one is
seen; the served-page controls confirm a real reload loses the marker while `pushState` keeps it,
`localStorage` round-trips, and the `lang` predicate is true on `/ja/` and false on `/`.

## 4. Results

42 assertions (`assertions.tsv`), 9 controls (`controls.tsv`), 17 recorded commands (`commands.tsv`).

| Verdict | Count |
|---|---:|
| PASS | 32 |
| FAIL | 9 |
| NOT_VERIFIED | 1 |
| CANDIDATE_PROBE NOT_EXECUTED (C3 handoff) | 4 |

### Binding failures (real and reproducible)

| ID | Requirement | Expected | Observed |
|---|---|---|---|
| A-03 | retained navigation is client-side | marker survives, no document load | marker lost and one `load` event on 8/8 navigations in both runs — every navigation is a full document load |
| A-04 | a client router (Swup candidate baseline) ships | script/router marker present | 0 `script[src]`, 0 inline non-JSON-LD scripts, 0 `.js`/`.css` assets, `window.swup` undefined; C1 depends on `yaml` only; no swup/ClientRouter/localStorage/scrollRestoration reference in C1 source |
| A-08 | scroll restored on history navigation (scaffold) | `scrollY` 94 restored | `scrollY` 94 → 0 |
| A-09 | scroll restored on history navigation (fixture) | `scrollY` 230 restored | `scrollY` 230 → 44 |
| A-10 | theme control exists | ≥1 control | 0 controls |
| A-11 | theme preference persists | key/attribute survives | 0 `localStorage` keys, empty `html.dataset` (control proves storage works) |
| A-12 | focus managed on navigation | focus in `main`/on `h1` | `activeElement=BODY`, `mainFocus=false` |
| B-04 | in-page language switch | ≥1 body link to the other locale | 0 cross-locale body links; only head `hreflang` alternates |
| C-04 | frozen `SITE-MULTI-EN-JA` builds on C1 unmodified | build exit 0 | exit 1 `[TAXONOMY_UNKNOWN_TERM] term=unregistered-tag` |

### Passed (selected)

- 8-cycle navigation 8/8 on both the scaffold and the fixture site (A-01/A-02);
- back 4/4 and forward 4/4 with correct content (A-05/A-06/A-07);
- `html lang=en|ja`, `dir=ltr`, `hreflang` en/ja/x-default (B-01..B-03, B-05, B-06, B-15);
- cross-locale isolation: en-of-ja-only and ja-of-en-only routes 404, own-locale routes 200, homes
  list only same-locale posts, per-locale sitemaps have no cross-locale `<loc>` (B-08..B-12);
- no-JS 8-cycle navigation 8/8 (A-16/A-17);
- no prefetch/preload of private or unlisted content; removed widgets/scripts absent; no decrypt
  path (legacy detector fails closed) (A-18..A-20).

### NOT_VERIFIED

- **A-14 reduced-motion navigation:** C1 ships no CSS and no motion at all, so there is no animated
  navigation whose reduced-motion suppression could be verified. A-15 separately records that no
  motion occurs under `prefers-reduced-motion: reduce` (vacuously true).

## 5. Candidate probes (not executed)

`FX-ROUTER-A..D` / `OUT-0499..0502` are `CANDIDATE_PROBE`, `HANDOFF` in the frozen contract. They are
the C3 (AUTH-06) four-router comparison, are never a minimum-PoC prerequisite, and were not run.
`outcome-coverage.tsv` records all four as `NOT_EXECUTED`; nothing is dropped.

## 6. Known limitations

- The frozen `SITE-MULTI-EN-JA` fixture does not build on C1 unmodified because of the intentional
  free tag `unregistered-tag` (SP-04 surface). Navigation on that fixture is therefore measured only
  in the documented supplementary run. This is an input/candidate conflict, not a navigation result.
- The task brief's Q-SP `fixture-spec.json` digest does not match the frozen tree (see §2). Q-SP is
  not consumed by SP-09; the discrepancy is reported for the Integrator rather than resolved here.
- Only one browser engine (Chromium 159) was exercised. WebKit/Firefox, performance and a11y
  measurement belong to other gates (SP-11) and are not claimed.
- The direct fixture mapping changes only the derived consumer; the frozen fixture is untouched.

## 7. Reproduce

```sh
# frozen inputs (read-only)
git archive research/shared-poc-q-fixture | tar -x -C <scratch>/q-fixture
git archive research/shared-poc-candidates  | tar -x -C <scratch>/q-pkg
(cd <scratch>/q-fixture/docs/evidence/2026-12-01-shared-poc-q-fixture && sha256sum -c SHA256SUMS)
(cd <scratch>/q-pkg/docs/evidence/2026-12-01-shared-poc-candidates && sha256sum -c SHA256SUMS)

# primary scaffold run
cp -a <scratch>/q-pkg/poc/shared-poc/consumer <scratch>/consumer
# add "suntory-theme": "file:<scratch>/q-pkg/docs/evidence/.../suntory-theme-0.0.0-poc.5.tgz"
npm install && SUNTORY_BUILD_INSTANT=2026-12-01T00:00:00Z npx astro build
node harness/nav-probe.mjs --dist=<scratch>/consumer/dist \
  --plan=harness/plans/scaffold.json --out=out.json --shots=shots --port=4789

# frozen fixture run (supplementary)
node harness/fixture-adapter.mjs --fixture=<Q-FIXTURE>/fixtures/sites/multi-en-ja \
  --consumer=<scratch>/consumer-fixture --report=mapping.tsv --extra-term unregistered-tag:unregistered-tag
node harness/locale-layout.mjs --consumer=<scratch>/consumer-fixture \
  --report=mapping.tsv --default=en --supported=en,ja
(cd <scratch>/consumer-fixture && SUNTORY_BUILD_INSTANT=2026-12-01T00:00:00Z npx astro build)
node harness/nav-probe.mjs --dist=<scratch>/consumer-fixture/dist \
  --plan=harness/plans/fixture.json --out=fixture.json --shots=shots-fixture --port=4790
```

`harness/` needs `playwright-core` resolvable; it was installed in a scratch harness directory and
the scripts were executed from there (ESM does not honour `NODE_PATH`).
