# Isolated runtime qualification

Status: REVIEW · Created/Updated: 2026-12-05 · [Baselines and task](00_Project.md)

**D4_RUNTIME_ROUTING_NOT_VERIFIED** for a full deployed-daemon run through an independently scheduled nonproduction control plane. Actual component filesystem behavior was verified on exact source `49e38a0be816eccb2da9fe466aeda74e791cc410`.

2026-12-05 04:49–04:52 UTC. Go 1.26.9 compiled the checkout without source edits. Six upstream fixtures passed, zero skipped. An initial offline Go command failed before running tests because automatic toolchain selection expected checksum service access. Invoking the already downloaded and validated Go toolchain directly corrected it. Dependencies were acquired before execution. Bubblewrap used a private network and PID namespace, cleared the environment, exposed no production HOME or credentials, no Docker socket, and allowed writes only to fixture ext4 storage and bind-mounted private scratch. A local deterministic Claude shell stub spoke the protocol and could not reach any paid service. Test cleanup applied only to the disposable fixture namespace. Restricted raw traces and test logs were retained outside production and outside the Git report.

| Target | Result |
|---|---|
| Managed repository clone and linked worktree | `TestCreateWorktree` passed with actual Git writes under the fixture ext4 root. |
| Standalone clone (isolated Git metadata) | `TestCreateWorktreeWithIsolatedGitMetadata` passed with actual checkout. |
| Per-task temp and child inheritance | `TestRunTask_TaskTempBaseOverride` passed. strace shows mkdirat 0700 under the override. The launched stub received matching TMPDIR/TMP/TEMP and the test verified routine cleanup. |
| Invalid configured base | `TestRunTask_TaskTempBaseInvalidFailsStartup` passed. Actual mkdirat returned ENOENT for the configured path and task preparation failed. |
| Warm Claude temp and task-env overlay | `TestClaudeWarmPoolReuseStreamingAndTokenIsolation` passed. Actual mkdirat 0700 for Warm session and child temp under daemon TMPDIR, and eight successful renameat calls publishing .task-env temporary files to task-env.json. |
| Concurrent local Git worktrees | `TestPrepareLocalWorktreeConcurrentTasks` passed. Cross-runtime concurrent dispatch remains unverified. |
| Injected exhaustion | Injecting EDQUOT into the first renameat per traced thread produced the expected fixture exit 1 with `write warm claude task env overlay: replace task env overlay: ... disk quota exceeded`. The targeted rename was verified as injected. This covers the overlay startup failure, not every repository, task or harness failure branch or a real exhausted staging mount. |

Fixture source: [Warm Claude test](https://github.com/multica-ai/multica/blob/49e38a0be816eccb2da9fe466aeda74e791cc410/server/pkg/agent/warm_pool_test.go#L360), [daemon task test](https://github.com/multica-ai/multica/blob/49e38a0be816eccb2da9fe466aeda74e791cc410/server/internal/daemon/workdir_race_test.go#L403).

Remaining gate: register a staging-only instance of the deployed binary to a separate nonproduction control plane, use a local-only deterministic stub, dispatch two concurrent tasks with local fixture repositories, and observe full task completion, worktree/session linkage, evidence retention and failure behavior. Docker Engine is present. No dedicated control plane with an isolated identity was identified, and the official self-host stack's matching backend/frontend images were absent from the local image listing. Provisioning must demonstrably exclude inherited host credentials, production routes and inference egress. Existing authorization suffices for further non-destructive isolated testing once these prerequisites exist. Owner input is needed to provide staging identity and endpoints or designate a provisioning environment and budget if existing infrastructure cannot supply them.
