# 06 — PR Review Operations & Escalation Audit：审查反馈治理、Bot 漏检与异常升级

本分册完成 **Audit I**，结合 `PR #39`、`#40`、`#43`、`#44`、`#45` 的全量实读历史与 Multica 源码边界，系统审查 Review Feedback Operations，并对 Vol 17 拟议的 **PR Review Steward** 给出明确架构裁决。

---

## 一、历史 PR 审查实证复盘（`VERIFIED_REMOTE_STATE`）

| PR | 状态与目标 | Bot 审查线程实读 | 核心治理失效现象 |
| :--- | :--- | :--- | :--- |
| **PR #39** (`e6188087`) | **已合并** → `evidence/r2-q-gm-poc` | **32 条线程，0 已解决，32 未解决**（3 Devin + 29 Sourcery，含多条 `High`） | 典型“盲合”事故：`checkpoint.mjs` 并发抢锁缺陷与 `gm-governance.mjs` 摘要伪造漏洞已在 Bot 评论中明确指出，却未被处置即合入，直接埋下后续 37 次 LOCKFIX Run 的祸根。 |
| **PR #40** (`63eae7b9`) | Open / 被替代 → `chore/r2-poc-toolchain` | 23 条线程，19 已解决，**4 未解决**（17 outdated） | 多轮提交导致评论与最新 HEAD 脱节；Sourcery 仍留有关于新租约默认值与测试竞态的未闭环评论；Devin 在 12-03/04 反复提交 7 批异步 Review，人工与 Agent 频繁漏看晚到评论。 |
| **PR #43** (`e7a92142`) | Open / 技术 FAIL → `chore/r2-poc-toolchain` | 17 条线程，5 已解决，**12 未解决**（15 Sourcery + 2 Devin） | **即便 44/44 自测绿灯**，Sourcery 仍精准抓出 3 条 `High`（`koffi` 根目录未安装、SIGKILL 自测子进程漏 `import fs`、崩溃后持久化丢失）及多条 `Medium`（`libc.so.6` 破 Alpine、已释放锁被判 corrupt、轮换丢 `superseded_epochs`）；Devin 抓出 `verify-head-n7.mjs:37` 自授权。**证明 Bot 审查发现的价值被严重低估、漏检频繁。** |
| **PR #44** (`8f95d757`) | Open（Review v1.2.2）→ `dev` | 8 条线程，**8/8 已解决**，CI 全绿 | 正确示范了逐条响应 Sourcery 8 项审查并分类处置（如将 MCP 安全问题拆出到 `Multica-MCP#4`），但也反向证明了 **“所有线程 Resolved + CI 全绿”仍不代表工程内容通过外部审计**。 |
| **PR #45** (`df2d8eea`) | Open（刚由 `THEB-46` 创建）→ **`dev`** | **8 条 Sourcery 评论（6 Medium + 2 Low），0 处理** | **最新鲜的现场失守**：`07:15:13Z` 开 PR，`07:18:06Z` Integrator 仅看 `CI SUCCESS` + `MERGEABLE` 就宣告 Track A “独立核验验收”，**完全漏掉 8 条指出 `verify-lockfix/SKILL.md` 本身验证命令跑不通的 Sourcery 评论**！ |

---

## 二、PR Review Steward 架构评估：有必要设立独立角色吗？

**明确裁决：不需要设立独立常驻角色，也不需要立即建设外部事件驱动 Webhook Bridge；将其收束为“PR 合并前确定性门禁脚本 + 独立 Reviewer 的必做核销职责”（对应 Vol 17 的 Option A 强化版，而非 Option B/C）。**

### 2.1 为什么否定独立事件驱动 PR Review Steward？（基于真实平台边界）
1. **平台事实（`VERIFIED_SOURCE`）**：经直读 Multica 源码 `server/internal/handler/github.go:1311-1321` 与官方中文文档 `issue-wakeups.zh.mdx:59`，Multica 的 GitHub 集成**仅处理 `pull_request`、`check_suite`、`check_run`、`status`、`workflow_run` 五类 Webhook**，**原生完全不支持监听 `pull_request_review`、`pull_request_review_comment` 或 `issue_comment` 事件**！
2. **建设外部 Bridge 的 ROI 为负**：为支持单人主导的 1–2 个并行 W1 PR 而去开发并运维一套 `GitHub Actions -> Webhook -> Multica Autopilot` 桥接器（还需处理 `pull_request_target` 注入安全、幂等去重、Webhook 密钥轮换与防风暴），属于典型的**再造控制面（Meta-engineering）**。
3. **防止无限轮询与 Bot 噪声风暴**：若按评论事件逐条唤醒 Agent，Devin/Sourcery/CodeRabbit 分批到达的 15 条异步评论将触发多次无效 Run 与重复派发。

