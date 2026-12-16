# #154 WP-SIMPLIFY-DECOUPLE-CI — browser config summary

## Scope

- File: `playwright.config.ts` (task 4.2).
- Single explicit mode variable: `SUNTORY_PLAYWRIGHT_MODE`.
- Unset: existing 60-case default unchanged, including projects, retry behavior, use options, and preview server.
- `routine`: 60 defaults + 5 R8 = 65 cases.
- `qualifying`: 60 defaults + 5 R8 + 6 I4C = 71 cases.
- Explicitly set empty or unknown values fail configuration validation instead of falling back to the 60-case default.
- Both opt-in modes use `retries: 0`, `channel: "chromium"`, `screenshot: "only-on-failure"`, `trace: "retain-on-failure"`, and one shared preview server.

## Verification

- `--list` only; no browser execution or replay.
- Default `--list`: 60 tests in 8 files; byte-identical to the pre-change baseline and archived `default.list` from commit `95833755181f9b02902592523b7da69cb5254d51`.
- Routine `--list`: 65 tests in 9 files; exact match to archived `union.list` from `95833755181f9b02902592523b7da69cb5254d51` with the 6 I4C cases removed.
- Qualifying `--list`: 71 tests in 11 files; exact match to archived `union.list` from `95833755181f9b02902592523b7da69cb5254d51`.
- Guard `--list`: empty (`SUNTORY_PLAYWRIGHT_MODE=`) and invalid (`SUNTORY_PLAYWRIGHT_MODE=invalid`) values both exit 1 with the mode validation error and no test listing; unset remains the exact 60-case default.
- Normalized qualifying IDs: 71 cases, 71 unique; exact match to archived `browser-results.json` (37 features, 2 I4A, 21 I4B, 5 R8, 6 I4C).
- Resolved config check: opt-in modes expose `channel: "chromium"` and `retries: 0`; default keeps prior retry behavior (0 local, 1 in CI) and no explicit channel.
- `biome check playwright.config.ts` and `git diff --check` pass.

## Evidence

- Commit `95833755181f9b02902592523b7da69cb5254d51`: `docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/browser-results.json`, `default.list`, and `union.list`.
- Prior parity config behavior was reused from the Apply evidence; no new browser run was performed.

## Limitations

- Browser execution, flake detection, and report/trace output were not re-run, per the `--list` only constraint; parity relies on the archived 71-case browser evidence.
- Only `playwright.config.ts` was edited for this task.
