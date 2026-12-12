# GATE-L5-PKG independent revalidation · 12 December 2026 · round 3

**PASS for WP-L5-PKG. All 14 predicates executed and passed. PR #127 remains on HOLD.** No merge, publication or deployment is authorized.

Independent Gate Owner orca_session_id:416b464b-025e-4605-9d80-4b493de987f4 · Codex gpt-6.3-astra, High effort

- Contract SHA-256 9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418
- Baseline 9c37b6258ca350638e06474e722e28f36b4157af
- Candidate 05396d44385501714beb5bfa99c4a67bb0a6e6a6
- Tree 6e4b2d32eba89433e0127ed5e5bb0ea739f0d07f
- Tarball SHA-256 ec5be19c5aeee2a406ec0d699bc3a67b30209884727035c0fc0884370802b4da · 301 members verified byte for byte under npm and pnpm
- Packed integration SHA-256 1a9686fcc8727f5b307aefce513b64b13ad1878008a57d0c29f8b65ac832f3ce

## Remediation findings

- P-04 FIXED. The only parent lock delta is the direct @iconify/utils importer deletion. Baseline package resolutions and snapshots match. The strict consumer has no direct theme resolution and astro-icon resolves 3.1.8 transitively. Repository resolution stays 3.1.7.
- P-12 FIXED. Parent d50d7d1 copied posts/qd/clip.bin and posts/qp/clip.bin while hiding their pages. Candidate scanned 196 files per consumer with no marker. The broader valid matrix published only the five public controls. F-29 and F-30 remain fixed. Protected sources gave ATTACHMENT_PROTECTED_SOURCE and an outside link gave ATTACHMENT_SYMLINK_ESCAPE with zero matching bytes.
- P-13 FIXED. The parent warned then failed rendering About. Both new installs emitted CONTENT_ROOT_EMPTY and completed. Missing roots gave CONTENT_ROOT_MISSING unless explicitly allowed.

## Contract results

| Predicate | Result | Observed | Negative control |
|---|---|---|---|
| P-01 Membership | PASS | 301 files match dry run and both installs. Built entries, declarations, schema, components, CSS and metadata present. | Injected starter, gallery, docs, scripts, .env, spec and development README excluded. Missing integration and forbidden paths refused. |
| P-02 Exports | PASS | Exact nine keys. Both managers resolve all. Starter evaluates integration and collections. Page uses config, projection, layout, footer and CSS. | Deep and both legacy imports failed with ERR_PACKAGE_PATH_NOT_EXPORTED. |
| P-03 Install scripts | PASS | No theme preinstall, install, postinstall or prepare hook. Only producer prepack generates the package. | Postinstall marker rejected in disposable manifest. |
| P-04 Dependencies and adapter | PASS | Only direct icon utility edge removed. Selective hoisting exclusion prevents theme resolution while astro-icon resolves it. YAML used. Peers correct. Adapter absent. Consumer static and server builds passed. | All six fields refused. Bundled and vendored inventories rejected. Absent checker reported required packages on declining installation, exit 1. |
| P-05 npm consumer | PASS | No adapter or prior output. Built 20 pages from all 301 verified files. | External source link and modified installed bytes refused.  |
| P-06 pnpm consumer | PASS | No adapter or prior output. Built 20 pages from all 301 verified files. | External source link and modified installed bytes refused.  |
| P-07 Starter | PASS | Uses declared exports only. README covers consumer installation and configuration of Cloudflare. Static default and server control built. | Deep config import failed. Edited installed entry failed identity check. |
| P-08 Author data | PASS | Nine files and Git status preserved in both consumers. | ATTACHMENT_OUTPUT_COLLISION rejected index.html overwrite and retained generated page. |
| P-09 Upgrade and rollback | PASS | Six equal SHA-256 snapshots. 6bfc070da6fe2ffe4d135a7146505aa227b6297f0d04e79dd23e2d2fcb2dc0cc | Both detected a deliberate data file mutation. |
| P-10 Root resolution | PASS | Real title rendered. Decoy absent across output. | Unknown key in actual site config failed. |
| P-11 Base path | PASS | Robots, RSS, Atom, sitemap, discovery and Pagefind passed. Chromium returned /blog/posts/hello/ for Welcome. | Root-locked sitemap mutation rejected twice. |
| P-12 Visibility and containment | PASS | Quoted flags suppressed both pages and attachments in both managers. Boolean false, aliases, tags, flow and regular posts published. Exact public and nested byte paths verified. | Parent leaked both markers. Candidate denied protected links and nested sources, external escapes, collisions, legacy password, gallery and client config. Invalid string and duplicate keys failed with no bytes. |
| P-13 Diagnostics | PASS | Existing empty root warns and succeeds. Missing with opt-in succeeds. Nonempty builds unchanged. Aliases warn. legacyComments warns with removal step and no config change for three values. | Missing root without opt-in, unknown config or frontmatter, absent schema, missing asset, duplicate slug and feed conflicts rejected. Both source paths named. Identity codes 2 and 5, Astro process exit 1. |
| P-14 Provenance | PASS | Repository provenance script verified 15 assets. Other inventory checked for media. | Unlicensed SVG rejected with missing provenance entry, exit 1. |

