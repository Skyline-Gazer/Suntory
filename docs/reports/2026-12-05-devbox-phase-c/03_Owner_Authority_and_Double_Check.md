# Authority and independent dispatch double-check
Recorded from explicit Owner message 2026-12-05 SGT, not signed GitHub approval. C01–C06 all approved with C06 explicitly deferred/LOCKED. Production Multica unauthorized changes, actual deletion, product code changes, and PR merge remain LOCKED. No other release implied.

## Source readback and dispatch corrections
Read from Phase B delivery 9da7dda0ee0ba1ae57eda5e10ec5ef9ed4fe4ef2: 00/02/03/04/05/06 reports, VERSION.json, manifest, bin/devbox-disk-check, config/config.toml, lib/devbox/{devbox_disk_check,disk_probe,policy,devbox_install,devbox_clean}.py. GitHub compare shows 39 additions, no pre-existing file changes. Agent's 33 tests, local hashes and offline archive checks not independently reproduced by dispatch author.
- R01: disk probe O_CREAT/O_EXCL writes then unlinks; policy.ensure_dirs and disk.log write; not strictly read-only. Narrow non-destructive telemetry allowance only.
- R02: notify bool alone not alert delivery. Validate actual configured route; no invented push.
- R03: report states timer 09:00/21:00, not realtime. Five-minute cadence is dispatch recommendation within C02, contingent on safe actual unit/alert tests.
- R04: query_usrquota returns supported false and quota_pct 0 on error; classify_probe_status only degrades if write_probe.quota_required, not set by probe_writability. Distinguish unknown and actual zero; also avoid calling threshold EDQUOT an actual errno. Hardcoded quotactl_fd syscall number/libc assumption and silently swallowed probe unlink error require targeted hardening.
- R05: report says PATH shim not deployable; D2 absolute binary/env-i bypass remains. Explicit entrypoint only.
- R06: native GC and DevBox cleanup different; production GC state readback only, staging GC off only. No native daemon changes.
- R07: reported local 923da07e vs frozen GitHub Node/pnpm difference; current readback required, no reset.
- R08: devbox_install.cmd_install has shutil.rmtree(node_modules) on backend mismatch + --reinstall; enforce fail-closed limit.
- R09: devbox_clean.main dispatches parsed command to args.func; apply/finalize/prune/tmp-clean can mutate, plan can generate execution token, archive writes. Enforce guard at actual CLI and verify no mutation for allowed commands, not only wrapper.
- R10: shared policy/imports and entrypoint relative layout make parallel host writes unsafe; C4 single writer, combined review and rollback.
- R11: staging can register/control production or spend subscription quota if credentials inherited; local isolated control plane, no paid calls, real runtime qualification only with evidence.
- R12: rollback cannot rely on forbidden deletion; versioned release + restore/pointer revert, no broad cleanup.

Decisions made by dispatch author: independent branch rooted at Phase B evidence, single-writer rollout C1→C2→C3, C5 non-gating, five-minute timer proposal, per-component release receipts and bounded same-defect escalation. These are implementation constraints within the approved limited deployment; not authority for any other host operation. No existing workflow migration, product task dispatch, PR merge, or production deployment performed by dispatch author.
