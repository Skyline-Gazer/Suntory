> **AUDIT DERIVATIVE — NOT THE ORIGINAL BYTES**  
> Source: `df107ea064aceacf48711b569a5d1315422f2ed7:receipts/wp-l5-i4e-round3-receipt.md`  
> Original SHA-256: `f88ee96882c4842b4e0836537635603660af5f8138e2c407878e6851d5cb2004`  
> Redaction: absolute user-home prefix replaced with `$HOME`; ephemeral probe roots collapsed.  
> Exact original bytes remain in the restricted source store and are not published.

# WP-L5-I4E round 3 remediation — contractor receipt

- **Gate:** `GATE-L5-I4E` (round 3, judged afresh)
- **Owner addendum:** `dispatch/owner-addendum-2026-12-14-i4e-round3.md` sha256 `cc135053b873a32657c33053fb1c4acd1d18f72ed6e6ab0f2071942f61ecd9f5`
- **Contract:** `dispatch/wp-l5-i4e-contract-v1.1.md` sha256 `31eb1f28df90df128c17d9fe10ea01fca95fc4984008b3f7dc3477f7ffb7f968`
- **Branch:** `feat/wp-l5-i4e-attachment-locale`
- **Base (allowlist):** `352e4388e5ee061baf090021f2416002f0d04023`
- **Last code commit:** `23629b83bb4455ab276a24d02bf058f7756103dd` (biome fix; follows `e9ddf002a` delta removal)
- **Start point (round 3):** `58143c5bff1af75c9fb725159de7516734bd87b5`

Resolve **final candidate SHA and tree** with `git rev-parse HEAD` and `git rev-parse HEAD^{tree}` on the pushed branch tip after this receipt commit.

## Round 3 changes

1. Removed `docs/wp-l5-i4e-contract-delta-v1.1.md` (not in §5 allowlist; frozen delta remains in continuity `dispatch/` only).
2. `node_modules/.bin/biome ci ./scripts` clean after formatting `scripts/attachment-containment.test.mjs` and `scripts/wp-l5-i4e-attachment-locale.test.mjs` (assertions unchanged).
3. Authoritative predicate 10 captures from a clean `352e4388e` worktree (`.scratch/i4e-red-352e`) with the post-biome regression test.
4. Predicate 1 publisher matrix and full-site `astro build` default-locale attachment byte comparison.

## Allowlist check (`git diff --name-only 352e4388e HEAD`)

**PASS.** Paths changed since base (17):

```
docs/content-guide.md
docs/wp-l5-i4e-contract.md
.github/workflows/build.yml
package.json
receipts/captures/i4e-baseline-probe-contractor.txt
receipts/captures/i4e-candidate-probe-contractor.txt
receipts/captures/wp-l5-i4e-green.txt
receipts/captures/wp-l5-i4e-packed-consumer.txt
receipts/captures/wp-l5-i4e-red.txt
receipts/wp-l5-i4e-contractor-receipt.json
receipts/wp-l5-i4e-round2-receipt.md
scripts/attachment-containment.test.mjs
scripts/content-publication-consistency.test.mjs
scripts/wp-l5-i4e-attachment-locale.test.mjs
src/integration/attachment-publisher.ts
src/lib/attachment-containment.ts
```

Plus round-3 capture files under `receipts/captures/*` after this commit. No path outside §5 (as corrected by dispatch delta adding `scripts/content-publication-consistency.test.mjs`).

`git diff --stat 23629b83b HEAD -- src/ scripts/ package.json .github/ docs/` — empty after last code commit (product tree unchanged by receipt-only work).

## Predicate 10 — authoritative vs supplementary

| Role | Capture | sha256 |
| --- | --- | --- |
| **Authoritative RED** | `receipts/captures/wp-l5-i4e-clean-red-352e4388e.txt` | `2f9aef0a051e96281c0ad40fac8b1bd2e96eafea99fd6836ffc27fa22734346b` |
| **Authoritative GREEN** | `receipts/captures/wp-l5-i4e-candidate-green.txt` | `d2e286c3454cd323d301018dfd481482e6b0d041545e0ceb367bf8c41c7f3804` |
| Supplementary (round 2 overlay RED) | `receipts/captures/wp-l5-i4e-red.txt` | (unchanged; baseline sources overlaid on candidate worktree) |
| Supplementary (round 2 overlay GREEN) | `receipts/captures/wp-l5-i4e-green.txt` | (unchanged) |

Authoritative captures were freshly executed with `node --import tsx --test scripts/wp-l5-i4e-attachment-locale.test.mjs` after the biome commit; RED at clean worktree `352e4388e` exit **1** (4 fail: S1,S3,S4,S5; S3 includes `ATTACHMENT_COLLISION` on baseline); GREEN at candidate exit **0** (6/6).

## Predicate 1

| Capture | sha256 |
| --- | --- |
| `receipts/captures/wp-l5-i4e-predicate1-matrix.txt` | `070e4f71b62ca15b9df2b5239d8785aaedb5e960d02efe2b33a0cbf097db45dd` |
| `receipts/captures/wp-l5-i4e-predicate1-astro-build.txt` | `4547c42bd9f12c2b1355075aa7b99a57fdc82513e364e0069b2dbade28179b58` |

**S2 (default locale):** baseline and candidate `posts/hello/photo.png` sha256 both `2ca17bde904793577abfe8f72f313a419e6a6e2012237e615ba70ce5af26c8be` — **match**.

**S1/S4:** candidate publishes no default-locale attachment output (non-default posts only).

**S3/S5 on baseline:** `ATTACHMENT_COLLISION` (no successful combined publish); candidate publishes locale-qualified destinations per contract.

**Astro build:** all 16 intersecting non-HTML paths under `dist/posts/` **IDENTICAL** byte-for-byte between baseline and candidate builds.

## Commands (round 3 session)

| Label | Command | Exit |
| --- | --- | --- |
| biome_ci | `node_modules/.bin/biome ci ./scripts` | 0 |
| attachment_suite | `node --import tsx --test scripts/attachment-containment.test.mjs` | 0 (31/31) |
| regression_green | `node --import tsx --test scripts/wp-l5-i4e-attachment-locale.test.mjs` | 0 (6/6) |
| regression_red_clean | same, cwd `.scratch/i4e-red-352e @ 352e4388e` with copied test | 1 |
| predicate1_matrix | `node --import tsx .scratch/i4e-predicate1-matrix.mjs <worktree>` | 0 |
| astro_build_baseline | `node_modules/.bin/astro build` in baseline worktree | 0 |
| astro_build_candidate | `node_modules/.bin/astro build` in candidate worktree | 0 |
| allowlist | `git diff --name-only 352e4388e HEAD` | 0 (manual §5 check PASS) |
| symlink_check | `find mizuchi/node_modules -type l -lname '*logperch*'` | 0 (no output) |

`pnpm` and installers were not used. `TMPDIR` was `$HOME/orca/workspaces/Suntory/logperch/.scratch/tmp`.

## Not re-run this round

Packed-consumer build (`receipts/captures/wp-l5-i4e-packed-consumer.txt` from round 2) — unchanged product behaviour for default-locale attachments; Gate may re-run independently.