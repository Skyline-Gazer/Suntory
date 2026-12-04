# F1 — 完整安全资格映射 (T-CLN-01..18, T-INS, T-DSK, D1–D6)

本表将 V4 固化源码（`c6056cad7f6ce655531820b87f99db75a7539b5a`）中由独立 Reviewer 实跑通过的全部 **33 项测试** 逐项映射至原始 WP-09 (`16_Tool_Qualification_Test_Deck.md`) 与 D1–D6 要求。所有破坏性测试仅在隔离合成夹具与外部 `external_sentinel`（前后整树 SHA-256 不变）上执行。

## 1. `devbox-clean` 18 类强制安全测试映射 (`T-CLN-01..18`)

| 编号 | 原始要求 | 对应测试与对抗探针 | 裁决 | 关键实测结论 |
| :--- | :--- | :--- | :---: | :--- |
| **T-CLN-01** | 正向 Worktree 回收与恢复 | `test_f1_complete_tcln_01_18.py::test_T_CLN_01_positive_reclamation_and_recovery` | `PASS` | `bin/devbox-clean plan` → `apply --plan-id` 精准删除合成 worktree，兄弟 worktree、主仓与 sentinel SHA-256 完好，随后 `git worktree add` 成功恢复。 |
| **T-CLN-02** | 非法路径拒绝 | `test_T_CLN_02_03_18_illegal_symlink_and_shared_cache` | `PASS` | `""`、`/`、`..`、`~`、allowlist 外路径全部拒绝。 |
| **T-CLN-03** | Symlink / Traversal 拒绝 | `test_T_CLN_02_03_18_illegal_symlink_and_shared_cache` + `test_3E_3F_3G` | `PASS` | 指向外部 sentinel 的 symlink、`../` 路径及 `--plan-id ../plans/...` 遍历全部拒绝（exit `2`）。 |
| **T-CLN-04** | Mount Boundary & 同设备 Bind Mount | `test_T_CLN_04_mount_boundary_and_same_device_bind_mount` + `test_01_d4_same_device_bind_mount_detection` | `PASS` | `/proc/self/mountinfo` 同设备 bind mount 与 `st_dev` 跨设备检查均阻断（注：宿主禁止非特权 `unshare -rm` `Operation not permitted`，通过 `DEVBOX_TEST_MOUNTINFO` 注入验证解析与阻断，且不可读 mountinfo 时 fail-closed）。 |
| **T-CLN-05** | Git Dirty / Unpushed / Detached / Stash / Ignored / Nested / Unique Objects / Main Repo | `test_T_CLN_05_07_*` + `test_02_d4_*` + `test_3A_main_repo_forbidden_and_ignored_dir_secrets_detected` | `PASS` | 全部阻断：主仓 `.git/` 目录 (`MAIN_GIT_REPOSITORY_FORBIDDEN`)、未提交、未跟踪、忽略子目录 `secrets/.env` 与大文件 `secrets/dump.bin`、密钥/keystore、stash、嵌套 `.git`、submodule、detached 未推提交及唯一本地提交。 |
| **T-CLN-06** | 活跃进程 (`cwd` & `fd`) 与活跃 Multica Run | `test_T_CLN_06_08_live_processes_and_multica_state_unavailable` | `PASS` | 实测真实 `sleep` 持有 `cwd` 与打开 `fd` 均被 `/proc/<pid>` 扫描阻断；活跃 Multica 任务阻断。 |
| **T-CLN-07** | 远端不可用 Fail-Closed | `test_T_CLN_05_07_*` | `PASS` | 不可达 `origin` 返回 `REMOTE_LS_REMOTE_FAILED` 拒绝删除；生产 CLI 已移除 `--offline-test-only`。 |
| **T-CLN-08** | Multica 状态不可用 Fail-Closed | `test_T_CLN_06_08_*` + Reviewer `Probe B2` | `PASS` | CLI 失败/超时返回 `MULTICA_STATE_UNKNOWN` 拒绝删除（`Probe B2` 在真实宿主机实测超时安全阻断）。 |
| **T-CLN-09** | 并发回收竞争 | `test_T_CLN_09_10_11_12_*` | `PASS` | 双线程竞争同一 `plan_id`，通过持久化 `flock` 串行化，竞争者返回 `ALREADY_CLEANED` 或 `LOCK_BUSY`。 |
| **T-CLN-10** | 删除前及删除执行期 TOCTOU | `test_T_CLN_09_10_11_12_*` (`pre_delete_hook`) + `test_02_d4_*` | `PASS` | 计划后修改 `HEAD` 或删除执行期由 `pre_delete_hook` 将目录替换为指向 sentinel 的 symlink，均被 `O_NOFOLLOW \| O_DIRECTORY` + `(st_dev, st_ino)` 拦截 (`PLAN_STALE_REJECTED`)。 |
| **T-CLN-11** | 权限/I/O 部分失败与恢复 | `test_T_CLN_09_10_11_12_*` + Reviewer `PRUNE_NONZERO` | `PASS` | 2 目标批次中第 2 目标目录只读 (`0o555`)：第 1 目标成功、第 2 目标记入 `failed`，返回 exit `3` (`PARTIAL_FAILURE`)，账本落盘且锁释放；`cmd_prune` 失败返回 exit `3` 且不消费计划。 |
| **T-CLN-12** | 异常终止与死锁租约恢复 | `test_T_CLN_09_10_11_12_*` | `PASS` | 注入死亡 PID + `starttime` 的陈旧锁文件，下次调用自动检测并安全恢复 (`recovered_stale=True`)。 |
| **T-CLN-13** | 幂等性 | `test_T_CLN_13_14_15_16_17_*` + Reviewer `Probe B8B` | `PASS` | 同一 `--issue` 连续两次执行：首次清理记账，第二次返回 `ALREADY_CLEANED` (exit `0`)；省略 `--issue` 时自动绑定 `plan["issue_id"]`。 |
| **T-CLN-14** | 重复事件 | `test_T_CLN_13_14_15_16_17_*` | `PASS` | 重复消费同一 `plan_id` / issue 事件被幂等账本安全拦截。 |
| **T-CLN-15** | Native GC 与调度竞争 | `test_T_CLN_13_14_15_16_17_*` + `test_f5_callability_and_lifecycle.py` + Reviewer `Probe B1/B3` | `PASS` | 在线 Multica 目录自动整目录删除一律拒绝 (`MULTICA_NATIVE_GC_MUTEX_UNPROVEN`)；运行中守护进程存在时拒绝 `--maintenance-window --daemon-stopped` (`MULTICA_DAEMON_STILL_RUNNING`)；外部已删除目录安全记为 `ALREADY_CLEANED_EXTERNALLY`。 |
| **T-CLN-16** | 未授权删除范围 | `test_T_CLN_13_14_15_16_17_*` | `PASS` | 传入不在 `plan_id` 内的兄弟 worktree 拒绝 (`UNAUTHORIZED_SCOPE_OUTSIDE_PLAN`, exit `2`)。 |
| **T-CLN-17** | 跨项目隔离 | `test_T_CLN_13_14_15_16_17_*` + `test_3C_cross_project_isolated_without_main_repo_flag` | `PASS` | 通过 `git rev-parse --git-common-dir` 权威推导主仓，即使省略 `--main-repo` 也严格拦截跨项目目标 (`CROSS_PROJECT_REJECTED`)。 |
| **T-CLN-18** | 共享缓存保护 | `test_T_CLN_02_03_18_*` + `test_3B_antigravity_worktrees_allowed_while_brain_protected` | `PASS` | `~/.local/share/pnpm/store`、`~/.bun`、`~/.npm`、`~/.multica`、`~/.gemini/antigravity-cli/brain` 永远受保护；同时解除 `agent_worktree_roots` (`~/.gemini/antigravity-cli/worktrees/*`) 自锁冲突。 |

