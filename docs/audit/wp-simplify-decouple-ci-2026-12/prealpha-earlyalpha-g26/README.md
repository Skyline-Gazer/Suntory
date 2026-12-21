# Pre-Alpha closeout and Early Alpha readiness

Date: 2026-12-21  
Status: product-ready for controlled Early Alpha trial, lifecycle still locked

## Executive summary

The accepted `dev` baseline is `b6eec48002f4f186b0afa840c81d1a737a90c020`. A real personal-blog trial successfully packed and installed the theme, customized configuration, created and previewed an article, edited it live, built the production site, and preserved user-owned files across reinstall.

The trial exposed one real consumer blocker: the theme `new-post` command targeted `src/content/posts/`, while the thin starter uses `content/posts/`. Singer implemented the smallest product fix on `feat/starter-consumer-new-post`, now Draft PR #189. The pilot therefore passes with limitations rather than as a formal lifecycle acceptance.

## Verified product path

| Step | Observed result |
|---|---|
| Pack theme from accepted dev | pass |
| Clean starter consumer install from tarball | pass, npm official registry |
| Configuration customization | pass |
| Article creation | pass in documented consumer path |
| Dev preview | HTTP 200 for home and article |
| Second live edit | pass |
| Production build | pass, 21 pages, about 13 seconds |
| Built output inspection | pass |
| User content/config across reinstall | unchanged by SHA-256 |

Theme tarball SHA-256: `5b44aefda773b91c8e447f38fa298994dee45d0e44292ecbfafa886f34563f6d`.

## Product changes and open gaps

- Draft PR #189 adds `npm run new-post -- <name>` and `pnpm run new-post -- <name>` to the starter, targeting `content/posts/`.
- Focused starter test passes. Direct command execution passes. Security and build checks continue in hosted CI.
- Remaining low-priority first-build warnings: minimal starter OG/favicon assets, empty optional routes, font weight and transitive npm audit noise.
- No blocking product defect was found beyond the consumer command gap.

## #154 disposition

Euclid issued final `GATE-SIMPLIFY-DECOUPLE-CI` PASS for frozen candidate `c8f487af4bfd2123ed4333b359462fdbff3d3bbd`, tree `1c0ef00a26d8525ce65da192c4481e6b528a0b8b`, based only on existing evidence after the Owner accepted three scoped deviations.

Preserved limitations:

- P-07 remains `OPEN_LIMITATION`.
- `GATE-L5-DEP-COMPAT` remains open. No DEP-COMPAT P-01..P-26 PASS is claimed.
- Docs remains `PERFORMANCE_MISS` at 77s / 60s. The target is unchanged.
- Task 2.1 missing-RED history remains preserved without fabrication.

A separate exact-candidate switch authorization request has been submitted. Merge, CI cutover, Ruleset changes, release, deployment and Stage-2 remain locked.

## Early Alpha readiness

Ready for controlled local Early Alpha use on Node 24 with the packed theme and the documented starter path. The consumer scaffold command requires Draft PR #189 to merge before it is available in `dev`.

Not authorized by this report:

- formal lifecycle advancement;
- merge to `main`;
- release or publication;
- production deployment;
- Stage-2 unlock;
- claiming `GATE-L5-DEP-COMPAT` closure.

## Next product priorities

1. Complete hosted checks and review for Draft PR #189.
2. Run the next Personal Blog Pilot iteration from the accepted post-fix baseline when #189 is integrated under separate authority.
3. Improve minimal-starter assets and optional-route warnings only if they materially impede real use.
4. Proceed to Early Alpha evaluation based on actual user feedback, not another audit campaign.
