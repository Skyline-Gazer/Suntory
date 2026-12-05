# B2 runtime and fault results

Status: REVIEW · Created/Updated: 2026-12-05 · Project: Suntory #28 · Exact source: `49e38a0be816eccb2da9fe466aeda74e791cc410`

| Test | Status | Evidence |
|---|---|---|
| ST-01 | PARTIAL | Native backend ready with migrations and pinned provenance. Complete identity, egress and budget proof missing. |
| ST-02 | NOT_VERIFIED | No native test assignments or concurrent task completions. Accepted component worktree concurrency does not establish scheduling overlap. |
| ST-03 | NOT_VERIFIED | Accepted component tests made actual clone and linked-worktree writes. Managed-root precedence and registration compatibility through native dispatch remain open. |
| ST-04 | NOT_VERIFIED | Accepted fixture traced Warm temp, stub reuse and atomic overlay publication. Fresh fault probe reached a real Warm overlay write. Full native stage remains open. |
| ST-05 | NOT_VERIFIED | Accepted component fixture verified actual per-task 0700 path, child TMPDIR/TMP/TEMP inheritance and invalid-root failure. Native injection and scheduling remain open. |
| ST-06 | PARTIAL; E2E NOT_VERIFIED | Real isolated component ENOSPC. Native staged-task exhaustion, task/lock cleanup and real EDQUOT at staging scope remain unverified. |
| ST-07 | NOT_VERIFIED | Native completion/cancellation/failure retention and staging-only restart/rollback were not observed. |
| ST-08 | PARTIAL | Production fingerprint and local counts read back. Zero paid calls. Inherited stack peak and full-service DNS/runtime egress remain unverified. |

The accepted exact-source `agent.test` artifact SHA-256 `d99eb33faff3b0301459016e759c8117df53047cd9975b600e3f3c47a793e859` was reused without build or dependency download. A capability probe filled exactly 1,048,576 B and got kernel errno 28, then confirmed errno 101 on a TEST-NET connection from the private namespace. For the Warm test, a namespace-local mount was prefilled with 255 × 4,096 B and passed as TMPDIR to the existing deterministic stub fixture. `TestClaudeWarmPoolReuseStreamingAndTokenIsolation` exited 1 as expected. The trace recorded a successful 0600 overlay temporary open, `write = -1 ENOSPC`, overlay unlink and eventual Warm directory removal. No host /tmp fallback at that call site. The private mount was independent of the host tmpfs quota. This is separate from the accepted injected EDQUOT and from native dispatch.

[Accepted fixture evidence](https://github.com/Skyline-Gazer/Suntory/tree/b7f95cc09de3cda12eb463216222756bd04e877a/docs/reports/2026-12-05-devbox-phase-d-preparation/06_Isolated_Runtime_Qualification.md) · [Private trace digests](evidence-index.tsv)
