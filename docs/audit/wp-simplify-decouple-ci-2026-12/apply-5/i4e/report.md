# WP #154 task 5.3 — fresh I4E candidate-bound evidence

## Scope and identity

- Work package: `#154` / `WP-SIMPLIFY-DECOUPLE-CI`, task `5.3` follow-up for I4E.
- Owner disposition: narrow task-5.3 reconciliation at `079d410b2a2490d67d0b6174ba64cc4eeff396b0` (`docs/audit/wp-simplify-decouple-ci-2026-12/apply-4/i4/gate-owner.md`). No repeat approval requested.
- Assigned source worktree read-only at `300b08f147da1848eef3e969a14713360a092f17`, tree `cbc117c6250d320cbdde3a002b1afd57be467c36`.
- Candidate archive: `300b08f147da1848eef3e969a14713360a092f17`, tree `cbc117c6250d320cbdde3a002b1afd57be467c36`, archive SHA-256 `98cd68cd9ab1bbe6dd6ba64e12ab1bf205b317f861346e30d9f94fabc85f942d`.
- Baseline archive: `352e4388e5ee061baf090021f2416002f0d04023`, tree `4048854eab0fed325cc4780b0ee11f4472f36459`, archive SHA-256 `6df08c7315220ab50c208e203ff334ac822bbc7540d735b63b6d6bf0fa36adde`.
- Node `v24.22.3`, pnpm `12.23.0`. Three unrelated uncommitted experiments in the source worktree remained untouched and were absent from the clean candidate archive.
- No production build, packed-consumer build, full suite, hosted run, activation, cutover, commit, remote write, or historical RED/GREEN replay was performed.

## Isolation and capacity

- All work ran in `$HOME/workspace/tmp/s154-5-i4e` with `TMPDIR` inside that scratch.
- Candidate and baseline dependencies were installed separately with frozen lockfiles, private stores, copied package import, and isolated `HOME`/XDG directories. No pnpm command ran in the product worktree.
- The 2,390 candidate and 2,387 baseline `node_modules` symlinks all resolve inside the scratch. Zero escaped symlinks. No product `node_modules` symlink points into scratch.
- Shared product dependency and cache metadata mtimes were unchanged before and after. The worktree still contains only the three pre-existing uncommitted experiment files.
- Capacity: `/` had 51 GiB available before and 46 GiB available after both frozen installs (`evidence/state-before.txt`, `evidence/state-after.txt`).

## Historical identity and disposition

- Historical round-2 PASS at unreachable local commit `f083146e1bd86bf6eed0d8b3a7ebd5d6d6bc9c84` for candidate `58143c5bff1af75c9fb725159de7516734bd87b5`, tree `7b59c9fe57cf2acd8b395fd982c85660807950b7`, is preserved as a historical fact only. It was not inherited as current proof.
- Literal I4E §1/A3/§8 remains **BLOCKED** because the contract-bound originals are absent from the tree and local Git history:
  - `receipts/captures/i4e-baseline-352e4388e.txt`, expected SHA-256 `23811e478e51380d4721eafb971a710d737b39e224e6271662d93f0a3730dcd7`.
  - `scratch/i4e-baseline-probe.mjs`, expected SHA-256 `46f7f5b1226e5e103d75d1f2e4b53e38df2ad22bc58e59f1bb503e5f67e2c700`.
- The committed `receipts/wp-l5-i4e-contractor-receipt.json` retains stale digests for the contract, RED, and GREEN captures. It is rejected as current evidence and left unchanged.
- Historical captures were referenced by hash only and not replayed. Active contract SHA-256 is `31eb1f28df90df128c17d9fe10ea01fca95fc4984008b3f7dc3477f7ffb7f968`. Reference hashes are recorded in `evidence/historical-reference-hashes.txt`.
- Packed-consumer evidence is delegated elsewhere. No current packed-consumer PASS is claimed.

## Fresh fixture method and outputs

- Probe: `probes/i4e-current-probe.mjs`, SHA-256 `2adc07dc1edb16c0858c10ac5da5f926996097bb7b3a49dea35a68c7526e97e5`.
- Independent comparator: `probes/i4e-compare-evidence.mjs`, SHA-256 `2cc00b5bcd45aba267920772145241eeef92dd0ee6f82f3589504cb153ca789b`.
- All scenarios call the real `publishBundleAttachments` function in the clean candidate or baseline archive. No hand-built `BundleAttachmentEntry` objects are used. Fixtures use real bundle directories, frontmatter, declared slugs, locales, and symlinks.
- Candidate and baseline captures: `evidence/candidate.json`, `evidence/baseline.json`. Independent verification: `evidence/verification.json` with **20/20 checks passed**.
- Artifact digests were recomputed from files on disk. Candidate has 15 recorded artifacts, baseline has 11. Zero missing, zero mismatched, zero unrecorded artifacts.
- Candidate and baseline captures each report 18 scenarios. Every scenario invariant and all 11 lexical reference controls passed in both captures.

