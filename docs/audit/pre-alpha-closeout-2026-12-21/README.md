# Pre-Alpha closeout and Early Alpha readiness

Date: 2026-12-21  
Status: controlled local Early Alpha trial ready; lifecycle and release remain locked

## Outcome

`#154` Revision 3 and the personal-blog consumer follow-up are integrated on
`dev`. The merged product supports the complete local personal-blog flow with a
packed theme: install, configure, create a post, preview, build, edit, rebuild,
and preserve user content across reinstall.

This report closes the approved Pre-Alpha engineering work. It does not advance
the formal lifecycle, merge `main`, publish npm packages, deploy, or unlock
Stage-2.

## Integrated identities

| Item | Exact identity | Result |
| --- | --- | --- |
| `#154` candidate | `c8f487af4bfd2123ed4333b359462fdbff3d3bbd` | Euclid sole Gate `PASS` |
| `#154` candidate tree | `1c0ef00a26d8525ce65da192c4481e6b528a0b8b` | Approved tree |
| `#154` integration | `a744a04263ff7cea3004b538f64210554c8eb294` | PR #188 normal merge to `dev` |
| `#154` closeout | `4e2871dcc9a19a15e78f0dc2d91a37781663e25a` | 10/10 Revision 3 tasks; PR #191 |
| `#189` candidate | `949e624168fce624f3391559464ed6899917215c` | Independent QA `PASS_WITH_LIMITATIONS` |
| `#189` candidate tree | `50cb6652feda71b4f7b5208c8d1771a9faea8bac` | Approved product tree |
| `#189` integration | `26777b8e8aadc5ffcd4df40924f187435a8ac6a6` | PR #189 normal merge to `dev` |
| Final `dev` at closeout | `36cf3a64d47bc18cc317d6a419fae52f784e88e4` | Merge of PR #191 |
| Final `dev` tree | `918d5099ed60074c76d25b9aeb3a62b8a5dad956` | Product tree plus closeout docs |

PR #189 exact-head run `50808202758` completed successfully. `quality`, `audit`,
`Astro Check for Node.js 24`, `Astro Build for Node.js 24`, and the package/release
qualification job all succeeded. The required Build job completed its production
build, product assertions, packed-theme checks, Playwright suite, security checks,
and P-15 controls before the merge was attempted.

## Real Personal Blog Pilot

The final local trial used the merged `#189` product tree in a clean starter copy.
The source worktree was `26777b8e`; `36cf3a64` later adds only the `#154` closeout
documents, so the product tree is unchanged.

| Step | Observed result |
| --- | --- |
| Packed theme installed in clean starter | pass; 610 packages installed |
| `npm run new-post -- pilot-r3-merged` | pass; wrote `content/posts/pilot-r3-merged.md` |
| Generated frontmatter | pass; `published` is unquoted UTC ISO accepted as an Astro `Date` |
| Dev preview | pass; home and article both HTTP 200 |
| Home discovery | pass; article link present |
| Article rendering | pass; title and user-authored body present |
| Production build | pass; 21 pages, 12.26 s wall time, 10.15 s Astro build |
| Built output | pass; article and home link present |
| Reinstall | pass; user post and configuration hashes unchanged |

The packed theme artifact observed in the trial has SHA-256
`38466036ac2321f74fd68cd2b48169c00196b6e27bba83a39b05b55deef765a6`.
The user post SHA-256 before and after reinstall is
`85152ce63960c0218ce0e5094f329cc80b3b00b34853fc990a936e591bcb6b3b`.
The starter configuration SHA-256 before and after reinstall is
`79a6941317848a874a6909e3e3383fe41b73a9875fd1a6be5433aaae6446bae7`.

Two environment-only failures were observed and are retained rather than hidden:
the first npm install inherited a cache path on a read-only mount, and the first
preview start could not bind localhost in the sandbox. The install succeeded with
an isolated cache and the official npm registry; the preview succeeded with the
authorized local service permission. Neither failure changed the product tree.

## OpenSpec and Gate disposition

- Revision 3 is `10/10` complete in `openspec/changes/simplify-decouple-ci/tasks.md`.
- The historical 26-task record remains `12/26` with Task 5.2 open as history.
- Euclid remains the sole Gate Owner and issued the final
  `GATE-SIMPLIFY-DECOUPLE-CI` `PASS` for exact candidate `c8f487af`.
- The existing protected checks are `quality`, `Astro Check for Node.js 24`, and
  `Astro Build for Node.js 24`. No Ruleset mutation was required.

## Preserved limitations

- `P-07` remains `OPEN_LIMITATION` for the documented upstream raw peer token.
- `GATE-L5-DEP-COMPAT` remains open. No DEP-COMPAT P-01..P-26 `PASS` is claimed.
- Docs CI remains `77s / 60s` `PERFORMANCE_MISS`; the target is unchanged.
- Historical Docs 87s and Routine 189s misses remain recorded.
- Routine qualification is within the 180s target at 179s in the accepted Gate evidence.
- Task 2.1's missing separate RED history remains disclosed and is not fabricated.
- The rollback rehearsal used a detached worktree without a full product build.
- Public npm has no `suntory-theme` package yet. A registry-only copied-starter
  install is blocked until publication or a documented tarball flow is used.
- Starter `safe-path.mjs` is a JavaScript subset of theme `safe-path.ts` and requires
  parity maintenance.
- Minimal-starter builds retain low-priority OG/favicon, empty optional-route,
  font-weight, and transitive dependency warnings.

## Early Alpha recommendation

Recommend controlled local Early Alpha use on Node 24 with a packed theme and the
documented starter flow. The user journey is operational and no blocking product
defect was found in the final trial.

A public Early Alpha launch is not yet recommended. The remaining product blockers
are npm publication/distribution and parity maintenance for the duplicated starter
path guard. Those belong to the separately authorized release-readiness work.

## Locked boundaries

No merge to `main`, formal lifecycle advancement, release, publication,
deployment, Stage-2 unlock, Ruleset change, or contract/performance-target
relaxation was performed by this closeout.
