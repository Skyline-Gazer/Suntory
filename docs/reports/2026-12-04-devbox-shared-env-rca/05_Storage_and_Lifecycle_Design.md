# 05 — 存储分层与生命周期治理设计（Storage & Lifecycle Design）

**关联追踪**：`MC-STORAGE-01`、Issue `#28`、`#47`、PR `#51`

---

## 1. 四类目录严格分层与挂载点契约

| 存储类别 | 规范位置（挂载点） | 生命周期与保留规则 | 允许内容与绝对禁区 |
|---|---|---|---|
| **1. Workspace（工作区）** | `~/workspace/<repo>`（主仓）<br>`~/multica_workspaces/`（Multica 托管）<br>`ext4` (`/dev/sda2`) | 主仓永久保留；Multica 托管按任务终态 + `devbox-clean finalize` / 原生 GC 回收；**绝不在 `/tmp` 建长期 worktree** | 源码、Git worktree、经 `devbox-install` 硬链接的 `node_modules` |
| **2. Cache（共享存储与缓存）** | `~/.local/share/pnpm/store/{v3,v10,v11}`<br>`~/.bun/install/cache/links`<br>`~/.npm`<br>`~/.cache/ms-playwright`<br>`ext4` (`/dev/sda2`) | **受保护资产（`PROTECTED`）**，禁止清理脚本以腾空间为由删除；仅允许包管理器原生安全的 `store prune` 且须持 Store 锁 | 只读内容寻址包文件、浏览器二进制；**禁止在 `/tmp` 建立 `.pnpm-store`** |
| **3. Scratch（临时运行区）** | **轻量/短命临时文件**（无完整依赖树）：`/tmp`（`$TMPDIR`，受单 Run TTL 约束）<br>**重依赖 PoC / 消费者测试**：`~/workspace/.scratch-ext4/`（`ext4`，同盘硬链接） | `/tmp` 仅存秒级/分钟级进程临时文件与单次锁/socket；`~/workspace/.scratch-ext4/` 随任务结单/验收通过后立即回收或剥离 `node_modules` | **禁止**在 `/tmp` 克隆含完整 `node_modules` 的项目、建 `.pnpm-store` 或存放需长期保留的证据 |
| **4. Evidence（证据归档区）** | `~/.local/state/devbox/evidence/` 或仓库 `docs/evidence/`（`ext4`） | **长期保留**；仅存脱敏日志、SHA-256 清单、测试摘要 JSON/TSV 与 Git bundle | **严禁把 `node_modules`、`dist`、`.astro`、Playwright 缓存混入 Evidence 目录**（杜绝 `/tmp/suntory-track-b-evidence.l2fneP` 2.28 GiB 事故重演） |

---

## 2. `devbox-*` 与 Multica 原生 GC 的清晰责任边界

| 责任主体 | 管辖范围 | 明确职责 | 绝对不做的越权操作 |
|---|---|---|---|
| **Multica 原生 GC（`0.14.0+`）** | `~/multica_workspaces/` 及其 `.repos/`、任务专用私有 `TMPDIR` | 1）管理已 `done`/`cancelled`（24h）与非活跃任务（14d）worktree 回收；<br>2）管理 Run 级私有 `TMPDIR` 与可再生构建目录（12h）；<br>3）保留活跃任务与 `local_directory` 保护 | 不接管 `~/workspace/` 手动工作区；不修改全局默认 TTL 作为清理 `/tmp` 的捷径 |
| **`devbox-clean`（含 `finalize`）** | `~/workspace/`、授权临时实验区、`/tmp` 逃逸残留、以及与 Multica 协同的受控终结清理 | 1）按 WP-09 Fail-Closed 合同治理手动与直接会话 worktree；<br>2）清理 `/tmp` 孤儿临时文件与误建缓存（如 `/tmp/.pnpm-store`）；<br>3）`finalize --issue ID` 在核验 Git 远端保全+证据+无活/排队 Run 后触发受控回收或剥离可再生 `node_modules` | 不在未确认 Multica 活/排队 Run 与竞争锁前直接删 `~/multica_workspaces/` 下的在制品 |
| **`devbox-disk-check`** | 全宿主存储健康（`/` `ext4`、`/tmp` `tmpfs`、用户配额 `usrquota`、inode、真实可写性） | 定期探针 + 安装/派发前预检，输出机器可读 JSON 与非零告警退出码 | 不执行任何删除或安装操作 |

---

## 3. 宿主资源监控升级设计（复用 `devbox-disk-check`）

针对 `01`/`02` 实证的盲区，升级后的探针必须同时检查以下 5 维（任意项超阈值或探针失败即返回非零退出码并输出结构化 `JSON`）：
1. **物理根盘 `/`（`ext4`）**：块使用率（warn `85%`, high `90%`, critical `95%`）与 inode 使用率；
2. **`/tmp`（`tmpfs`）挂载与全局容量/inode**：独立阈值（warn `70%`, high `80%`, critical `90%`）；
3. **当前 UID 用户配额（`usrquota`）**：通过 Python `ctypes` 调用 Linux `quotactl(Q_GETQUOTA)` 或解析内核配额接口（**不依赖外部 `quota` 命令**，本机已确认 `quota` CLI 未安装！）；若无法读取配额，明确报告 `UNKNOWN` 而非 `OK`；
4. **真实可写性探针（`< 4 KiB` 原子创建并立即删除）**：同时探测 `~` 与 `/tmp`（若权限/配额失败精确区分 `EDQUOT`、`ENOSPC`、`EACCES`、`EROFS`）；
5. **调度与集成**：将 systemd user timer 从 12h 缩短为 **每 15 分钟**（轻量纯 stdlib 执行 `< 50ms`），失败时写持久化 `~/.local/state/devbox/disk.log` 与 `health.json`，供 `devbox-install` 与 Multica 任务前置预检直接读取（彻底摆脱对 `notify-send` 的单一依赖）。
