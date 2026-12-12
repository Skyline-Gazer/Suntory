# GATE-L5-PKG independent revalidation · 12 December 2026 · round 4

**PASS for WP-L5-PKG (delta r2 / amended P-12 and P-13). All 14 predicates executed with passing evidence. PR #127 remains on HOLD.** No merge, publication, or deployment is authorized.

Independent Gate Owner `orca_session_id:4f95551a-7564-43f0-a4bf-08f00c19ac98` · Cursor Composer 2.5

| Item | Value |
| --- | --- |
| Contract SHA-256 | `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418` |
| Delta SHA-256 (in-tree) | `883ba11c691a29670e9f7b57e8622695645a12ad96f2b99000fbe5060f0099c3` |
| Baseline | `9c37b6258ca350638e06474e722e28f36b4157af` |
| Candidate | `7b216e8a431c7d76054b84134e8e5c3474acc5ff` |
| Tree | `6d1c8ecfcc19b1afa012ce2547964feed3d7faa5` |
| Independent tarball | `854ce211f199dc3f0fc4ba4ae49c36dd58c49c68211d4f86aefaf8e161d84860` · **302** members |
| Packed integration SHA-256 | `d9944190cd06bf1bee5b3cc83f41569a6eb0b1bfc7eea73f54557112bb711fda` |

## Eight focus checks (delta §3–§5)

| Focus | Result | Notes |
| --- | --- | --- |
| Legacy `private` | PASS | Packed npm+pnpm: plain, quoted, alias, tag, `false`, encryption keys fail closed with file+field diagnostics and zero bytes. |
| `devPrivatePreview` | PASS | `CONFIG_REMOVED_KEY` with draft migration; build succeeds; dev draft preview HTTP 200; no `preview.private`. |
| Route identity | PASS | Localized/nested/direct routes: page-relative `note.bin` at actual slug; no `posts/zh-cn` prefix. |
| Classification | PASS | `index.markdown` bundle absent; md/mdx bundles behave as bundles. |
| Visibility source | PASS | No `yaml-parser` shim in shipped integration; `protectedPost` from canonical frontmatter keys. |
| Draft preview | PASS | Dev: draft+attachments visible; prod: zero draft bytes (assert). `unlisted`/`noindex` surface rules in public fixture. |
| Retained controls | PASS | Containment negatives, encryption rejection, author tree unchanged, `package.json` `private: true`. |
| Contract delta in tree | PASS | Byte-identical to normative delta file. |

## Predicates P-01…P-14

| ID | Result | Primary evidence |
| --- | --- | --- |
| P-01 | PASS | 302-member pack + inventory/prohibited-path controls |
| P-02 | PASS | Exact exports; deep/legacy paths rejected (`headtests`, artifacts) |
| P-03 | PASS | No install-time scripts |
| P-04 | PASS | Adapter absent; negative dependency audits |
| P-05 | PASS | Clean npm consumer build (20 pages) |
| P-06 | PASS | Clean pnpm consumer build (20 pages) |
| P-07 | PASS | Starter site against packed tarball |
| P-08 | PASS | Author data tree unchanged |
| P-09 | PASS | Upgrade/rollback hash cycle (`upgrade.py`) |
| P-10 | PASS | Site root from decoy cwd; decoy config not read |
| P-11 | PASS | `BASE_URL=/blog/` surfaces (artifacts) |
| P-12 | PASS | Amended regressions: assert npm+pnpm + repo tests (50/50) |
| P-13 | PASS | Removed-key warn vs unknown fail; legacy `private` build error |
| P-14 | PASS | `check-asset-provenance.mjs` on tarball |

## Required CI on `7b216e8a`

| Check | Status | Conclusion |
| --- | --- | --- |
| quality | completed | success |
| audit | completed | success |
| Astro Check for Node.js 22 | completed | success |
| Astro Check for Node.js 24 | completed | success |
| Astro Build for Node.js 22 | completed | success |
| Astro Build for Node.js 24 | completed | success |

Advisory (non-blocking): CodeRabbit, Sourcery, Devin Review, Vercel Preview Comments — success on same head.

## Limitations

- `/tmp` quota **THRESHOLD_QUOTA_CRITICAL** at dispatch; all gate data under `/home/ian/workspace/l5-pkg-gate-scratch/gate-r4`.
- Independent tarball digest differs from contractor receipt tarball only in Rolldown comment paths inside `dist/integration/index.js` (non-comment diff vs contractor pack: **empty**).
- pnpm consumer required lock integrity update for the independently packed tarball while retaining optional `@takumi-rs/core-linux-x64-gnu` entries from the gate-r3 template.

Receipt (machine-readable): `/home/ian/workspace/suntory-continuity/receipts/wp-l5-pkg-gate-receipt-2026-12-12-r4.json`  
Evidence root: `/home/ian/workspace/l5-pkg-gate-scratch/gate-r4`