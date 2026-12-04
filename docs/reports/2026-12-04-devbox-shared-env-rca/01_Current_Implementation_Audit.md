# 01 — 现有实现全面审计（Current Implementation Audit）

**关联追踪**：`MC-STORAGE-01`、Issue `#28`、`#47`、PR `#51`  
**审计方式**：完整只读读取 `~/.local/bin/devbox-*`、`~/.local/lib/devbox/*.py`、`~/.config/devbox-env/*`、`~/.config/systemd/user/devbox-disk-check.*` 及运行日志（`CONFIRMED`）。

---

## 1. 部署拓扑与源码归属

| 组件路径 | 类型与大小 | 实际实现 | 源码仓库归属 |
|---|---|---|---|
| `~/.local/bin/devbox-install` | 184B POSIX sh wrapper | `exec python3 "$here/../lib/devbox/devbox_install.py" "$@"` | `UNKNOWN`（`~/.local/lib/devbox` 非 Git 仓库，无上游版本 SHA 锚定） |
| `~/.local/bin/devbox-clean` | 182B POSIX sh wrapper | `exec python3 "$here/../lib/devbox/devbox_clean.py" "$@"` | 同上 |
| `~/.local/bin/devbox-disk-check` | 187B POSIX sh wrapper | `exec python3 "$here/../lib/devbox/devbox_disk_check.py" "$@"` | 同上 |
| `~/.local/lib/devbox/policy.py` | 485 行 Python 3.14 stdlib | 配置加载、Git 探测、项目包管理器决策、`df`/`du` 封装 | 手工部署至本机，备份位于 `~/.local/state/devbox/backups/rollback-20261125-160000/` |
| `~/.config/devbox-env/config.toml` | 29 行 TOML | 全局安装与清理策略（`version = 1`） | 本机配置 |
| `~/.config/devbox-env/verification.toml` | 13 行 TOML | 机写验收指纹（仅含 `Skyline-Gazer/folixel` 一项） | 由 `devbox-install verify` 生成 |
| `~/.config/devbox-env/DEVBOX_ENV.md` | 122 行 Markdown | 面向 Agent 的单页共享环境规则文档 | 本机规则文档 |

**关键缺口（`CONFIRMED`）**：`~/.local/lib/devbox/` 不受 Git 版本控制，无法通过源码提交 SHA 与运行版本建立防篡改绑定（违反 WP-09 §11 第 9 项部署一致性要求）。

---

## 2. 六大审计维度的源码级核查结果

### 2.1 安装策略、包管理器版本选择与共享 Store 配置（`devbox_install.py` + `policy.py`）

- **包管理器识别顺序（`policy.py:349-365`，`CONFIRMED`）**：
  1. `package.json#packageManager`（仅截取 `@` 前的名称，**丢弃版本号**！不校验宿主机安装版本与锁文件版本一致性）；
  2. 唯一锁文件匹配（`bun.lock`/`bun.lockb`/`pnpm-lock.yaml`/`yarn.lock`/`npm-shrinkwrap.json`/`package-lock.json`）；多锁文件冲突返回空后端并拒绝猜测；
  3. 默认退回 `npm`。
- **原生安装命令（`policy.py:457-463`，`CONFIRMED`）**：
  - `npm`: `["npm", "ci"]`（无共享缓存状态校验，无 `npm` 版本检查）
  - `pnpm`: `["pnpm", "install", "--frozen-lockfile"]`（**未显式指定 `--store-dir`**，完全依赖 pnpm 自动探测，且未加 `flock` 并发锁——`flock` 仅在 `bun-gvs` 分支 `policy.py:438` 启用！）
  - `yarn`: `["yarn", "install", "--immutable"]`
  - `bun`: `["bun", "install", "--frozen-lockfile"]`
- **Store 路径漂移（`CONFIRMED`）**：
  - 宿主机实测：`pnpm --version = 11.28.2`（`pnpm store path = ~/.local/share/pnpm/store/v11`，`1.9 GiB`）；同时本机遗留 `store/v10`（`1.2 GiB`）与 `store/v3`（`392 MiB`）。
  - `policy.py:328` 硬编码兜底 `store/v10`，`devbox_clean.py:391` 的缓存盘点列表仅登记 `store/v10`，**漏掉了正在使用的 `store/v11`（1.9 GiB）与 `store/v3`（392 MiB）**。
- **磁盘空间门禁盲区（`devbox_install.py:289-300`，`CONFIRMED`）**：安装前仅检查 `P.df_for(P.HOME)`（根盘 `/`），**完全不检查目标目录所在挂载点（如 `/tmp`）的容量、inode 或用户配额**。

### 2.2 Bun GVS、pnpm CAS/GVS、npm Cache 的实际生效条件

