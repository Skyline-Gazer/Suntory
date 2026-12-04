# 宿主机只读检查及 W0 历史核销准备

状态：STAGE_0_PREPARATION_ONLY。Owner 已批准阶段 0 的准备工作，不批准后续实施、合并、关闭旧 PR、修改任务状态/权限/凭据/Runtime、主机清理、新模型运行或 W1 释放。本文属于独立历史/实施草案，不是当前产品行为或生效合同。

W0 为基础准备阶段。Neon 历史本机报告：根盘约 75% 空间，独立 tmpfs 约 80% 空间/88% inode；五个 astro dev 为活跃孤儿进程而非内核僵尸；状态可能变化，本轮无法直接访问宿主机，不把历史报告当实时实测。仅准备如下核查，不执行远程清理。

## 主机只读清单

在实际 Multica 主机、经授权直接会话中：
- df -h / df -i：区分根盘与 tmpfs 挂载、空间与 inode、工作目录所在文件系统；检查实际配额和故障日志（EDQUOT 不等于单纯磁盘满）。
- ps -eo pid,ppid,pgid,stat,etime,comm：确认孤儿进程的归属、进程组、对应工作包及活 Run；不输出命令行中的凭据。必要时只读核对打开文件、工作目录、监听端口，不抄录隐私路径。
- git worktree list --porcelain、每个相关 worktree 的 git status --porcelain=v1、分支与 HEAD、远端已推 SHA：标记 dirty/untracked/未推提交/取证文件；不 reset/clean/stash/删除/kill。
- 对照活 Run、残留 wakeup、磁盘占用与任务关系，形成对象、归属、是否仍用、是否有未恢复成果、可释放容量、最小处置、回退措施清单。单独批准后才清理；不改全局 Daemon GC，不因 tmpfs 历史压力冻结独立根盘任务。

## W0 历史账实核销

| 单 | 当前看板读回 | 已知证据与待核验 |
|---|---|---|
| THEB-28 | todo | 当前/历史协调容器；先列出活跃路由、残留 wakeup、交接目的、已验收产物；先迁移再另批归档 |
| THEB-29 | done | task-dispatch@cf174c97ae0db7abcedd78614b83e21db93fe8da 已验收勘误 E-R2-002；核对权威回执，不重跑 |
| THEB-32 | done | chore/r2-poc-toolchain@b4051d41c3127701be5951ced9cf8dfd6b215897；核对既有验收回执，不重跑 |
| THEB-35 | todo | 既往零 Run，不由 W0 总验收自动写 PASS；核对是否存在有效外部产物及独立接受记录，若无记 NOT_VERIFIED |
| THEB-37 | in_review | 精确交付 SHA、独立复审及 Owner 既有接受回执待逐单核对；不能依据状态推断已通过 |
| THEB-38 | blocked | 原专项归档方案见 [05](05_LOCKFIX_Archive_Plan.md)，待勘误/后续授权 |

核销表最小字段：任务 ID、实际状态/Run、已接受 artifact SHA（没有则 UNKNOWN）、独立复审与授权证据、残留唤醒、拟议状态、影响范围。不得修饰或补造历史状态。W0 看板核销与 W1 准备可并行；真正共同前置仍需证据满足。当前仅准备，未运行本机命令、未迁移路由、未更改任务。
