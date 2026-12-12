# WP-L5-PKG remediation runtime override — record and availability result (2026-12-12)

This record is external coordination metadata. It does not modify the frozen contract bytes
(sha256 `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418`), the acceptance
predicates, or any receipt.

## 1. Owner decision (verbatim excerpt)

> **AUTHORIZED. Execute immediately.**
> …
> For this remediation and independent acceptance cycle, Owner explicitly supersedes the previous
> Cursor / Composer runtime assignment.
> - Runtime: OpenAI Codex
> - Model: `gpt-6.3-astra`
> - Reasoning effort: High, where supported
> - Applies to Contractor, implementation Subagents and Independent Gate Owner.
> - GC may retain its existing orchestration runtime.
> …
> No silent model fallback, Cursor substitution, additional paid API usage, purchased credits or
> custom orchestration adapters.
>
> If the requested model cannot be used, fail closed and report the exact blocker.

## 2. Discovery (performed before any dispatch)

| Item | Observed value | Command |
|---|---|---|
| Codex executable | `/home/linuxbrew/.linuxbrew/bin/codex` | `command -v codex` |
| Codex version | `codex-cli 0.174.0` | `codex --version` |
| Install method | Homebrew Cask package, `0.174.0` | `codex doctor` |
| Authentication mode | `Logged in using ChatGPT` | `codex login status` |
| Configured default effort | `model_reasoning_effort = "low"` | `~/.codex/config.toml` |
| API-key env | `OPENAI_API_KEY` unset, `CODEX_API_KEY` unset | shell check (values not printed) |
| Orca integration | `codex` is an available `worker-start --agent`; it launches this same CLI and auth home | `orca orchestration worker-start --help` |

## 3. Model availability probe (intended authenticated session)

Two clean non-interactive probes, `stdin` closed, read-only sandbox, high effort:

```
codex exec -m gpt-6.3-astra -c 'model_reasoning_effort="high"' -c 'approval_policy="never"' \
  -s read-only --skip-git-repo-check --json \
  'Reply with exactly PROBE_OK and nothing else.' </dev/null
```

Both exited `1`. Execution metadata (event stream, not agent self-report):

```
{"type":"item.completed","item":{"id":"item_2","type":"error","message":"Model metadata for `gpt-6.3-astra` not found. Defaulting to fallback metadata; this can degrade performance and cause issues."}}
{"type":"error","message":"The 'gpt-6.3-astra' model is not supported when using Codex with a ChatGPT account."}
{"type":"turn.failed","error":{"message":"The 'gpt-6.3-astra' model is not supported when using Codex with a ChatGPT account."}}
```

`codex_models_manager` also logged `failed to refresh available models: request timed out`; the
account-type rejection is the definitive, repeated error and is independent of that refresh.

## 4. Result

**BLOCKED — the requested runtime/model cannot be used in this environment.** `gpt-6.3-astra` is
rejected by the provider for a ChatGPT-authenticated Codex session. No API-key authentication is
configured, and switching to one would be additional paid API usage, which the Owner prohibited
without explicit authorization.

No fallback was performed: no Cursor substitution, no other model, no purchased credits, no custom
adapter. The remediation was not dispatched.

## 5. Session and workspace state

- Original Contractor `dispatch:ctx_ac02011383bb`: finished.
- Original Gate Owner `dispatch:ctx_54dca3a5403e`: finished.
- Cursor remediation `dispatch:ctx_6014ce65300f` (started before this override arrived): stopped;
  no commits or working-tree changes were made.
- Worktree `/home/ian/workspace/suntory-worktrees/l5-pkg`: clean at
  `19793cd0ada19a8b1e9d1aae8ef9b3fe8f618b91`, tree `8f2cd208fe7dc60654cc6ee61c403b023862a6de`.
- No live worker on `l5-pkg` or `l5-pkg-gate`.

## 6. Already completed from the same Owner instruction

The pending append-only archive corrections are complete and remotely verified: `audit-and-analysis`
at `813c79401e4a0b7049063ea81ea2f5967f7404e5`; verification report archived and referenced;
`INTEGRATED_ON_DEV` documented in the Master Index status vocabulary; WP and gate rows record the two
blocking findings; original PASS receipt preserved byte-identically; tag
`archive/wp-l5-pkg/tip-2026-12-12` unchanged at candidate `19793cd0a`.

## 7. What is required to proceed

One of:

1. an explicitly Owner-authorized Codex model available under the existing ChatGPT-authenticated
   session (name it; no silent selection), or
2. explicit Owner authorization for API-key authentication and its paid usage, if a key is to be
   configured, or
3. a different Owner decision for this remediation cycle.

Until then the remediation cycle is fail-closed and PR #127 remains on HOLD.

## 8. Re-preflight after Owner manual upgrade — PASSED (2026-12-12T09:27Z)

The Owner upgraded the Codex CLI and instructed an immediate repeat of the preflight.

| Item | Observed value | Command |
|---|---|---|
| Orca's Codex (first `PATH` entry) | `/home/linuxbrew/.linuxbrew/bin/codex`, `codex-cli 0.177.3` (Homebrew cask `0.177.3`) | `which -a codex`; `codex --version`; `brew list --cask --versions codex` |
| Other binaries on `PATH` | `/usr/bin/codex` and `/bin/codex`, `codex-cli 0.166.0` (not first on `PATH`) | per-binary `--version` |
| Authentication | `Logged in using ChatGPT` | `codex login status` |
| Probe | exit `0`, output `PROBE_OK`, `turn.completed` | `codex exec -m gpt-6.3-astra -c 'model_reasoning_effort="high"' -c 'approval_policy="never"' -s read-only --skip-git-repo-check --json ... </dev/null` |
| Effective model (execution metadata) | `"model":"gpt-6.3-astra"` ×7; `"effort":"high"`; `"reasoning_effort":"high"` | Codex session rollout `rollout-2026-12-12T17-27-04-01a26993-….jsonl` |
| Model-metadata warning | absent on 0.177.3 (present on 0.174.0) | event stream |

Preflight passed. The remediation cycle resumes under Codex `gpt-6.3-astra` at High effort, in fresh Contractor
and Independent Gate Owner sessions, with no fallback. PR #127 remains on HOLD.
