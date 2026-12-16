# WP #154 task 5.3 — I4 follow-up diagnostics

## Scope

- Work package: `#154` / `simplify-decouple-ci`, task 5.3, group `free-deepseek`.
- Assigned worktree verified at `HEAD=f8dd11bee79f8a2a87aec9aca1fedb129d07343e`, tree `1570e59c634be8f23089383ca351290141dff52d`.
- Runtime: Node `v24.22.3`, pnpm `12.23.0`.
- Only the two previously failed files were rerun in the isolated archive `/tmp/s154-i4/archive`. The four previously passing files were not rerun.
- Normal candidate mode was used with `WP_L5_I4D_BASELINE` unset. No baseline switches, product edits, rebuilds, installs, commits, remote actions, or successful-case replays were performed.

## First failures preserved

The original sandboxed I4C/I4D run is preserved unchanged at `/tmp/s154-i4/logs/i4c-i4d.log`, sha256 `148123614984891d03e5a6be8003547ccd914d78483b20259e39a1a5fc446bf2`.

- File-level result: 6 tests, 4 pass, 2 fail, 0 skipped, 0 todo.
- Failed files:
  - `scripts/wp-l5-i4c-fetch-dedup.test.mjs` (505 ms)
  - `tests/wp-l5-i4d-bilibili-build.test.mjs` (88,647 ms)
- The original reporter emitted only file-level failures and no nested assertion diagnostics.
- The earlier bounded report `/tmp/s154-i4/report.md` remains unchanged, sha256 `3d37e9374523ef1b408add0ba054f19321ef2d4494b9692e7130724617002646`.

## Escalated follow-up command

Normal scoped escalation was used outside the sandbox to permit the child-process spawns that were denied in the first run.

```bash
cd /tmp/s154-i4/archive
env -u WP_L5_I4D_BASELINE \
  TMPDIR=/tmp/s154-i4/tmp TMP=/tmp/s154-i4/tmp TEMP=/tmp/s154-i4/tmp \
  node --import tsx --test --test-reporter=spec \
  scripts/wp-l5-i4c-fetch-dedup.test.mjs \
  tests/wp-l5-i4d-bilibili-build.test.mjs \
  > /tmp/s154-i4/logs/follow-up-i4c-i4d.log 2>&1
```

Follow-up log sha256: `d7817e659831968f14a946e3f80da41e461ea4fc42b126f3bfa0f4b9d8acc180`.

## Outcome

- Exit: **0**.
- Reported: 8 tests, 8 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo, duration 90,823.94 ms.
- All eight targeted cases passed:
  - `C5: failed fetchWithDedup does not emit unhandledRejection`
  - `C5 negative: detached finally rejection can surface as unhandledRejection`
  - `D3: fail-http renders error panel without statistics cards`
  - `D3: fail-code renders error panel without statistics cards`
  - `D3: malformed success on page 1 rejects`
  - `D3: malformed success on page 2 rejects`
  - `D3: all seven locales define error copy`
  - `D3: successful empty list keeps normal empty state without error panel`

No genuine assertion failure was observed. The original file-level failures did not reproduce under scoped escalation, consistent with sandboxed child-process spawn denial (EPERM) rather than a product defect. There is no failing diagnostic or product cause to report.

## Isolation check

- The archive still contains the original 688 source files unchanged. The only additions remain nine generated `.astro` cache files under the isolated archive.
- The assigned worktree HEAD and tree are unchanged. Two modifications from parallel work (`.github/workflows/build.yml`, `scripts/node-runtime.test.mjs`) were already present before this follow-up and remained untouched.
- No product or source files were edited.
