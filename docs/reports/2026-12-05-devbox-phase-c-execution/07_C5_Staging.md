# C5 — 独立 Multica 0.14.1 Staging 验证报告 (Zero Paid Usage, Non-Gating)

- **执行时间 (UTC)**: `2026-12-04T17:00:05Z`
- **总体裁决**: **`NOT_VERIFIED`**（不阻塞 C4；严格遵守不以 Mock 配置解析冒充真实 Runtime 资格的原则）

## 1. 严格隔离与零付费控制措施

1. **完全隔离运行环境**: 独立假 `HOME`、独立 `--profile devbox-c5-staging`、独立 `ext4` 路径（`ws_root` / `task_ws` / `agent_tmp` 均 `dev=2050`, `same_as_home=True`）、零继承 `~/.multica` 凭据。
2. **网络与付费模型阻断**: `HTTP_PROXY=http://127.0.0.1:1`, `HTTPS_PROXY=http://127.0.0.1:1`, `NO_PROXY=127.0.0.1,localhost`，控制面仅指向本地随机端口 `127.0.0.1` 确定性 Mock HTTP Server；`MULTICA_WARM_POOL=false`, `MULTICA_GC_ENABLED=false`, `MULTICA_DAEMON_AUTO_UPDATE=false`, `MULTICA_DAEMON_AUTO_RELOAD=false`。
3. **进程生命周期与留证**: 仅停止本测试启动的独立 staging 进程，全部 staging 产物保留于隔离 scratch 目录中未做破坏性清理；测试前后核验生产 Multica Daemon 同一进程持续运行且 `~/.multica/config.json` 哈希 (`734e2908d2fef26c...`) 100% 不变 (`C5_PRODUCTION_ISOLATION=PASS`)。

## 2. 分路径实测裁决 (Per-Path Verdicts)

| 路径/能力项 | 实测日志/命令证据 | 分项裁决 |
| :--- | :--- | :---: |
| **`MULTICA_WORKSPACES_ROOT` (`--workspaces-root`)** | `DBG daemon config resolved ... workspaces_root=.../c5_staging/.../ws_root`；`multica --profile devbox-c5-staging daemon disk-usage --workspaces-root ... --output json` 返回 exit `0` 且 `workspaces_root` 精确匹配。 | `CONFIG_VERIFIED`；真实受控 Checkout 写入 **`NOT_VERIFIED`** |
| **`MULTICA_TASK_WORKSPACES_ROOT`** | 二进制符号存在，但在无真实控制面任务分发下未产生真实任务目录写入。 | **`NOT_VERIFIED`** |
| **`MULTICA_AGENT_TEMP_BASE` & Warm Runtime (`.task-env-*.tmp`)** | `INF warm session pool disabled by environment env=MULTICA_WARM_POOL value=false`；未启动真实带鉴权 Warm Claude/Codex 会话，无法观测真实 `.task-env-*.tmp` 落盘路径。 | **`NOT_VERIFIED`** |
| **`MULTICA_GC_ENABLED=false`** | 隔离日志直接输出 `INF gc: disabled component=daemon`（生产 GC 未改动）。 | **`VERIFIED_STAGING_ONLY`** |
| **`MULTICA_DAEMON_AUTO_UPDATE=false` / `AUTO_RELOAD=false`** | 隔离日志输出 `INF auto-update: disabled` 与 `INF auto-reload: disabled`。 | **`VERIFIED_STAGING_ONLY`** |

## 3. 明确缺失证据说明

要将 `MULTICA_STORAGE_ROUTING_QUALIFICATION` 从 `NOT_VERIFIED` 升级为 `PASS`，仍需单独授权一套可连接非生产控制面（或本地确定性免费 Agent stub）的 staging 实例，实测记录：(1) 受控 Worktree 真实 Git Checkout 写入目标 `ext4` 路径及设备号；(2) 真实 Warm Runtime 生成 `.task-env-*.tmp` 至 `MULTICA_AGENT_TEMP_BASE`/`TMPDIR` 而非 `/tmp`。在取得单独 Owner 授权前，**严禁实施生产 Multica 路由迁移**。
