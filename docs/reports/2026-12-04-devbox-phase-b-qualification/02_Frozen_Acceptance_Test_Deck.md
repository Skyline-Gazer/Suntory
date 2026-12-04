# 冻结验收测试集说明 (Frozen Acceptance Test Deck)

- **冻结测试提交 SHA (Frozen Test Commit)**: `1807a615be7c28dee302d630b9defbb22f8eb2af`（仅针对隔离合成夹具与只读系统探测运行，绝不修改宿主机 `~/.local/`、`/tmp` 或产品仓库）
- **外部哨兵校验 (External Sentinel)**: 每个测试夹具均包含 `external_sentinel/keep.txt`，在 `tearDown` 阶段校验整棵树 SHA-256 保持不变。

| 测试文件 | 对应组件 | 覆盖用例与验收断言 |
| :--- | :--- | :--- |
| `tests/test_disk_check.py` | Builder A (`devbox-disk-check`) | `test_01_live_tmp_quota_and_nonzero_exit`（实测 `/tmp` `usrquota` >99% `EDQUOT` 时输出 `--json` 且退出码非 0）；`test_02_error_taxonomy_and_levels_order`（`EDQUOT`/`ENOSPC`/`EACCES`/`EROFS`/`UNKNOWN` 分类与可配置阈值）；`test_03_atomic_writability_probe_leaves_no_artifacts`（`O_CREAT\|O_EXCL` 探针无残留）。 |
| `tests/test_install_and_d2_d6.py` | Builder B (`devbox-install`, D2, D6) | `test_01_refuses_tmpfs_target`（拒绝 `/tmp` `tmpfs`，退出码 2）；`test_02_d6_multiversion_and_node_abi_telemetry`（Node `v24.22.3` ABI `137`、动态 store 发现、`ext4` 硬链接 `st_blocks * 512` 零增量）；`test_03_per_store_flock_and_d2_bypass_detection`（`flock` 并发互斥 + D2 `UNCOVERED` 诚实审计）。 |
| `tests/test_clean_safety_d3_d4.py` | Builder C (`devbox-clean`, D3, D4) | `test_01_d4_same_device_bind_mount_detection`（`/proc/self/mountinfo` 同设备 bind mount 检测）；`test_02_d4_toctou_and_git_safety_gates`（本地 bare remote `ls-remote` 祖先校验、stash、嵌套 `.git`、`.env`、TOCTOU inode 替换拦截）；`test_03_d4_private_archive_and_restore_verification`（私有归档 SHA-256 + 真实解压恢复）；`test_04_d3_multica_interlock_and_unified_entrypoints`（Multica 在线目录禁止自动整目录删除 + `apply`/`tmp-clean`/`prune`/`finalize` 无 `--plan-id` 全部 fail-closed）。 |
| `tests/test_lifecycle_d1_d2.py` | Builder D (`lifecycle`, D1, D2) | `test_01_workspace_tmp_policy_and_boundary_enforcement`（`~/workspace/tmp` `ext4` 同设备校验 + 禁止存储持久化 store/凭据/唯一 Git 对象/证据）；`test_02_seven_caller_matrix_and_d2_uncovered_honesty`（7 类调用方模板完整性 + D2 `UNCOVERED` 显式标注）。 |
