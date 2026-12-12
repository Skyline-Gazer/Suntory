# GATE-L5-PKG r6 · PASS

WP-L5-PKG at `6d307fa042d2698ec6de7f6473c08cc12aff9a37`, tree `dcafe7012773a75e8fff4bc9e3ce3b88b58080ae`. PR #127 is MERGEABLE against dev and remains on HOLD. No merge authority.

Independent pack `6a2185fe8fe1396485a34fff65f3cbc8fba65175afb112177fc9e334628d159d`, 303 members. Integration `313f790151f28015454275c5adc978a9217ceeac5214a187b32622a42a99c0fd`. All 292 non-dist blobs matched.

| Predicate | Result | Evidence |
|---|---|---|
| P-01 | PASS | 303 unique files. All 292 non-dist blobs match Git. Required built entries, declarations, schema, layouts, styles and metadata present. Injected starter, scripts, documentation, test, .env and gallery files absent. Missing integration and injected docs inventory rejected. |
| P-02 | PASS | Exact nine-key surface. Astro evaluated integration, collections, layouts and CSS. Config, public projection, CLI and metadata loaded. Deep source, integration and config/public aliases each raised ERR_PACKAGE_PATH_NOT_EXPORTED. |
| P-03 | PASS | No install hooks or theme execution. npm ignore-scripts was false. Postinstall marker rejected by same manifest audit. |
| P-04 | PASS | Runtime references found, Astro/Svelte peers and three optional peers correct. No adapter in either clean lock. Separate site installed @astrojs/cloudflare 14.4.10 and built static. All six adapter fields rejected. Bundled and vendored package inventories rejected. Astro check with checker absent and install declined named both required packages, exit 1. |
| P-05 | PASS | Install and build exited 0 without adapter, prior lock, extra package or workspace link. All 303 installed files identical. External source link and edited installed entry rejected. |
| P-06 | PASS | Install and build exited 0 without adapter, prior lock, extra package or workspace link. All 303 installed files identical. External source link and edited installed entry rejected. Mirror r5 failed at OG, r6 succeeded. Range and resolution drift each failed for intended reason. |
| P-07 | PASS | Both static builds passed using exports. README explains consumer install and configuration of adapter. Undeclared starter import failed and installed-byte mutation rejected. |
| P-08 | PASS | Status and SHA-256 maps identical for both managers. Starter content and config unchanged after build. Conflicting bundle index.html failed ATTACHMENT_OUTPUT_COLLISION and generated page was preserved. |
| P-09 | PASS | Three snapshots per manager identical. Previous fixture only changes version in isolated copy. Intentional data/preserve.txt mutation detected by both comparisons. |
| P-10 | PASS | Real site title canary in rendered index, successful builds. No decoy marker anywhere in output. |
| P-11 | PASS | Robots, RSS, Atom, sitemap and index, Pagefind and HTML discovery links passed. Root-locked sitemap substitution rejected for each manager. |
| P-12 | PASS | Draft preview HTTP 200 BODY-hidden, production zero draft bytes including no OG. Unlisted direct only, noindex listed, excluded from feeds, sitemap, LLM and Pagefind. Nested, localized and ordinary media plus public symlink resolved. Stale attachment removed. D1–D7 verified. All five private variants and three encryption fields failed before output. Cross-protected source, escape, collisions, unsupported boundaries, dual indexes, gallery, secret and client import controls held. |
| P-13 | PASS | Empty root warning, missing opt-in success, alias warnings, legacyComments and devPrivatePreview removed-key migration warnings with identical runtime config and no preview.private. Exact legacy file and field with manual removal for false, draft migration otherwise. Missing root without opt-in, missing asset, unknown config/frontmatter, declared and derived duplicate routes naming both files failed. Missing feed id OUT-0342 and decoded duplicate OUT-0414 have identity exits 2 and 5 respectively, Astro process 1. |
| P-14 | PASS | Candidate check-asset-provenance.mjs passed on extracted assets. Injected unlicensed.svg failed with missing entry, exit 1. |

