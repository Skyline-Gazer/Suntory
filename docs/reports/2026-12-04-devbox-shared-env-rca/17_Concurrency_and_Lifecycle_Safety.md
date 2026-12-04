# 17 — 并发与生命周期安全设计（Concurrency & Lifecycle Safety）

**工作包**：WP-09 §3.4、§4  
**状态**：`DESIGN_SPECIFIED / NOT_VERIFIED`

---

## 1. 锁的所有权、作用域与崩溃恢复规则

- **锁文件位置**：位于持久化目录 `~/.local/state/devbox/locks/`（`ext4`，永不放 `/tmp`，避免 `EDQUOT` 导致连锁都无法创建）。
- **两级互斥作用域**：
  1. **全局清理锁（`clean.lock`）**：所有 `devbox-clean apply`、`finalize --apply` 与 `tmp-clean` 必须持有内核 `flock(LOCK_EX | LOCK_NB)` 排他锁（非阻塞抢锁失败立即退出并返回 `LOCK_CONTENDED`，绝不固定 `sleep` 等待）。
  2. **共享 Store 锁（`store-<backend>-<major>.lock`）**：`devbox-install` 与任何 `store prune` 按包管理器+主版本持锁。
- **持锁元数据结构**：持锁成功后向锁文件写入 `{pid, proc_starttime_ticks, uid, cmd, acquired_at_utc}`（注意：**仅凭 PID 不足以防 PID 复用，必须校验 `/proc/<pid>/stat` 第 22 字段进程启动时间 `starttime` 与命令行匹配**）。
- **崩溃恢复**：因采用内核 `flock`，进程崩溃或被 `SIGKILL` 杀死后操作系统内核自动释放文件锁；但 `devbox-clean` 仍需在下次启动时检查持久化 `audit-trail.jsonl` 是否存在未闭合的 `PLAN_STARTED` 记录，输出异常恢复摘要后再接受新计划。

---

## 2. 八大并发与竞态场景防护矩阵（WP-09 §3.4）

| 并发场景 | 危险窗口 | 确定性防护机制 |
|---|---|---|
| 1. 清理计划生成后任务被重新派发 | `dry-run` → `apply` 间隙 Multica 派发新 Run | `apply` 持锁后**重新实时查询** `multica issue runs <id>` 与 `/proc`，若发现 `running`/`queued` 立即使旧 `plan_id` 失效（`PLAN_STALE_REJECTED`） |
| 2. 清理开始前 `HEAD` 或目录变化 | `dry-run` 后用户/Agent 新增提交或替换目录 | `apply` 逐条目复核当前 `git rev-parse HEAD` 与 `(st_dev, st_ino)`，任一不一致立即拒绝 |
| 3. 两个清理进程并发操作 | `systemd` timer 与人工或 Finalizer 同时运行 | `clean.lock` 内核 `flock(LOCK_EX | LOCK_NB)` 保证单写者，第二进程立即退出 |
| 4. Multica Native GC 与 `devbox-clean` 并发 | 每 2 小时原生 GC 与 `devbox-clean` 同时扫描 `~/multica_workspaces/` | ① 若操作 Multica 托管目录，先读任务运行态并由 `git worktree` 原生机制配合检查；② 若目录已被原生 GC 移除，判定 `ALREADY_CLEANED`（幂等不报错）；③ 若原生 GC 可能在未保全前删除，见 §3 生命周期边界修正 |
| 5. 清理期间收到重复事件 | Webhook/wakeup 重试触发多次 `finalize` | 持锁串行 + `audit-trail.jsonl` 幂等键检查，第二次直接返回 `ALREADY_CLEANED` |
| 6. 进程异常终止 | `apply` 中途收到 `SIGTERM`/`SIGINT` | 注册信号处理器完成当前单个 worktree 原子步骤后退出，输出已处理/未处理/保留清单 |
| 7. 锁持有进程崩溃 | `SIGKILL` 强杀 | 内核自动释放 `flock`；审计账本标记上次运行 `INTERRUPTED` |
| 8. 过期锁与有效活跃锁 | 判断锁是否有效 | **不使用"超时强制删锁文件"**（防止删锁破坏 `flock` inode 同一性）；完全依赖内核 `flock` 活跃性，仅把元数据用于诊断展示 |

---

## 3. Multica 原生 GC 生命周期边界评估（WP-09 §4 硬要求）

- **风险核实（`CONFIRMED`）**：Multica `0.14.0` 默认对 `done`/`cancelled` Issue 保留 `24h`、对非活跃已完成 task 保留 `14d`（即使 Issue 未关闭），并在到期后**直接清理整个目录**——它**不会**在清理前自动校验远端 `git ls-remote` 或 `git stash` 或独立 Evidence 归档！
- **修正边界（`PROPOSED`）**：
  1. **不伪造 Issue `done`**：严禁通过将未完成任务标 `done` 触发清理；
  2. **前置保全原则**：在任何 `Issue` 转入 `done`/`cancelled` 之前（或任务失败阻塞后 `14d` 到期之前），Builder 与 `devbox-clean finalize --issue ID` 必须先完成 `git push` 至授权分支（或私有 `git bundle` + Evidence 归档至 `~/.local/state/devbox/evidence/`）；
  3. **若原生能力无法阻断未保全数据的 14 天到期清理**：在 Phase B 验收未证实前，对于有未推送重要工作且长期挂起（`blocked` > 10 天）的目录，须通过独立私有 `git bundle` 备份至 `~/workspace` 外部备份区，**绝不宣称单靠新增一个 `finalize` 命令就能阻止原生 GC 14 天清理**。