| Scenario | Candidate result | Baseline result |
| --- | --- | --- |
| S1 non-default `zh-CN` | `zh-cn/posts/hello/photo.png` bytes `PNG-ZH` | `posts/hello/photo.png` bytes `PNG-ZH` (unprefixed defect) |
| S2 default `en` | `posts/hello/a.bin`, `b.bin`, `photo.png` | Identical destinations and bytes |
| S2 nested default `en` | `posts/hello/img/deep/photo.png`, `img/other.png` | Identical destinations and bytes |
| S3 same slug, two locales | `posts/hello/photo.png` bytes `EN`; `zh-cn/posts/hello/photo.png` bytes `ZH`; 2 bundles | `ATTACHMENT_COLLISION`, zero output |
| S4 nested non-default | `zh-cn/posts/hello/img/deep/photo.png` bytes `PNG-NESTED` | `posts/hello/img/deep/photo.png` (unprefixed defect) |
| S5 default `zh-CN` | `posts/hello/photo.png` bytes `ZH-DEFAULT`; `en/posts/hello/photo.png` bytes `EN-PREFIXED`; 2 bundles | `ATTACHMENT_COLLISION`, zero output |
| S3 negative same-locale | `ATTACHMENT_COLLISION`, zero output | `ATTACHMENT_COLLISION`, zero output |
| Eligibility exclusions | 5 protected/draft bundles excluded, public `posts/public/ok.png` bytes `OK` | Same |
| Contained symlink | `posts/linked/link.png` bytes `REAL` | Same |
| Symlink escape | `ATTACHMENT_SYMLINK_ESCAPE`, external file intact, zero output | Same |
| Protected source reference | `ATTACHMENT_PROTECTED_SOURCE`, zero output | Same |
| Dangling symlink | `ATTACHMENT_MISSING`, zero output | Same |
| Output collision | `ATTACHMENT_OUTPUT_COLLISION`; partial `a.png` removed; pre-existing `b.png` intact | Same |
| Case / NFC / file-directory collisions | `ATTACHMENT_COLLISION`, zero output | Same |
| Nested Markdown / unloaded boundary | Only eligible attachment published; Markdown and boundary subtree excluded | Same |
| Lexical escape controls | 11/11 expected codes, literal percent allowed | Same |

Default-locale byte equality details:

- `S2_default_en`: both sides produced `posts/hello/a.bin` (`559aead08264d5795d3909718cdd05abd49572e84fe55590eef31a88a08fdffd`), `posts/hello/b.bin` (`df7e70e5021544f4834bbee64a9e3789febc4be81470df629cad6ddb03320a5c`), and `posts/hello/photo.png` (`2ca17bde904793577abfe8f72f313a419e6a6e2012237e615ba70ce5af26c8be`). Deduplicated arrays were empty.
- `S2_nested_default_en`: both sides produced `posts/hello/img/deep/photo.png` (`5a2c38358f3b43f103444862bbfa31f00f00b698d921f07345b45414a1c98a3e`) and `posts/hello/img/other.png` (`99ee788e3a96ee8d608f769d6ade3489a37d9ceeaae0803ca458cef761fe83cb`). Deduplicated arrays were empty.
- S2 `photo.png` digest `2ca17bde...` also matches the digest recorded in the historical predicate-1 matrix. The current value was independently recomputed from the fresh artifact file.

## Acceptance predicate preservation

