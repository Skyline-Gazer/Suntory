# 18 — 可调用性与集成测试矩阵（Callability & Integration Matrix）

**工作包**：WP-09 §9  
**状态**：`INTEGRATION_SPECIFIED / PHASE_A_NOT_EXECUTED`（Phase B 部署阶段 H 须在全部 7 类真实调用入口逐一实测，不凭"理论上可调用"宣告 PASS）。

---

## 1. 七大目标调用方接口与环境约束矩阵

| 调用方 | 真实执行上下文与已知差异 | 重点核查项（PATH / Python / cwd / Env / 退出码 / 超时 / 结构化输出） |
|---|---|---|
| **1. 普通交互式 Shell** | 加载 `~/.bashrc`，有完整交互环境变量 | `devbox-{install,clean,disk-check}` 均可直接命中，退出码准确，人类可读 + `--json` 正常 |
| **2. 非交互式 Shell**（`sh -c` / `bash -lc` / cron） | 不一定读 `~/.bashrc`（`~/.bashrc` 开头常有非交互 return） | 入口 wrapper 使用绝对路径解析 `python3` 与 `~/.local/lib/devbox/`；不依赖交互 alias 或 TTY |
| **3. Multica Runtime**（Daemon 子进程） | `daemon` 启动时环境变量精简（`daemon_TMPDIR_set=False`），`cwd` 为任务 `workdir` | 核验 Multica 子进程 `PATH` 含 `~/.local/bin`；`devbox-disk-check` 返回非零时，调用方能区分宿主故障与模型故障 |
| **4. 6 个 Agent Harness**（Claude / Codex / Cursor / OpenCode / OMP / Antigravity） | 各 Harness 的 bash 工具在独立子 shell 执行，部分带自定义超时与输出截断 | 输出首行简洁 JSON/状态摘要；拒绝或阻塞时退出码 `2` 被 Harness 准确识别为**任务未清理/安装被拒**，绝不当作清理成功 |
| **5. `systemd` user service / timer** | 无 TTY、精简环境、`%h` 展开、无桌面通知时 `notify-send` 不可依赖 | `devbox-disk-check.service` 显式配置合理 `TimeoutStartSec`、输出写持久化 `disk.log` + `health.json`，不因 `notify-send` 缺失崩溃 |
| **6. 已验证存在的原生事件 / Hook** | Multica `task.completed` / 后续阶段触发 `finalize` | 仅绑定经实测存在的原生入口；重复事件调用 `finalize --issue ID` 保持幂等 |
| **7. 后续维护与批量执行入口** | 批量 `scan` / `report` / `dry-run` / `prune` | 支持 `--json` 机读输出、确定性退出码、`SIGINT`/`SIGTERM` 优雅收尾与四分清单 |

---

## 2. 统一退出码与调用方失败处理契约

- **严禁将脚本拒绝删除视作清理成功**：调用方必须区分以下退出码与 JSON `status` 字段（不得授权 `sudo` 或广泛写权限）：

| 退出码 | 标准语义 | JSON `status` | 调用方必须采取的行为 |
|---|---|---|---|
| `0` | 成功（或 `finalize` 幂等 `ALREADY_CLEANED`） | `OK` / `CLEANED` / `ALREADY_CLEANED` | 正常继续或记录已完成 |
| `1` | 参数/用法错误 | `USAGE_ERROR` | 停止并修正调用参数 |
| `2` | 策略拒绝 / 安全门禁阻塞 / 资源配额告警（`EDQUOT`/`ENOSPC`/`BLOCKED`/`PROTECTED`） | `REJECTED` / `BLOCKED` / `PROTECTED` / `EDQUOT` | **停止删除或派发**，保留现场并上报原因；绝不视作清理成功 |
| `3` | 运行期部分失败 / 安装失败 / 锁冲突 | `PARTIAL_FAIL` / `ERROR` / `LOCK_CONTENDED` | 保留未处理清单与错误日志，不重做破坏性操作 |
| `4` | 需重新验证 / 状态未知（`UNKNOWN` / 计划过期 / 远端不可达） | `UNKNOWN` / `PLAN_STALE` / `NEEDS_REVERIFY` | Fail-Closed 阻塞，等待人工或重新核验 |