### 2.2 零新增角色的确定性解法（G2/G3 Review-Gate Check）
在 PR 进入独立 Review（G2）及最终 Merge 前（G3）这两个离散节点，执行一段 **30 行只读确定性脚本**（基于 `gh api graphql` 分页拉取全部 `reviewThreads`、`reviews`、`issue_comments` 与 `check-runs`）：
1. **自动全量盘点**：列出目标 PR 当前 `headRefOid`、所有 `isResolved == false` 的线程（含作者、路径、行号、是否 `isOutdated`）及最新 `check-runs`；若存在未分诊线程，脚本直接返回非零退出码（阻止 Integrator/Reviewer 像 `THEB-46` 那样盲宣验收）。
2. **等待异步 Bot 收敛窗口**：提交新 commit 后设定固定短静默等待（如 3–5 分钟或等待 `Sourcery review` / `Devin` check-run 进入 `completed`），**汇总打包一次分诊，而不是来一条评论跑一次 Agent**。

---

## 三、Review 评论分诊、重复根因与异常升级决策树

针对 Audit I 的全部操作性问题，建立**精简、可执行、防死循环**的 7 项规则：

| 操作性问题 | 确定性处置规则（替代冗长角色流程） |
| :--- | :--- |
| **1. 如何判定某条 Thread 不再需要继续修复？** | 仅当满足以下四类**带证据的终态判定之一**，并由独立 Reviewer（非 Builder 本人）在线程回复证据链接后方允许 Resolve：① `VERIFIED_FIXED`（给出修复 commit SHA + 复测输出）；② `FALSE_POSITIVE`（给出源码/运行反证）；③ `DUPLICATE`（链接至主发现 ID）；④ `DEFERRED_ACCEPTED`（仅限非安全/非硬门禁的 `PREEXISTING` 或 `OUT_OF_SCOPE`，且已建跟踪 Issue）。**严禁 Builder 自行批量 Resolve 隐藏未修缺陷。** |
| **2. 如何识别真正的重复根因（防止计数失真）？** | 按 **`(影响的不变量/文件路径, 故障机制指纹)`** 归并，而不是按 Bot 评论数或 Run 数计数。同一根因在不同行/不同 Bot 处报出的多条线程共享同一 `root_cause_id`；外部供应商 500 或环境崩溃不计入技术修复失败次数。 |
| **3. 什么时候暂停普通修复并做 RCA（Architect 介入）？** | 严格执行 `pstack` **Attack the Premise** 规则：**同一根因连续 2 次修复未通过同一验证项**，或涉及**安全边界/共享接口契约冲突/无法稳定复现**时，立即停止 Builder 盲修，强制输出 1 页只读 RCA（含被证伪的前提与最小重构建议）。 |
| **4. 什么时候换更强/更专业 Builder？** | 仅当 RCA 确认根因清晰且原 Builder 明显缺乏该领域能力（如复杂 Astro SSR/CSS 布局或安全边界）时，由 Owner 批准移交至更高能力路线，并附上精确基线 SHA、失败复现脚本与已排除假设；**绝不在未做 RCA 时盲目换贵模型碰运气**。 |
| **5. 什么时候拆分 PR / 允许延期？** | **允许拆分**：独立验证确认子改动完全不包含阻塞缺陷且满足自身独立合同（例如把 `verify-lockfix` 文档与核心代码拆开，或 W1 五个模块天生拆为 5 个独立 PR）。**允许延期**：仅限 `PREEXISTING` 或 `OUT_OF_SCOPE` 且**不违反当前硬安全/隐私/数据完整性门禁**的发现，建 Issue 登记后方可放行。 |
| **6. 什么时候必须 `TERMINAL_BLOCKED`？** | 满足任一条件立即终止自动推进并上报 Owner：① 同一根因机制级修复失败 1 次（在 RCA 之后）；② 单 PR 技术修复轮次达到硬上限（建议 **3 轮**）；③ 涉及冻结产品合同变更、安全豁免或超预算支出。**最终技术裁决归独立 Reviewer，最终范围/豁免/合并裁决归 Owner。** |
| **7. 如何处理晋升前“迟到 Review 到达”的竞态（TOCTOU）？** | 认清技术边界：**Git Ref CAS（`--force-with-lease`）只保护分支指针，不保护 GitHub Review Thread 状态！** 正确应对分两层：① 合并前由合并执行者（Owner/Promoter）在 GitHub 启用 `BLK-07 L1` 的 `required_review_thread_resolution: true`（服务端强制：只要合并瞬间有未解决线程，GitHub 服务端直接拒合！）并重新拉取 `headRefOid` 与最新线程快照；② 若迟到有效安全缺陷在合并**之后**才到达，立即停止下游释放（如 W2 集成），开启定向热修 PR，不假定无损自动回滚。 |

> **关键发现**：`BLK-07 L1` Ruleset（`28622917`）**已经开启了 `required_review_thread_resolution: true`**！如果把同样的 PR + `required_review_thread_resolution: true` 规则扩展到 `L3a` 规范分支，就能以**零自研代码、服务端原子强制**直接堵住 `PR #39` 带着 32 条未解决线程合并以及合并瞬间迟到线程的 TOCTOU 窗口！