| # | Predicate | Current disposition |
| --- | --- | --- |
| 1 | Default-locale attachment publication remains conformant | **PASS at targeted publisher fixture level.** Byte-for-byte S2 and S2-nested equality verified against the actual `352e4388e` archive. Real Astro build comparison was not run under this bounded assignment. |
| 2 | Non-default attachments physically published under their owning route | **PARTIAL.** Fresh real-publisher output places `zh-CN` attachments under `zh-cn/posts/hello/`. Real build page-directory equality was not run, so the full contract evidence standard remains **UNVERIFIED**. |
| 3 | Generated relative links and images resolve to intended bytes | **NOT RUN.** Requires built HTML and page URL resolution. No production build was performed. |
| 4 | Supported same-slug/same-filename combinations do not mix | **PASS at real-publisher fixture level.** S3 candidate produced distinct `EN` and `ZH` files. Baseline produced `ATTACHMENT_COLLISION`. |
| 5 | Prohibited same-locale collisions remain rejected | **PASS.** S3-negative plus case-only, NFC/NFD, and file-versus-directory collision controls all failed closed with `ATTACHMENT_COLLISION` and zero output in both archives. |
| 6 | Root and non-root base-path deployments work | **NOT RUN.** Requires two real builds, including `BASE_URL=/blog/`. Publisher destinations are output-relative in the fresh fixtures, but this does not substitute for the build evidence. |
| 7 | Configurable default-locale behavior remains correct | **PASS at real-publisher fixture level.** S5 with `defaultLocale: zh-CN` published `zh-CN` unprefixed and `en` prefixed in the candidate. Baseline collided. Real build was not run. |
| 8 | Visibility, eligibility, exclusion, and path-safety remain intact | **PARTIAL PASS.** Targeted fresh controls covered private, password, passwordHint, encrypted, draft, protected-source references, symlink escape, contained symlink, missing/dangling files, output collision cleanup, and lexical escapes. Existing security/publication suites were not run under the no-full-suite bound. |
| 9 | Supported nested attachment paths remain functional | **PASS at real-publisher fixture level.** S4 published `zh-cn/posts/hello/img/deep/photo.png` with correct bytes; S2-nested matched baseline. HTML resolution was not run. |
| 10 | Actual defective baseline RED and corrected candidate GREEN | **BLOCKED for literal §1 identity.** Historical RED/GREEN captures are preserved by reference only and were not replayed. The fresh candidate-versus-baseline fixture probe is separate comparison evidence and does not cure the missing §1 originals or stale contractor receipt. |
| 11 | Applicable existing regression suites pass | **NOT RUN.** The bounded assignment prohibited a full suite. The named existing suites and their counts were not re-executed here. |

Packed-consumer verification: delegated elsewhere and **NOT CLAIMED** here.

## A1–A4 disposition

- **A1 — real publisher enumeration:** **PASS for fresh evidence.** Every fixture scenario calls `publishBundleAttachments`. Bundle counts confirm real enumeration: 1 for S1/S2/S2-nested/S4/eligibility/contained-symlink/nested-Markdown/unloaded-boundary, and 2 for candidate S3/S5.
- **A2 — production-shaped inputs:** **PASS for fresh evidence.** Fixtures use real bundle directories and frontmatter. No fresh fixture supplies `qualifiedId === routeSlug`. The historical test-only legacy fixtures remain unchanged and preserve the prior Gate adjudication.
- **A3 — on-disk digests and committed captures:** **PARTIAL / BLOCKED.** Fresh artifact digests are computed from disk and independently verified. The missing §1 originals and stale contractor JSON remain unresolved, so literal A3/§8 remains **BLOCKED**.
- **A4 — no mocked path construction or inherited verdicts:** **PASS for fresh evidence.** Actual source archives and filesystem outputs were executed. No historical verdict was inherited.

## Evidence paths

- `$HOME/workspace/tmp/s154-5-i4e/report.md`
- `$HOME/workspace/tmp/s154-5-i4e/commands.md`
- `$HOME/workspace/tmp/s154-5-i4e/manifest.sha256`
- `$HOME/workspace/tmp/s154-5-i4e/evidence/candidate.json`
- `$HOME/workspace/tmp/s154-5-i4e/evidence/baseline.json`
- `$HOME/workspace/tmp/s154-5-i4e/evidence/verification.json`
- `$HOME/workspace/tmp/s154-5-i4e/evidence/artifacts/candidate/`
- `$HOME/workspace/tmp/s154-5-i4e/evidence/artifacts/baseline/`
- `$HOME/workspace/tmp/s154-5-i4e/evidence/state-before.txt`
- `$HOME/workspace/tmp/s154-5-i4e/evidence/state-after.txt`
- `$HOME/workspace/tmp/s154-5-i4e/evidence/isolation-check.json`
- `$HOME/workspace/tmp/s154-5-i4e/evidence/archive-hashes.txt`
- `$HOME/workspace/tmp/s154-5-i4e/evidence/source-hashes.txt`
- `$HOME/workspace/tmp/s154-5-i4e/evidence/historical-reference-hashes.txt`
- `$HOME/workspace/tmp/s154-5-i4e/probes/i4e-current-probe.mjs`
- `$HOME/workspace/tmp/s154-5-i4e/probes/i4e-compare-evidence.mjs`
- `$HOME/workspace/tmp/s154-5-i4e/logs/probe-candidate.log`
- `$HOME/workspace/tmp/s154-5-i4e/logs/probe-baseline.log`
