# #154 Task 4.3 private-rejection predicate

## Isolated candidate archive

- Commit: `ce382607999c948cb463cfff64ca15de17ebc860`
- Tree: `07fe227359a86a40a09bb64f7a78b82ae14d57b5`
- Isolated path: `/tmp/suntory-154-r8-stage/private`
- Archive tarball: `/tmp/suntory-154-r8-stage/private-ce382607.tar`
- Archive SHA-256: `42c0fa682dfb3865e66f9d4a086c76a50c8e940d783b5f11e8ae90f582e12b00`
- Extraction: `git archive ce382607` into `/tmp/suntory-154-r8-stage/private`, plus `node_modules` symlink to `$IMPLEMENTATION/node_modules`.
- Archived `scripts/r8-private.test.mjs` and `src/collections.ts` hashes match the commit blobs.

## Required isolated test

```bash
cd /tmp/suntory-154-r8-stage/private
TMPDIR=/tmp/suntory-154-r8-stage/private \
  node --import tsx --test scripts/r8-private.test.mjs
```

- Exit: `0`
- Tests: 1 passed, 0 failed, 0 skipped, 0 cancelled.
- Test: `R8.7 legacy private fails an isolated Astro build before rendering`
- Log: `/tmp/suntory-154-r8-stage/private-test.log`

## Diagnostic and separate rejected build

The test creates a fresh temporary root, spawns a separate `astro build` process there, and asserts both a nonzero exit and the diagnostic `/Legacy field "private" was removed/`.

Raw diagnostic verification from the same isolated fixture produced:

```text
rejected_build_status=1
rejected_build_cwd=/tmp/suntory-154-r8-stage/private/r8-private-verify-btG7l3
diagnostic=private: Legacy field "private" was removed. Replace it with "draft: true" to keep this article unpublished.
dist_created=false
archive_root_dist=absent
leftover_temp_dirs=0
```

Qualifying isolated builds: 2 rejected Astro builds (1 inside the passing test, 1 for the raw diagnostic capture). No root build was run.

## Gaps and limitations

- Only the private-rejection predicate of task 4.3 was executed. Single-build binding, dist inventory, Pagefind, discovery, locale, disabled-feature, hidden/eligible/quarantine/security/broken-navigation controls, fingerprint pre-check, ICR-OD-08=C, OUT-0425/0426 fallback, `SUNTORY_BUILD_INSTANT`, registered debt, and telemetry/enforcement boundaries remain uncovered by this run.
- No historical replay, worktree test execution, remote/CI/integration evidence, contract activation, cutover, commit, or task-checkbox update was performed.
- Sandboxed attempts were non-qualifying: one `node --test` run collapsed to a file-level failure, and one diagnostic capture exited before schema validation. The qualifying runs used scoped escalation with normal process isolation. No test or assertion was modified or suppressed.
