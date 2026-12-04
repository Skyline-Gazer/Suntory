# 15 — 清理安全契约（Cleanup Safety Contract & Worktree Finalizer）

**工作包**：WP-09 §3、§4、§8、§10  
**状态**：`CONTRACT_SPECIFICATION / NOT_YET_IMPLEMENTED`（Phase B 编码实现与测试甲板的唯一合规准绳）。

---

## 1. Fail-Closed 总原则

- 默认只读（`scan` / `report` / `dry-run`）；任何状态读取失败、权限不足、网络不可达、归属不明、计划过期或校验异常，**一律拒绝删除并保持目标原地不动**。
- 严禁依据模糊名称、宽泛 glob、目录年龄或磁盘占用直接执行删除；禁止传递 `git worktree remove --force`、`git add -A`、`git push --all` 或 `git push --force`。

---

## 2. 四维强制安全门禁（对应 WP-09 §3.1–§3.4）

### 2.1 路径包含与文件系统边界（Path Containment）
1. **显式回收根路径 Allowlist**：仅允许 `config.toml` 白名单内规范根路径（如 `~/workspace`、`~/multica_workspaces`、`~/.gemini/antigravity-cli/worktrees`、及显式授权的 `/tmp` 子对象），拒绝空路径、`/`、`~`、父目录（`..`）及任意白名单外路径。
2. **禁止跟随越界 Symlink 与挂载边界穿越**：先 `lstat` 确认目标自身及父链不是符号链接；验证 `os.stat(target).st_dev == os.stat(allowlist_root).st_dev`，严禁跨挂载点操作。
3. **TOCTOU 设备/inode 原子复核**：从规划（`dry-run`）到执行（`apply`）前夕，必须在 `O_NOFOLLOW` / `dir_fd` 边界下重新核对 `(st_dev, st_ino)` 与白名单根本身未被替换，不依赖字符串前缀匹配。

### 2.2 Git 成果保全（Git Preservation）
逐 Worktree 必须全部通过以下 10 项核验方有资格进入清理：
1. Repository 身份一致（`common_dir` 与主仓匹配）；2. Branch 与 `HEAD` 完整 40 位 SHA；3. `git status --porcelain` 零 staged/unstaged 改动；4. 零 untracked 文件（或经明确非敏感备份且经核验）；5. 零 `git stash list` 残留；6. Detached HEAD 必须被已验证远端分支包含；7. 零本地独有/悬空关键 Git 对象（`ahead == 0`）；8. Submodule 状态核验（含未初始化/已初始化模块均不强删）；9. 关联任务所需 Evidence 已写入持久化独立目录；10. **在线远端可达性实证**：通过 `git ls-remote origin` 或等价只读查询确认远端真实存在包含 `HEAD` 的引用（远端不可达直接 fail-closed 拒绝，**`git status` clean 与本地缓存均不等于已远端保全**）。

### 2.3 运行态安全（Runtime Safety）
仅当以下全部为真时方允许清理：
1. 关联 Multica Issue **不存在 `running` Run**；2. **不存在 `queued` Run**；3. 不存在待接管、待重试或依赖原 worktree 恢复的挂起状态；4. `/proc`（`cwd`、`cmdline`、`maps`、`fd`）零活跃进程占用；5. 无其他任务对该本地路径的显式依赖；6. 已获取全局清理互斥锁，无 Multica Native GC 并发竞争。**仅凭 Issue 状态为 `done` 绝不构成删除充分条件；读取 Multica 状态失败/离线时必须拒绝删除。**

### 2.4 并发互锁（Concurrency Safety）
- 详见 `17_Concurrency_and_Lifecycle_Safety.md`：采用持久化独立目录锁 + `flock` + 持锁者元数据（启动时间戳/主机/命令）+ 每次删除前复核目标 `HEAD`、目录 `(st_dev, st_ino)` 与活跃任务状态。

---

## 3. Worktree Finalizer 规范（复用 `devbox-clean`）

不另建竞争性 GC，直接在 `devbox-clean` 扩展 `finalize` 子命令：
- **候选接口**：
  - `devbox-clean finalize --issue <ID> --dry-run [--json]`
  - `devbox-clean finalize --issue <ID> --apply --plan-id <PLAN_ID> [--json]`
- **十项强制行为**：
  1. 识别整个 Work Package 生命周期（含跨 Builder/Reviewer/Integrator 多目录），而非单次 Run；
  2. 核验必要独立 Review/Acceptance 已在 Issue 或 PR 闭环；
  3. 逐目录核验 Git 远端可达性与持久化 Evidence 已落盘；
  4. 检查下游任务（如 W2 集成）是否依赖该本地目录；
  5. 输出带 `plan_id` 的精确处置清单（含区分可独立剥离的 `node_modules`/`dist` 与整目录移除）；
  6. 仅处理已获得回收资格的条目，其余返回 `BLOCKED` / `PROTECTED`；
  7. 对 Multica 托管工作区优先通过经验证安全的原生生命周期边界或与原生 GC 互斥后处理；
  8. **重复调用幂等**：已核销且不存在的目录返回 `ALREADY_CLEANED`（退出码 `0` 或明确幂等码，不报错崩溃）；
  9. 返回机器可读 JSON 状态（`QUALIFIED_CLEANED` / `ALREADY_CLEANED` / `REJECTED` / `PROTECTED` / `UNKNOWN` / `ERROR`）；
  10. 写入位于 `~/.local/state/devbox/audit-trail.jsonl` 的持久化审计记录（永不随 worktree 删除）。
- **边界防护**：严禁通过伪造 Issue `done` 状态触发清理；若发现 Multica 原生 GC 会在成果未保全前（如 14d 超时）自动删目录，必须在生命周期协调中提前保全或冻结提示（见 `17` 册）。

---

## 4. Dry-Run / Apply 一致性与可观测性（WP-09 §8 & §10）

- `dry-run` 必须生成不可变 JSON 计划文件（含 `plan_id`、生成时间、每条目路径/设备号/inode、`git_head`、回收原因、保全证据、任务状态、预计释放字节与 inode、受保护清单及失效条件）。
- `apply --plan-id <id>` 执行前逐项复核当前 `(st_dev, st_ino)`、当前 `git_head`、Multica 活跃/排队 Run 及授权范围；**任一项变化则整份或该条目计划失效（`PLAN_STALE_REJECTED`）**，严禁按过期清单删除。
- 异常中断时必须输出精确的 `processed` / `unprocessed` / `failed` / `retained` 四分清单。
- 审计日志（`~/.local/state/devbox/audit-trail.jsonl`）记录时间戳、调用来源、工具源码 SHA、策略版本、Issue/Run ID、目标路径、判定结果、拒绝原因、前后容量与退出码，**脱敏且不含任何凭据**。