## 2. `devbox-disk-check` 与 `devbox-install` 映射 (`T-DSK-01..02`, `T-INS-01..03`)

| 编号 | 对应测试 | 裁决 | 关键实测结论 |
| :--- | :--- | :---: | :--- |
| **T-DSK-01** | `test_disk_check.py::test_01_live_tmp_quota_and_nonzero_exit` | `PASS` | 实测 `/tmp` `usrquota=100.0%` + `EDQUOT` 返回 `level=CRITICAL` 与 exit `12`。 |
| **T-DSK-02** | `test_f1_complete_tcln_01_18.py::test_T_DSK_02_all_six_failure_states` + `test_disk_check_json_status_fields_and_ro_log_resilience` | `PASS` | 全部 6 种状态 (`EDQUOT`/`ENOSPC`/`EACCES`/`EROFS`/`INODE`/`UNKNOWN`) 精确分类，`classify_probe_status` 已接入 `root` 与 `tmp`，只读状态目录 (`0o555`) 不崩溃且输出 JSON + exit `12`。 |
| **T-INS-01** | `test_install_and_d2_d6.py::test_01_refuses_tmpfs_target` + `test_3H_3I_install_cmd_refuses_tmpfs_and_honors_backend_override` | `PASS` | `devbox-install plan` 与 `devbox-install install` 均在入口处拒绝 `/tmp` `tmpfs` 与 `unknown` 文件系统 (exit `2`)。 |
| **T-INS-02** | `test_f3_real_multiversion.py::test_01..02` | `PASS` | `ext4` 上真实多工作区硬链接共享实测（见 [03_F3_Real_MultiVersion_and_D2_Control.md](./03_F3_Real_MultiVersion_and_D2_Control.md)）。 |
| **T-INS-03** | `test_f3_real_multiversion.py::test_03` + `test_3H_3I` + `test_B4_bun_gvs_no_self_deadlock` | `PASS` | 并发 `store_flock`、冷缓存恢复、`--backend` 覆盖、`--isolated-cache`、`--fallback-on-error` 与 `bun-gvs` 无双重锁死锁均已通过独立验证。 |