## Required checks on the exact candidate

The dev ruleset requires GitHub Actions app 15368 for all five checks.

| Check | Status | Conclusion |
|---|---|---|
| [quality](https://github.com/Skyline-Gazer/Suntory/actions/runs/48960873144/job/150589528922) | completed | success |
| [Astro Check for Node.js 22](https://github.com/Skyline-Gazer/Suntory/actions/runs/48960873209/job/150589529447) | completed | success |
| [Astro Check for Node.js 24](https://github.com/Skyline-Gazer/Suntory/actions/runs/48960873209/job/150589529358) | completed | success |
| [Astro Build for Node.js 22](https://github.com/Skyline-Gazer/Suntory/actions/runs/48960873209/job/150589529161) | completed | success |
| [Astro Build for Node.js 24](https://github.com/Skyline-Gazer/Suntory/actions/runs/48960873209/job/150589529361) | completed | success |

45 focused tests, 112 frozen workflow tests, 27 security tests, 21 installed config and identity tests, 5 link fixtures and 31 Playwright tests passed. Repository build and link check passed. Pagefind returned the expected result in the packed site.

Applied the three final test files to a prepacked parent export. Only YAML visibility, empty root and dependency classification failed, 42 of 45 passed. Candidate 45 of 45 passed, zero skipped. Packed comparisons and negative controls independently establish the observed behaviors.

## Execution notes

- Linux with Node 24.22.3, npm 11.19.1, consumer pnpm 10.34.9 and repository pnpm 12.23.0. Existing build tools were linked into scratch exports and copied for repository regression. The consumer installs were isolated. No disk-blocked checks.
- devbox-install used npm ci and pnpm install --frozen-lockfile with local file dependencies and lock inputs adapted from the prior scratch fixtures. No dependency trees or outputs were reused for consumers. The npm @astrojs/mdx 8.2.0 peer warning for Astro 7.4.14 occurred on both revisions. No peer override flag. Both built.
- The first Cloudflare fixture lacked four optional platform records under Wrangler. The successful retry used fresh official registry metadata for the same versions. A failed metadata lookup during diagnosis used the environment default mirror. No successful install relied on that retry. The first bundled-copy control retained the adapter as a development dependency and npm omitted the copy. The corrected negative fixture put it in runtime and bundled fields only, and the audit rejected both 381-file bad inventories.
- The predecessor is the candidate repacked as 6.16.99. A stale synthetic lock version caused pnpm to reject the first rollback. After matching the version to the predecessor, the full cycle passed with strict store checks. No real published predecessor, deployment or integrated revision was tested.
- The preliminary Contractor red.final also failed on absent dist. Checked log digests, prepack and red.confirm. The preliminary green lock incorrectly included a direct 3.1.8 edge. Verified its removal in strict and independently ran selective hoisting exclusion. Neither preliminary run was counted as passing evidence.

Earlier nonblocking dispositions are preserved. The JSON receipt contains per-fixture commands, exit codes, output paths, digests and the complete inventory.

- Receipt /home/ian/workspace/suntory-continuity/receipts/wp-l5-pkg-gate-receipt-2026-12-12-r3.json
- Evidence /home/ian/workspace/l5-pkg-gate-scratch/gate-r3
