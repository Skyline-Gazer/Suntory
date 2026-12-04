# F5 — Worktree 生命周期集成与安全维护窗口回收方案

- **组件资格裁决**: **`LIFECYCLE_INTEGRATION_QUALIFICATION = FAIL`（自动在线生命周期未取得资格）**
- **核心原则**: 不以脚本本地 `flock` 或实时状态查询冒充与 Multica Daemon / Native GC 的跨进程互斥。

## 1. 真实 CLI 可调用性验证 (`PASS`)

通过 `tests/test_f5_callability_and_lifecycle.py`（在脱离交互式 shell 配置、`PYTHONPATH` 为空的 `systemd --user` 风格极简 `env -i` 环境下直接通过 `PATH` 调用可执行入口 `bin/devbox-*`）证实：

| 可执行入口 | 极简 `env -i` 实测命令 | 实测退出码与输出 |
| :--- | :--- | :--- |
| `bin/devbox-disk-check` | `devbox-disk-check --json` | exit `12` (`CRITICAL`, `tmp.status="EDQUOT"`, 合法 JSON) |
| `bin/devbox-install` | `devbox-install plan --path /tmp` / `devbox-install install /tmp` | exit `2` (`TMPFS_INSTALL_FORBIDDEN`) |
| `bin/devbox-clean` | `devbox-clean apply` / `finalize --issue THEB-100 --dry-run` / `plan` + `apply --plan-id` | 无 `--plan-id` 返回 exit `2`；`finalize --dry-run` 返回 exit `0` JSON；维护窗口端到端回收 exit `0` |

## 2. 为何自动在线整目录删除保持 `LOCKED` (`FAIL`)

经直接核验生产 `~/.multica/daemon.log` 与 `multica 0.14.1` 二进制：
1. Multica `0.14.1` 内部启动常驻 `gc` 协程（默认 `interval=2h0m0s`，`ttl=24h0m0s` 回收终端 Issue 目录，`artifact_ttl=12h0m0s` 回收 `node_modules/.next/.turbo`），**无外部可协商的文件锁协议**，也**无面向外部清理工具的任务终态同步 Hook**。
2. 宿主机现有 `systemd --user` 单元仅包含只读报告定时器 `devbox-disk-check.timer`（`09:00 / 21:00`），不含任何自动清理服务。
3. 因此，`clean_safety.check_multica_interlock()` 对在线 Multica 托管目录（`~/multica_workspaces`）强制拒绝自动整目录删除（`MULTICA_NATIVE_GC_MUTEX_UNPROVEN`），即使传入 `--maintenance-window --daemon-stopped`，只要 `is_multica_daemon_stopped()` 检测到真实 `~/.multica/daemon.pid` 或 `multica daemon status` 仍在运行，同样返回 `MULTICA_DAEMON_STILL_RUNNING` 拒绝。
4. 此外，独立 Reviewer 确认 `lifecycle_integration.py` 与 `workspace_tmp_policy.toml` 尚未接入运行时工具，且尚未交付可部署 PATH shim 与 systemd 单元文件，因此 `LIFECYCLE_INTEGRATION_QUALIFICATION` 如实判定为 **`FAIL`**。

## 3. 安全维护窗口批量回收方案 (Safe Maintenance-Window Runbook)

在 Owner 书面批准清理批次并确认进入维护窗口后，按以下顺序执行（零并发 GC 竞争）：

1. **停止生产 Multica 调度器并排空运行任务**:
   - 确认无活跃任务运行，执行 `multica daemon stop` 并核验 `multica daemon status` 为停止状态且无残留 `~/.multica/daemon.pid`。
2. **先归档 `CAT_3` 并验证真实恢复**:
   - 对批准的 `CAT_3` 目录执行 `devbox-clean archive <src> --dest <ext4_archive_dir>`，核验 `.manifest.json` SHA-256 与解压恢复通过。
3. **生成带签名 `plan_id` 的实时复核计划**:
   - 对批准批次执行 `devbox-clean plan <targets...> --maintenance-window --daemon-stopped`，自动执行实时 `git ls-remote` 远端祖先校验、主仓保护、深层忽略目录敏感文件扫描、`/proc/*/fd` 进程扫描、`/proc/self/mountinfo` bind-mount 校验与 daemon 真实停机核验。
4. **分批执行并核对审计账本**:
   - 执行 `devbox-clean apply --plan-id <plan_id>`，核验退出码为 `0` 且 `audit-trail.jsonl` 记录完整；完成后再通过 `multica daemon start` 恢复守护进程。
