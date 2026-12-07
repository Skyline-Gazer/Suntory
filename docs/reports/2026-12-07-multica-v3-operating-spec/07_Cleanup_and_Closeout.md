# 07 — Cleanup & Closeout

## 1. 职责与安全

C 负责本 WP 内资源生命周期；GC 负责项目级分支、跨 WP 资源、跟踪和证据收敛；QA 核验不损坏验收/恢复证据。不要新增独立常驻 Cleanup Agent；需要大规模历史清理时可以另设明确范围、授权与验收的真实工程 WP。任何远端删除、生产配置或其他不可逆操作必须有适用授权，遵守现行 rules/safety.md。

DevBox 历史资源事件见章 01。已批准环境约束是大型临时工程/缓存走指定 ext4 workspace，而不是 /tmp tmpfs；实施前回读实际环境、挂载、用户块配额及 inode。共享 npm/pnpm store 与临时 worktree 不同，不能盲目删除共享依赖。不要复制账号凭证到 GitHub 证据。

## 2. 分包级

- 开工记录工作目录、分支、owner、共享资源与保留策略。内部子进程、临时文件、锁、build outputs 由 C 自己管理，不要求报告每个 Subagent。
- 提交验收前保存实际 remote checkpoint、contract/base/head、PR/CI/evidence、恢复入口；确保已声明停止的 writer/lease 真实停止/释放，不在 QA 期间修改其验收快照。
- 清理仅限自身授权、可再生、不影响证据/当前 Session 的临时项；先核验是否为活跃工作目录、未提交/未推送、共享 cache、下载的唯一输入、保留产物或恢复点。不得通过 rm -rf 模式猜测范围。必要时保留并记录理由。
- Run 失败或中断不能自动销毁工作目录；先 checkpoint/push 合法工作并保留恢复线索，隔离受影响资源。确认 Git 远端有效可达，不以本地 commit 代替远端保存。

## 3. 项目级分支及工作记录收敛

GC 按授权、真实 ref 与依赖逐项判定 KEEP / ARCHIVE_THEN_RETIRE / HOLD。活动 PR 的 source/base、canonical 依赖、冻结产物来源、release/rollback anchors、未知/dirty worktree 或未推送工作不得退休。Archive 记录原 ref、完整 tip SHA、不可变 archive ref/摘要、相关 PR/Issue/WP、保留目的和实际保护。删除前重新核对 tip 无漂移、已归档可达、下游不再依赖原 ref、旧 writer 已停、授权明确；保护策略的控制验证使用专用 disposable probe，仅在批准范围内测试，禁止删除真实 archive tag 作为探针。若不能证明保护或可达性，保留原 ref。任何临时规则例外须独立授权、最小范围、恢复并实际回读；不得用广域 bypass 清理。每项操作记录结果并读回真实状态，不以旧分支计数推断已执行。

对 GitHub Issue、Projects、Multica 和依赖的收敛按章 06；不能因行政同步触发新 Run。历史记录/证据保留策略由适用授权与工程需求决定；本方案不发明保留周期或自动删除计划。

## 4. 必要 vs 可延期收尾

必要项：成果/恢复证据持久化，已接受交付真实可追溯，写入所有权与关键锁/资源安全释放，相关状态及依赖一致，适用审查记录齐全。缺必要项，则 ACCEPTED_PENDING_CLOSEOUT 或 BLOCKED，禁止假 DONE，相关资源/依赖按合同约束不得错误释放。G5a 在实际交付、证据和必要安全收尾满足后准许终态收敛，不预要求终态标签已写入；G5b 检查实际关闭/状态回读。下游依赖释放按章 04/06 的条件执行，不将未来下游 Run 作为上游 G5b 必要证据。

非必要 housekeeping：例如保留一处已安全隔离且不影响其他工作的历史 worktree 等，须登记 owner、理由、授权与处置，不阻塞无关可交付 WP。取消/替代包使用单独处置回执，不伪装接受。可延期不等于授权删除。

## 5. Closeout verification matrix

| ID | 检查 | 证据 |
| --- | --- | --- |
| CL-01 | 成果、合同、验收、产物/回退点已保存 | exact SHA/digest + URL |
| CL-02 | 无冲突 writer、需释放的锁/工作目录安全 | run/lease/ref/cleanliness readback |
| CL-03 | 清理权限与实际范围明确，未删除未推送/共享/证据 | per-item disposition |
| CL-04 | 归档与退休适用时逐 ref 验证 | tip、保护、可达、actual result |
| CL-05 | Issue/Project/task/PR 对齐及相关依赖真实状态 | 章 06 reconciliation receipt |
| CL-06 | 未完成收尾分类、owner、影响明确 | exceptions/debt |

无适用归档时 CL-04 可按合同证据记 N/A；不能把未执行必要清理记 PASS。GC 在 G5 汇总实际回执，QA 核对必要证据。
