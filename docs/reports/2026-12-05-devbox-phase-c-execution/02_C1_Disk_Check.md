# C1 — `devbox-disk-check` 加固与部署验证报告

- **隔离 Worktree 提交**: `db6c6db897b9e800d9e6621ceddf884e0539badc`（合并及 P2-C1-1/2 收口后 V6 SHA: `6fed38bcc626925ab3c058d08645807fc9b3e8b5`）
- **组件状态**: **`DEPLOYED_VERIFIED`**

## 1. 针对 R-01 / R-02 / R-03 / R-04 的精准修正

1. **R-04 配额语义区分**:
   - 新增 `detect_mount_quota_expectation()` 解析 `/proc/self/mountinfo` 超级块选项，明确区分：
     - `NOT_APPLICABLE`（如 `/` `ext4` 未挂载 `usrquota`，绝不凭失败系统调用臆断）；
     - `MEASURED`（如 `/tmp` `usrquota` 实测值，区分真实 `0%`）；
     - `UNKNOWN` / `DEGRADED`（预期有配额但查询失败、非 `linux/x86_64`、缺 `libc` 或 `ENOSYS`，绝不误报 `0% OK`）。
   - 严格区分真实 `errno`（`EDQUOT`/`ENOSPC`/`EROFS`/`EACCES`/`INODE`）与阈值告警（`THRESHOLD_QUOTA_CRITICAL`/`THRESHOLD_SPACE_CRITICAL`/`THRESHOLD_*`）；且 `P2-C1-1` 已修正为 `CRITICAL` 阈值优先于 `DEGRADED`，避免退出码从 `12` 降级为 `11`。
2. **R-01 清理失败、日志一致与留存计划**:
   - `probe_writability()` 捕获 `os.unlink` 异常并上报 `cleanup_ok=False` / `PROBE_CLEANUP_FAILED` (`DEGRADED`)，不再静默吞错。
   - `disk.log` 写入前置在 JSON/纯文本序列化之前，确保写入失败时 JSON、纯文本与退出码 (`12`) 完全一致；新增 `log_retention` 软上限观测（`10 MiB` 提醒，**不自动删除既有日志**）。
3. **R-02 / R-03 本地告警、去重、恢复与 5 分钟非重叠定时**:
   - 新增 `evaluate_alert_transition()` + `disk-alert-state.json` 实现 `ALERT_EMITTED` → `ALERT_SUPPRESSED_DEDUPE` → `ALERT_REMINDER` → `RECOVERED` 本地状态机，并通过非阻塞 `disk-check.lock` 防止重叠执行。
   - 更新 `devbox-disk-check.service`（`Type=oneshot`, `SuccessExitStatus=0 10 11 12`, `StandardOutput/Error=journal`）与 `devbox-disk-check.timer`（`OnUnitActiveSec=5m`）。实测无头环境下 `notify-send` 3s 超时后安全降级仅报告 `channels=journal`，无虚假推送宣称。

## 2. 验证证据摘要

- 隔离单测与对抗探针：`test_c1_phase_c_disk_check.py` (5/5) + `test_disk_check.py` (3/3) + `test_disk_check_json_status_fields_and_ro_log_resilience` 全部通过（exit `0`）；`systemd-analyze --user verify` 零错误零警告。
- 生产回读：连续两次 `systemctl --user start devbox-disk-check.service` 均 exit `0`（journal 清晰记录第 1 次 `ALERT_EMITTED` 与第 2 次 `ALERT_SUPPRESSED_DEDUPE`），`list-timers` 确认 5 分钟下一次触发调度激活，CLI `--json` 返回 exit `12`（`root.quota_status="NOT_APPLICABLE"`, `tmp.quota_status="MEASURED"`, `tmp.quota_pct=100.0`, `tmp.status="THRESHOLD_QUOTA_CRITICAL"`）。