## Focus checks

- git diff f7517d19c..6d307fa04 contains exactly four required paths. package.json pins takumi-js 2.22.1 and pnpm-lock.yaml aligns its importer. proof.py compared both files byte-for-byte after removing exactly one caret. Resolutions, integrity, private:true, dependency names and versions unchanged. No direct native packages or workarounds. The package-boundary regression and byte-identical PLAN delta provide required coverage and scope record.
- Durable test runs npm pack --ignore-scripts, extracts package/package.json and compares against last YAML document importer resolution. Fresh suite 12/12. Scratch range and mismatched lock controls each exited 1 with distinct pin and equality assertions. Contractor RED/GREEN claims independently corroborated. Both committed deltas match dispatch bytes.
- Mirror r5 SHA-256 5facbcaba342a79066be6c97b090eb0d0b3f34a8ea0246d6244488c897cfd7b8 resolved 2.23.2 without Linux GNU binding. Install 0, build 1 at /og/hello.png, repeated exit 1. Mirror native tarballs 2.23.2 HTTP 404 and 2.22.1 HTTP 200, official both 200. Mirror and official r6 pnpm add and build 0 with takumi-js, core and Linux GNU binding 2.22.1. No manual native install.
- Pillow decoded both identical 1200×630 PNGs with 84 distinct RGB values. Inspected green.png thumbnail showing Hello, Starter post, site, author and date. Unchanged src/pages/og/[...slug].ts uses isPostRoutable(post.data,true), draft OG absent. No fallback for the card or suppressed failure.
- D1 unsupported index boundaries and symlink, D2 dual indexes, D3 wiki metadata, D4 symlink sitemap, D5 slug normalization, D6 compressed Pagefind content and D7 docs/content-guide.md and docs/upgrade.md verified. Bundle uses parseFrontmatter, isPostRoutable, route slug and locale-qualified collision diagnostics. Additional 31 tests used a copy of packed integration with test-only exports appended. No consumer dependency edited.
- Firefly-Docs follow-up remains external for legacy field migration, visibility and case-sensitive bundle routes. No other repository changed.

## Required checks

- quality · completed · success
- Astro Check for Node.js 22 · completed · success
- Astro Build for Node.js 24 · completed · success
- Astro Build for Node.js 22 · completed · success
- audit · completed · success
- Astro Check for Node.js 24 · completed · success

## Execution notes

- Linux x64 glibc 2.43, Node 24.22.3, npm 11.19.1 and consumer pnpm 10.34.9. Fresh installs from starter with only theme spec removed before direct local tarball install. Repository pack built in git archive HEAD with hardlinked existing build dependencies. Clean consumer installs used no repository dependencies. Isolated registry stores. npm cache under /home. Prior fixture scripts adapted in scratch and rerun. No disk-blocked check.
- Nonblocking upstream peer warnings for Astro, markdown-satteri and expressive-code. Missing starter avatar and favicon use existing transparent subimages. The card itself renders post-specific content. No contract waiver needed.
- Initial cross fixture hit jsDelivr font fetch failure before control. Identical retry reached ATTACHMENT_PROTECTED_SOURCE. Astro dev detached, so preview helper exited early. Direct curl against its reported port returned 200 with BODY-hidden, then server stopped. Stale test ran separately.
- Initial archive security run lacked Git metadata. git init in scratch restored check-ignore context and 78/78 passed. Initial link script path corrected to check-doc-links.mjs. Initial audit looked for old internal ownerOf name, corrected to sourceBlocked. Initial exploratory >100 color cutoff was unsupported by contract. Nonblank and non-placeholder confirmed by decode, content inspection and exact pixel count.
- No inherited verdict. r5 re-adjudication FAIL preserved. No merge authorization. PR #127 HOLD and Stage-2 locked.

orca_session_id:bf8b180e-7d90-48b9-b20f-4060065ec17a · Codex gpt-6.3-astra high, session turn_context
/home/ian/workspace/l5-pkg-gate-scratch/gate-r6
