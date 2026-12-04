# F2 — Multica 0.14.1 实际存储路由核验报告 (Actual Multica Storage Routing Audit)

- **组件资格裁决**: **`MULTICA_STORAGE_ROUTING_QUALIFICATION = NOT_VERIFIED`**（CLI/配置解析与隔离 Mock 启动已实测通过，但真实 Warm Runtime 与受控 Worktree 写入迁移在当前 `LOCKED` 授权边界下尚未执行，不得冒充通过）

## 1. Multica `0.14.1` (`49e38a0be`) 原生配置能力实测

直接读取宿主机已安装的 `/home/linuxbrew/.linuxbrew/bin/multica` 二进制符号与命令行帮助，并在完全隔离的假 `HOME` + `--profile devbox-f2-mock` + 本地临时 Mock HTTP 服务环境下启动隔离实例（2s 后立即销毁，生产守护进程零影响），确认以下原生能力：

| 路径/能力域 | Multica `0.14.1` 原生配置项 | 隔离实测结果 | 真实写入路径状态 |
| :--- | :--- | :--- | :---: |
| **Workspaces Root** | `--workspaces-root` / `MULTICA_WORKSPACES_ROOT` | `multica daemon disk-usage --workspaces-root <isolated>` 与隔离 `daemon start --foreground` 日志均实际解析出 `workspaces_root=<isolated>`。 | `CONFIG_VERIFIED`；实时任务 Checkout `NOT_VERIFIED` |
| **Task Workspaces Root** | `MULTICA_TASK_WORKSPACES_ROOT` | 二进制符号确认存在该环境变量。 | `NOT_VERIFIED`（无实时任务分发） |
| **Agent / Warm Runtime Temp Base** | `MULTICA_AGENT_TEMP_BASE` + `TMPDIR` | 二进制符号确认存在 `MULTICA_AGENT_TEMP_BASE` 且二进制内无硬编码 `/tmp/...` 路径字面量；但生产 `~/.multica/daemon.log` 实证显示当前生产守护进程未配置 `TMPDIR` 与 `MULTICA_AGENT_TEMP_BASE`，Warm Claude Runtime 写入 `/tmp/multica-claude-warm-*/.task-env-*.tmp` 并触发 `disk quota exceeded`。 | `NOT_VERIFIED`（待授权隔离 staging 真实 Warm Runtime 实测） |
| **Native GC 开关与策略** | `MULTICA_GC_ENABLED`, `MULTICA_GC_INTERVAL`, `MULTICA_GC_TTL`, `MULTICA_GC_ARTIFACT_PATTERNS`, `MULTICA_GC_ARTIFACT_TTL` | 隔离 Mock Daemon 传入 `MULTICA_GC_ENABLED=false` 后日志明确打印 `INF gc: disabled component=daemon`；生产日志显示默认 `interval=2h0m0s`, `ttl=24h0m0s`, `artifact_ttl=12h0m0s`, `artifact_patterns="[node_modules .next .turbo]"`。 | `VERIFIED` |
| **Harness Scratch (`TMPDIR`)** | `TMPDIR` | 实测 `node` (`os.tmpdir()`), `bun` (`os.tmpdir()`), `python3` (`tempfile.gettempdir()`) 均直接遵循 `TMPDIR`。 | `VERIFIED`（三大运行时）；6 个 Harness 实机 Warm Session 写入路径仍 `NOT_VERIFIED` |

## 2. `~/workspace/tmp` 集中回收区边界实测

- **设备与文件系统**: `~/workspace/tmp` 位于 `ext4` (`dev=2050`)，与 `~`、`~/.local/share/pnpm/store`、`~/.bun/install/cache`、`~/.npm` 同设备，原子可写探针返回 `{'writable': True, 'status': 'OK', 'errno': 0}`（零残留文件）。
- **严禁混入边界**: 持久化包管理器 Store、凭据 (`.git-credentials`, `.npmrc`, `.env`)、唯一未推 Git 对象及必要证据目录严禁放入 `~/workspace/tmp` 可整体回收区域。

## 3. 剩余阻断项 (为何保持 `NOT_VERIFIED`)

1. 当前生产 Multica Daemon 与配置保持 `LOCKED`，且严禁产生额外付费模型消费，因此未对真实 Warm Claude / Codex / OMP Runtime 执行带鉴权的端到端任务运行来观测其 `.task-env-*.tmp` 与 Managed Worktree 真实落盘路径。
2. `config/workspace_tmp_policy.toml` 尚未被宿主机 Multica 启动脚本或 systemd 单元加载。
