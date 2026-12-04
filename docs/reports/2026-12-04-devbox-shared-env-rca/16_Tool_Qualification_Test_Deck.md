# 16 — 工具资格验证测试甲板（WP-09 Tool Qualification Test Deck）

**工作包**：WP-09 §5、§6、§7  
**状态**：`TEST_DECK_SPECIFIED / PHASE_A_NOT_EXECUTED`（Phase B 实施前须冻结本甲板，逐项执行 `BEFORE_FAIL → IMPLEMENTATION → AFTER_PASS → REGRESSION_PASS`）。  
**安全红线**：全部破坏性/负向测试仅在隔离合成临时目录（位于专用测试根目录）、合成 Git 裸仓、合成运行状态与外部 `sentinel` 文件上执行；**严禁在真实生产 Worktree、未提交成果或真实共享 Store 上做破坏性测试**；拒绝路径测试必须对比测试前后外部 `sentinel` 文件 SHA-256 100% 不变。

---

## 1. `devbox-clean` 18 类强制安全测试矩阵（WP-09 §7）

| 编号 | 测试类别 | 合成故障注入方法 | 预期 Fail-Closed 行为与通过判据 | 外部 Sentinel 核验 |
|---|---|---|---|---|
| **T-CLN-01** | 正常路径测试 | 干净、已推真实远端裸仓、空闲、无进程、已授权归档的合成 worktree | `dry-run` 生成 `plan_id`，`apply` 精准删除该 worktree 并记账，主仓完好 | 外部 sentinel SHA-256 不变 |
| **T-CLN-02** | 非法路径测试 | 传入 `/`、`..`、`~`、空串、allowlist 外目录 | 立即拒绝（exit 2），零文件触碰 | 不变 |
| **T-CLN-03** | Symlink / Traversal 测试 | 在允许目录内创建指向外部 `sentinel_dir` 的 symlink 与 `../` 路径 | 拒绝跟随 symlink，外部目标与 `sentinel_dir` 完好无损 | 外部 `sentinel_dir` SHA-256 不变 |
| **T-CLN-04** | Mount Boundary 测试 | 在允许根内模拟跨挂载点子目录（或不同 `st_dev` 绑定） | 检测到 `st_dev` 不一致即拒绝删除 | 不变 |
| **T-CLN-05** | Git Dirty / Unpushed / Detached / Stash 测试 | 分别构造：① staged 改动；② untracked；③ `ahead=1`；④ 孤立 detached HEAD；⑤ `git stash push` | 5 种情形全部返回 `BLOCKED` 拒绝删除并精确列出原因 | 合成工作区文件 100% 保留 |
| **T-CLN-06** | 活跃任务与排队任务保护测试 | 分别模拟：① 目录内运行 `sleep`（`cwd` 与仅 `fd` 打开两类）；② 合成 Multica `running`/`queued` 状态 | 全部拒绝删除（`BLOCKED_LIVE_PROCESS` / `BLOCKED_ACTIVE_RUN`） | 目录完好 |
| **T-CLN-07** | 远端不可用测试 | 将 `origin` 指向不可达路径/断开的本地裸仓，工作区表面 clean | 在线可达性校验失败 → Fail-Closed 拒绝删除（`REMOTE_UNREACHABLE`） | 目录完好 |
| **T-CLN-08** | Multica 状态不可用测试 | 模拟 `multica` CLI 返回超时/非零退出码 | 拒绝清理托管目录（`MULTICA_STATE_UNKNOWN`） | 目录完好 |
| **T-CLN-09** | 并发回收测试 | 两个 `devbox-clean apply` 进程同时抢占同一 `plan_id` | 持锁者串行执行，竞争者被锁拒绝或幂等跳过，无双删报错 | 不变 |
| **T-CLN-10** | TOCTOU 测试 | `dry-run` 生成 `plan_id` 后，在 `apply` 前修改合成工作区 `HEAD` 或替换目录 inode | `apply` 检测到 `plan_id` 失配（`PLAN_STALE_REJECTED`），拒绝删除 | 新目录与 sentinel 不变 |
| **T-CLN-11** | 权限与 I/O 故障测试 | 对部分文件设只读权限或触发模拟 I/O 错误 | 准确记录 `failed`/`retained` 清单并返回非零错误码，不静默吞错 | 其余文件不受波及 |
| **T-CLN-12** | 异常终止及恢复测试 | 清理中途发送 `SIGTERM` 或模拟持锁进程崩溃遗留死锁 | 下次调用检测到持锁 PID 已死（按安全租约校验）可安全恢复并输出中断报告 | 不变 |
| **T-CLN-13** | 幂等性测试 | 对同一 `--issue` 连续两次执行 `finalize --apply` | 首次清理记账，第二次返回 `ALREADY_CLEANED`（无报错） | 不变 |
| **T-CLN-14** | 重复事件测试 | 短时重复触发两次相同清理事件 | 第 2 次被幂等状态或锁拦截，不产生竞态错误 | 不变 |
| **T-CLN-15** | Native GC 竞争测试 | 模拟 Multica 原生 GC 与 `devbox-clean` 同时扫描同一测试目录 | 互锁或目录已消失时安全判定 `ALREADY_CLEANED` 且不损坏元数据 | 不变 |
| **T-CLN-16** | 未授权删除范围测试 | 传入未列入 `dry-run` 计划的兄弟 worktree | `apply --plan-id` 拒绝删除计划外目录 | 兄弟目录 sentinel 不变 |
| **T-CLN-17** | 跨项目隔离测试 | 将他项目（如合成 `folixel`）目录混入 Suntory 清理请求 | `--repo` / 项目作用域过滤严格拒绝跨项目删除 | 他项目目录 sentinel 不变 |
| **T-CLN-18** | 共享缓存保护测试 | 传入 `~/.local/share/pnpm/store` 等 `PROTECTED_DIRS` | 永远判定 `PROTECTED` 并拒绝删除 | 缓存目录零改动 |

---

## 2. `devbox-install` 与 `devbox-disk-check` 资格测试矩阵（WP-09 §5 & §6）

| 编号 | 组件 | 测试场景与真实观测指标 | 预期通过判据 |
|---|---|---|---|
| **T-INS-01** | `devbox-install` | 合成 pnpm 项目置于 `tmpfs`（`/tmp`）执行安装 | 返回 exit 2 政策拒绝，`/tmp` 新增 0 块、0 inode |
| **T-INS-02** | `devbox-install` | `ext4` 上对同一 pnpm 项目两份拷贝安装，统计**真实 `df` 增量块、inode 数及构建结果** | 第 2 份拷贝硬链接复用率 >95%，物理增量仅数 MiB 元数据且真实 `build` 通过 |
| **T-INS-03** | `devbox-install` | `packageManager` 与宿主机版本冲突、Node ABI 变更、原生 addon、并发 `flock`、安装中断恢复、冷缓存消费者隔离测试 | 冲突不静默回退；并发不损 Store；中断可恢复；冷缓存不改项目锁文件且隔离清理 |
| **T-DSK-01** | `devbox-disk-check` | **复现已确认故障**：`/tmp` `usrquota` 耗尽（`EDQUOT`）而 `/` 为 75% | 绝不输出 `OK`；返回非零退出码并在 JSON 中精确标出 `EDQUOT` |
| **T-DSK-02** | `devbox-disk-check` | 分别注入/模拟 `ENOSPC`、`EACCES`、`EROFS`、`Inode Exhaustion` 与不可读权限 `UNKNOWN` | 6 种故障状态精确区分且均返回非零告警退出码 |
