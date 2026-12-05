# Current storage baseline

Status: REVIEW · Created/Updated: 2026-12-05 · [Baselines and task](00_Project.md)

**D1_STORAGE_BASELINE_VERIFIED** for filesystem and kernel quota. Process associations are observational and incomplete.

2026-12-05 04:43:12 UTC, verified V6 `query_usrquota` (kernel `quotactl_fd`) and `statvfs_usage`, without a write probe. At 04:42 UTC the managed sandbox had failed at startup with actual EDQUOT creating its synthetic /tmp mount target. Read-only host inspection ran through approved escalation.

| Metric | Observed |
|---|---:|
| /tmp user block usage | 13,459,783,680 B |
| /tmp user hard and soft block limits | 13,459,786,752 B each |
| User block headroom at snapshot | 3,072 B |
| /tmp user inode usage | 652,460 |
| User inode hard and soft limits | 0, no configured caps |
| /tmp total / used / available | 16,824,733,696 / 13,459,787,776 / 3,364,945,920 B |
| /tmp inodes used / free | 912,397 / 136,179 |
| ext4 root total / available | 126,493,868,032 / 36,802,437,120 B |
| ext4 root inodes free | 5,486,635 |
| RAM available, swap used/free (04:42 UTC) | 21 GiB, 7.9 GiB / 62 MiB |

Mount options: tmpfs rw,nosuid,nodev,size=16430404k,nr_inodes=1048576,inode64,usrquota. Root ext4 has no user quota mount option. Filesystem use rounds to 81% with df and 80.0% in the Phase C probe. Phase C C0 previously recorded quota 100.0%, tmpfs 80% and inode utilization 88%. Current user quota still rounds to 100.0%. Host boot time Nov 25 precedes Phase C. Multica start time is unchanged. No recovery attributable to process/proxy activity was demonstrated.

04:43–04:44 UTC bounded same-UID /proc scan sampled temp cwd/fds and selected environment key names. A first scan saw a transient temp root held by a process named MainThread; 30 distinct deleted-but-open inodes visible via temp-prefixed fd paths had 0 allocated bytes at that sample. A later scan associated no surviving named root with readable handles, with five processes each advertising TMP and TEMP on tmpfs and one TMPDIR. Permission limits, transient mappings and missing task-side metadata prevent complete attribution. The live daemon had none of the inspected temp/root/GC environment keys in /proc and no persisted workspaces_root field. Its log contains two .task-env atomic-write quota/space error matches. No production scheduling or credentials were accessed.
