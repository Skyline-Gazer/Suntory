# D0 baseline and capacity ledger

Status: REVIEW · Created/Updated: 2026-12-05 · Baseline: `49e38a0be816eccb2da9fe466aeda74e791cc410` · Project: Suntory #28

Terminal, user filesystem, Git and Docker Engine access verified on DevBox. The product worktree was already dirty at `923da07e4b897c3b0040c3647809bf9b6f302f09`. Documentation work used an independent Git checkout on verified ext4 (mount ID 42, device 2050), with mode-0700 scratch and a process-local TMPDIR. Host tmpfs mount ID 52 remained subject to `usrquota`. No archives or builds ran under host /tmp.

| Metric | Kernel / host sample at 06:04:10 UTC |
|---|---:|
| UID 1000 tmpfs space used / hard and soft limits | 13,459,783,680 / 13,459,786,752 B |
| UID 1000 tmpfs block headroom | 3,072 B |
| UID 1000 inodes in use / hard and soft limit | 652,466 / 0 (uncapped) |
| tmpfs available bytes / inodes | 3,364,945,920 / 136,173 |
| ext4 total / available | 126,493,868,032 / 32,660,201,472 B |
| ext4 free inodes | 5,436,973 |
| RAM available / swap used / swap free | 21,182,234,624 / 6,396,563,456 / 2,193,367,040 B |

Probe: released Python `query_usrquota` (kernel `quotactl_fd`) and `statvfs_usage`, exit 0. Earlier Disk Check reported exit 12 (critical) with 7,168 B user headroom. Those points measure host drift. Docker default context exposed 3 images (991.8 MB), 2 containers (36.86 kB writable layers), 3 named volumes (935.6 MB), and 9 cache records (1.748 GB) via `docker system df`. These are Docker inventory figures and exclude bind-mounted database and uploads. The Docker root is ext4, with the containerd overlayfs snapshotter. Bubblewrap unshared network and PID successfully. Direct root-mapped `unshare` failed at UID-map setup (exit 1).

Phase C source-manifest readback matched 35/35 release files. The installed C1/C2/C3 wrappers and both C1 units matched the separate deployment receipt. The old backup passed 11/11 against its retained checksum manifest. V6 Git object `6fed38bcc626925ab3c058d08645807fc9b3e8b5` and original tarball and bundle were unavailable for this readback. Frozen dispatch and preparation bytes matched their Git objects (6/6 and 12/12). The digest aggregates in the [index](evidence-index.tsv) cover SHA-256 rows computed here. A separate publisher checksum file for these report directories was unavailable.

Production readback reported Multica 0.14.1, default profile, PID 14089, start ticks 79756872 and exact revision above. Executable SHA-256 `9f5cfa3d241f27335460fb0b9114c558de00dbea1a6ca9864d822e11188005e5`, config `734e2908d2fef26c8bf0203c298590f1e941a0e1aa4f14151b2b12f875f7099d`, and DevBox policy `dd3d01a578e66bfb1805981f5bf6a5772428da2e3b4d54791e21d2b481aa6425` matched accepted evidence. Native status showed zero active, running and resource-wait tasks, and zero pending or failed terminal reports at the sample. These are local observations without a queue drain. There were 37 registered worktrees, 8 under 7 tmpfs top-level roots. C1 timer active, with no observed drop-ins.

| Reservation | Amount | Release decision |
|---|---:|---|
| ext4 production floor | 12,884,901,888 B | Frozen minimum retained. Sample margin above floor 19,775,299,584 B before new reservations. No credit for potential A recovery. |
| A read-only survey, metadata and disposable proof | 64 MiB planning allowance | Serial disk work, low-priority traversals. Review checkout, evidence and private scratch measured 34,476,032 B together. Historical archive and whole-restore reservation 0 B under this session. |
| B native services and runtime | 0 B newly authorized for growth | 8,589,934,592 B ceiling retained. Existing services, bindings and logs lack a demonstrated all-storage peak bound. |
| B private fault fixture | 1 MiB isolated tmpfs capacity plus 12,288 B retained ext4 trace directory | Was used only for the bounded component probe, outside host /tmp. B runtime and A archive did not overlap. |

[Phase C deployment receipt](https://github.com/Skyline-Gazer/Suntory/blob/7ccd7107c47c6e54da42736905b88cf6fde2816e/docs/reports/2026-12-05-devbox-phase-c-execution/06_C4_Deployment_Receipts.md)
