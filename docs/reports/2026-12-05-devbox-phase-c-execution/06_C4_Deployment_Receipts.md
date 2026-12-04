# C4 — 串行组件部署回执与生产回读报告 (Deployment Receipts & Production Readback)

- **执行角色**: Single Integrator（持单一部署锁 `~/.local/state/devbox/phase-c-deploy.lock`）
- **部署窗口 (UTC)**: `2026-12-04T17:15:53Z` – `2026-12-04T17:15:59Z`
- **发布版本目录**: `~/.local/lib/devbox-releases/phase-c-6fed38bc/`（由经独立签收的 V6 tarball `d4594ff17ba558ba45054dc2857674600df200845ca99a5b83d5fab39a5b615d` 解包，35/35 校验通过）
- **备份与零删除回滚锚点**: `~/.local/state/devbox/backups/phase-c-baseline-20261204T165506Z/`（已于部署前完成隔离回滚演练：`ROLLBACK_REHEARSAL=PASS`，通过原子字节/权限还原指针恢复，**零文件删除**；原 `~/.local/lib/devbox/*.py` 全程未改动作为不可变旧基线保留）
- **总裁决**: **`C4_PRODUCTION_READBACK_PASS`**

## 1. 分组件部署回执 (C1 → C2 → C3 串行)

| 组件 | 安装路径（脱敏） | 部署前 SHA-256 | 部署后 SHA-256 | 验证命令与结果 | 状态 |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **C1** | `~/.local/bin/devbox-disk-check` (`0775`) | `a6a622fde245834dcfb4cee33a08d8e4b9d1c5d603bd03e02ad78135d5731a44` | `413768035ad68ee9fe4e2970afb195707fed9744bded37fbc916d3f8970254a5` | `systemctl --user start devbox-disk-check.service` 连续两次均 exit `0`；journal 记录第 1 次 `ALERT_EMITTED (channels=journal)`、第 2 次 `ALERT_SUPPRESSED_DEDUPE`；`list-timers` 确认 5 分钟周期激活；CLI `--json` 返回 exit `12` (`root.quota_status=NOT_APPLICABLE`, `tmp.quota_status=MEASURED:100.0%`, `tmp.status=THRESHOLD_QUOTA_CRITICAL`)。 | **`DEPLOYED_VERIFIED`** |
| **C1 (unit)** | `~/.config/systemd/user/devbox-disk-check.service` (`0664`) | `6278bd0b2f9654e483ece7f3e262e27dcd54b26ef13cfa50f1db6bd36ebf6590` | `cc05c6a2df9ad48f56544ed899f2a57598475919b9d5ee59f38e8bf4bbb5ce3e` | `systemctl --user daemon-reload` + `SuccessExitStatus=0 10 11 12` 生效；无头环境 `notify-send` 3s 超时安全降级仅走 `journal`。 | **`DEPLOYED_VERIFIED`** |
| **C1 (timer)** | `~/.config/systemd/user/devbox-disk-check.timer` (`0664`) | `63e483e8ee783bb36212da63690a73a06846c5814e9a93be08540da56e34bbee` | `3230565e3078678f6219bec25e1c3a3cd45ae68bacbfbf633f5b0e90cff40dc0` | `systemctl --user restart devbox-disk-check.timer` 成功；`OnUnitActiveSec=5m` 下一次触发 `4min 59s` 后。 | **`DEPLOYED_VERIFIED`** |
| **C2** | `~/.local/bin/devbox-install` (`0775`) | `508bf7da36ec4791a810344ba4a0b1763628c659d414de9799411cc3ca4e0f1c` | `c1a8df4f08a680c63d22a484b5c6bcc701f87120345090f029954cf5cc6f0157` | `install /tmp` → exit `2`；`install <fixture> --reinstall` → exit `2` (`PHASE_C_REINSTALL_DELETE_DISABLED`)；`install <new_disposable_ext4_fixture> --isolated-cache` → exit `0`。 | **`DEPLOYED_VERIFIED`** |
| **C3** | `~/.local/bin/devbox-clean` (`0775`) | `a044404a9e6a908018fa27c6750a43ce0199ef4290fb2d7184c18a3ece5eebdd` | `8e3902b229b1fd1d7f7e2a2cd6a4c1fbacea1304af1e40d90cbfdd38b368b513` | `apply --dry-run` & `finalize --dry-run` → exit `0`；`apply`, `finalize`, `prune`, `tmp-clean`, `archive`, 伪造 `plan-000000000000`, 直调 Python `apply` → 7/7 均 exit `2` (`PHASE_C_NON_DESTRUCTIVE_GUARD`)。 | **`DEPLOYED_VERIFIED`** |

## 2. 生产不变量前后对比 (Pre vs Post C4)

| 保护对象 | 部署前 | 部署后 | 结论 |
| :--- | :--- | :--- | :---: |
| 原始 `~/.local/lib/devbox/*.py` (4 模块) | C0 基线哈希 | 100% 字节一致 | `UNCHANGED` |
| `~/.config/devbox-env/config.toml` | `dd3d01a5...` | `dd3d01a5...` | `UNCHANGED` |
| 生产 Multica Daemon (`0.14.1`) | 运行中，启动 `Fri Dec 4 20:40:20 2026` | 同一进程持续运行，启动时间不变 | `UNCHANGED` |
| `~/.multica/config.json` | `734e2908d2fef26c...` | `734e2908d2fef26c...` | `UNCHANGED` |
| `~/workspace/Suntory` | HEAD `923da07e...`，4 个既有 `M` 文件 | HEAD `923da07e...`，相同 4 个 `M` 文件 | `UNCHANGED` |

## 3. 回滚方法（无文件删除）

如需回滚任意组件，仅需以原子替换将 `~/.local/state/devbox/backups/phase-c-baseline-20261204T165506Z/` 中对应的 `bin/devbox-*`（及 C1 的 `systemd/devbox-disk-check.{service,timer}` + `systemctl --user daemon-reload`）写回原路径并恢复原权限即可指回完好无损的 `~/.local/lib/devbox/`，保留失败版本目录不删除。
