# 08 — 证据索引与定级台账（Evidence Index）

**关联追踪**：`MC-STORAGE-01`、Issue `#28`、`#47`、PR `#51`  
**说明**：全部本地路径已脱敏为 `~` 前缀，无认证凭据、完整敏感环境变量或原始 PID。

---

## 1. 已证实（`CONFIRMED`）一手证据清单

| 证据 ID | 来源与位置 | 核心事实 |
|---|---|---|
| **EV-01** | `mount`、`df -h`、`df -i`、`statvfs("/tmp")` | `/` 挂载于 `/dev/sda2`（`ext4`, `118G`, 已用 `88G`/`75%`, inode `35%`）；`/tmp` 为 `tmpfs`（`16430404k`, `nr_inodes=1048576`, `usrquota`, 已用 `13G`/`80%`, `912,372`/`1,048,576` inode `88%`）。 |
| **EV-02** | `PR #51`（`24d1f04a`）`MC-STORAGE-01` 实机 `Q_GETQUOTA` 与写入探针 | `/tmp` 用户块配额硬限 `12.535403 GiB`、已用 `12.535397 GiB`（仅余 ~7 KiB），`/tmp` 写入报 `EDQUOT`（errno 122），Home 写入通过。 |
| **EV-03** | Multica `THEB-52`（`01a240ef-ecac`）Runs 与评论 | Claude Warm Runtime 写 `/tmp` 任务环境覆盖文件时失败（`disk quota exceeded`），被归类为 `agent_error.provider_quota_limit`。 |
| **EV-04** | 全盘批量 `du -sx` 盘点（`23_Worktree_Reclamation_Register.tsv`） | 扫描 DevBox 全部 `3,276` 个目录：`/tmp` 用户目录去重总计 `12.43 GiB`（`651,187` inodes，含 `30` 个 `.git`、`4,361` 个 `node_modules`）；Home（`~/workspace` + `~/multica_workspaces`）去重总计 `34.14 GiB`（`1,945,333` inodes）。 |
| **EV-05** | `/tmp/{r10-vt,r10-mpa,r10-crt,sb-bootstrap/firefly,shirones-pipeline}/node_modules/.modules.yaml` | 全部确认 `storeDir: /tmp/.pnpm-store/v11`、`virtualStoreDir: .pnpm`、`nodeLinker: isolated`、`packageManager: pnpm@11.28.2`（及 `12.23.0`）；`/tmp/.pnpm-store` 占用 `1.37 GiB`（`52,117` inodes）。 |
| **EV-06** | `~/.local/lib/devbox/{devbox_install.py,devbox_clean.py,devbox_disk_check.py,policy.py}` | 逐行读毕：确认 `devbox_disk_check.py:34` 仅查 `P.HOME` 且第 77 行恒返 `0`；`devbox_install.py:289` 仅查 `/`；`policy.py:328/349` 截断版本号并硬编码 `store/v10`；`devbox_clean.py` 跳过点目录、无并发锁、无 Multica 活任务保护、无远端在线核验。 |
| **EV-07** | `~/.config/systemd/user/devbox-disk-check.{service,timer}`、`journalctl`、`~/.local/state/devbox/disk.log` | Timer 每 12 小时运行一次，至 `2026-12-04T23:00:51+0800` 仍输出 `level=OK root=75% used avail=29.9 GiB`。 |
| **EV-08** | `~/.config/devbox-env/{config.toml,verification.toml,DEVBOX_ENV.md}` & `~/.local/state/devbox/logs/` | `verification.toml` 仅含 `Skyline-Gazer/folixel`（2026-11-20）；安装日志目录历史上仅有 `6` 次 `devbox-install` 调用记录。 |
| **EV-09** | 6 个 Harness 全局配置目录扫描 | `Claude Code`（`~/.claude/CLAUDE.md:3`）、`Codex`（`~/.codex/AGENTS.md:14`）、`OpenCode`（`~/.config/opencode/AGENTS.md:12-22`）已配置规则；`Cursor`、`OMP`、`Antigravity` 未全局配置。 |
| **EV-10** | `install-Suntory-20261203-100315.log` & `~/.local/share/pnpm/store/*` | `ext4` 上 `devbox-install` 调用 pnpm 12.23.0 成功复用 `~/.local/share/pnpm/store/v11`（`reused 1200, downloaded 0`, `855ms`）；Home 共存 `v3`（392M）、`v10`（1.2G）、`v11`（1.9G）。 |

---

## 2. 合理推断（`INFERRED`）与未知（`UNKNOWN`）清单

| 类别 | 条目 | 依据与边界 |
|---|---|---|
| **`INFERRED`** | Multica 将 `disk quota exceeded` 归类为 `provider_quota_limit` 的具体服务端错误匹配逻辑 | 从 `THEB-52` 终态报错与返回错误码推断，尚未在本机逐行核对 Multica 服务端 Go 错误映射源码。 |
| **`INFERRED`** | `~/workspace/theb-18-sp11` 对应历史 Multica `THEB-18` | 基于目录命名与邻近 `sp04`/`sp07` 时间戳推断，目录内无 `.git` 元数据。 |
| **`UNKNOWN`** | `devbox-*` 工具的原始开发 Git 仓库与提交历史 | `~/.local/lib/devbox/` 无 `.git` 目录，仅知部署时间戳为 `Nov 20` 与 `Nov 25`。 |
| **`UNKNOWN`** | `OpenCode` 的实际运行时会话是否已加载并遵守 `DEVBOX_ENV.md` | 本轮未审计 OpenCode 历史会话日志。 |
| **`UNKNOWN`** | `/tmp` 内大部分无标签历史实验目录（如 `r03..r10`、`sb-bootstrap`、`folixel-integration-restore`）的具体创建 Harness 与 Run ID（已在 `23_Worktree_Reclamation_Register.tsv` 标记） | 文件系统仅保留目录名与 mtime，部分目录无关联 Multica 单号或本地会话索引。 |