| 机制 | 实际生效条件 | 当前 DevBox 状态（`CONFIRMED`） |
|---|---|---|
| **Bun GVS** | 须在 `config.toml` 显式设 `gvs = "enabled"` + `native == "npm"` + `verification.toml` 中 `lockfile_sha256` 精确匹配 | 仅 `Skyline-Gazer/folixel` 启用（2026-11-20 验证，store `676 MiB`）；锁文件变更即静默回退 `npm ci`；对 pnpm 项目（Suntory/ALNILAM/AiringCal）永不生效 |
| **pnpm CAS** | 依赖目标工作区与 `~/.local/share/pnpm/store/v11` 位于**同一文件系统（`/dev/sda2`）**方可执行零拷贝硬链接 | 在 `~/workspace/Suntory` 下实测生效（`install-Suntory-20261203-100315.log`：`reused 1200, downloaded 0`，耗时 `855ms`）；但在 `/tmp` 下因跨挂载点 `EXDEV` 完全失效 |
| **pnpm GVS** | pnpm 10+/11+ 需显式启用 `enable-global-virtual-store=true` 且兼容性因项目而异 | 未配置（`~/.config/pnpm/rc` 不存在），当前实测 `virtualStoreDir: .pnpm`、`nodeLinker: isolated`（标准局部硬链接 CAS） |
| **npm Cache** | 依赖 `~/.npm`（`1.4 GiB`），但 `npm ci` 仍会向每个项目复制完整独立的物理 `node_modules` 文件树 | `~/.npmrc` 仅含 `registry=https://registry.npmmirror.com`；共享下载缓存生效，但跨目录不共享物理磁盘块与 inode |

### 2.3 跨文件系统安装时的实际行为（`CONFIRMED`）

- 根目录 `/` 位于 `/dev/sda2`（`ext4`，设备号 2050），`/tmp` 位于独立 `tmpfs`（设备号 36，启用 `usrquota`，用户上限 `12.535403 GiB`）。
- 实测证据（`03_harnesses_and_tmp_provenance.txt` 与 `/tmp/r10-vt/node_modules/.modules.yaml`）：当任意 Agent 在 `/tmp/<exp>` 内执行 `pnpm install` 时，pnpm 检测到跨挂载点无法 hardlink，发出警告后自动在 `/tmp/.pnpm-store/v11` 新建独立 Store（已膨胀至 `1.37 GiB`，叠加 `v10` 合计约 `1.4 GiB`），并将所有包硬链接到 `tmpfs` 内的多个 `node_modules`（`/tmp` 内共检测到 `4,361` 个 `node_modules` 目录）。
- `devbox-install` **未禁止在 `tmpfs` 上执行依赖安装**，甚至未检查目标路径是否在 `tmpfs`。

### 2.4 `devbox-clean` 的保护与回收规则（`devbox_clean.py`，`CONFIRMED`）

- **扫描范围严重受限（`config.toml:23-25`）**：仅扫描 `roots = ["~/workspace"]` 与 `agent_worktree_roots = ["~/.gemini/antigravity-cli/worktrees"]`，**完全不覆盖 `~/multica_workspaces/`（249 个子目录）**，也未将 `/tmp` 下的 30 个 Git 副本纳入 worktree 治理。
- **`tmp-scan` / `tmp-clean` 形同虚设（`devbox_clean.py:699-828`）**：
  1. 第 749 行 `if entry.name.startswith("."): continue` 直接跳过 `/tmp/.pnpm-store`（1.37 GiB）；
  2. 默认仅匹配 4 个窄模式（`playwright_chromiumdev_profile-*`、`*wrangler-config-*`、`alnilam-*`、`node-compile-cache`），对 `/tmp/suntory-track-b-evidence.*`（2.28 GiB）、`/tmp/r10-*`（2+ GiB）、`/tmp/r09-poc`（1.01 GiB）、`/tmp/sb-bootstrap`（879 MiB）等全部视而不见；
  3. 实际删除直接调用 `rm -rf -- <path>`（第 804 行），无并发锁、无符号链接逃逸阻断、无设备/inode 复核。
- **Worktree 清理缺少多 Agent 安全门禁**：见 WP-09 报告 `14_DevBox_Tool_Source_Audit.md` 逐行缺陷表。

### 2.5 systemd Timer 配置、执行记录与告警机制（`CONFIRMED`）

- 实查 `~/.config/systemd/user/devbox-disk-check.{service,timer}`：
  - 调度频率：`OnCalendar=*-*-* 09,21:00:00`（每天仅跑 2 次，间隔 12 小时，对快速膨胀的 `tmpfs` 完全滞后）；
  - 执行记录（`journalctl --user -u devbox-disk-check*` + `~/.local/state/devbox/disk.log`）：从 11-28 至 12-04 21:13:45（及 23:00:51 手动触发），**每次均输出 `level=OK root=52%..75%`**，哪怕在 `/tmp` 已 `EDQUOT` 时亦然；
  - 告警机制：仅依赖 `notify-send` 桌面通知（在无头 SSH/Multica 守护进程场景下无人可见），且进程永远 `return 0`，无结构化状态输出、无 Multica/Agent 预检集成。

### 2.6 `verification.toml` 的验收盲区（`CONFIRMED`）

- `verification.toml` 仅记录 1 条记录：`[projects."Skyline-Gazer/folixel"]`（2026-11-20，Bun `1.4.4`，`build/vitest/playwright = pass`）。
- **完全未覆盖**：① 6 个 Agent Harness 的自动规则加载与命令采纳；② pnpm v11 / 多版本 Node / 消费者安装隔离；③ `/tmp` `usrquota` 与 `EDQUOT` 故障探测；④ `devbox-clean` 负向安全测试与并发互锁。
