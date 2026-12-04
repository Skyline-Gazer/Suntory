# 08 — Alternative Architectures：N7 与工程交付备选架构深度对比

本分册完成 **Audit D**，系统对比 5 种架构方案（Option A/B/C/D 及独立提出的推荐方案 **Option E**），严格区分**安全目标（N7 不变量 I1–I4）**与**具体实现**。

> **三条不可违反的现实边界前提（已在本机与远端实证）**：
> 1. **Git Worktree 本身不提供访问控制**——所有 DevBox Agent 运行在同一 Unix 同一宿主机用户 下，可互相读写任意本机目录；
> 2. **当前 GitHub Rulesets 不足以独自保护所有分支**——`BLK-07 L3a`（`28622826`）未限制规范分支 fast-forward 直推，`L3b`（`28622828`）未限制 `attempt/*` 强推；且所有 Agent 共享同一 `markd3ng` GitHub 凭据（`BLK-10`）；
> 3. **Git Ref CAS（`--force-with-lease`）只保护分支指针，无法原子保护 GitHub Review Thread 状态**——Review Thread 竞争必须由 GitHub 服务端 `required_review_thread_resolution: true` 配合 PR Merge Gate 兜底。

---

## 一、五种备选架构概览

- **Option A（现有冻结方案 / OD-06 C）**：继续在 `THEB-48`（Lane A/B）上修复共享可变本地 JSON 锁（`checkpoint.mjs` + `koffi` `flock(2)`）、双入口状态机与 `verify-head-n7.mjs` 晋升 CLI，同时部署重型 V3（5 角色、7 套 Skill 包、隔离 Project/Squad）。
- **Option B（纯 Git-first 不可变架构）**：废弃共享可变本地 JSON 锁；每次尝试独占 `attempt/*` 分支并在提交内附不可变 checkpoint；多 Agent 可并行但必须通过独立非共享凭据 + GitHub Ruleset 保护所有规范分支与尝试分支 + 独立 Promoter 校验准确 SHA 与 CAS 晋升。
- **Option C（Single-Writer 治理架构）**：取消多执行者共享可变治理状态；保留 5 个互不冲突的 W1 产品模块并行开发，但**治理状态与规范分支晋升严格收归单一写者（Owner 或单一受控 Promoter 凭据）**，彻底消除多写者争用治理文件的前提。
- **Option D（Manual Coordination Fallback）**：完全暂停 Multica 自动编排；由 Owner 人工按顺序或极小并发（WIP=1–2）直接驱动单一受控 Builder（如本机 Cursor/Claude/Composer 会话）编写 W1 模块，提交标准 GitHub PR，由独立 Reviewer 在干净环境复测，Owner 审阅 CI + 全量 Review Thread 后手动合并。
- **Option E（推荐：Option C+B 轻量化混合 — Single-Writer Git-first PR + 服务端 Ruleset 强门禁）**：
  1. **立刻废弃**本地共享可变 JSON 文件锁、`koffi` C-FFI 及候选自授权的 `verify-head-n7.mjs`；
  2. **治理单写者 + 产品有限并行（WIP ≤ 2）**：产品开发可在不相交目录（W1 `THEB-39..43`）并行，每任务独占 `attempt/<wp>/e<n>-<run>` 分支与独立 PR；治理权威与规范分支合并严格单写者（Owner 手动点击/独立非 Agent Token），**零共享可变本地状态**；
  3. **服务端 Ruleset 替代本机脚本强制**：将 `BLK-07 L3a`（`r2/*`、`chore/r2-*` 等规范目标分支）升级为 **Require PR + 必需 CI（含 hygiene 扫描）+ `required_review_thread_resolution: true` + 禁止直推**；`L3b`（`attempt/*`）补充 **`non_fast_forward` 禁止强推**；
  4. **凭据最小化拆分（借鉴 Legion）**：为 DevBox Agent 配置只具备 `contents: write`（仅限推非保护分支）+ `pull_requests: write` 的非 Admin Fine-grained PAT（或由 GitHub Ruleset `bypass_actors: []` + `required_approving_review_count: 1` 由 Owner 账号审批合并，彻底阻断 Agent 自行合并规范分支）；
  5. **可选轻量 Multica 调度**：仅把 Multica 当作任务记录与单次 Builder/Reviewer 触发器（不建 5 角色 Squad、不导 7 套 Skill、不建 PR Review Steward），若 48h 内无 ≥2 个 W1 验收产出则一键无损降级到 **Option D**。

---

## 二、15 维度架构深度对比矩阵

| 对比维度 | Option A（继续修 LOCKFIX + V3） | Option B（纯 Git-first） | Option C（Single-Writer 治理） | Option D（人工协调兜底） | **Option E（推荐：C+B 轻量化混合）** |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. 安全不变量（I1–I4）** | 理论上满足，但实证 6 轮未收敛，且自研代码不断引入新漏洞（LF-01..05） | 满足 I1–I4，且彻底消除本地共享文件锁攻击面 | 满足 I1–I4，从根源消灭多写者竞争治理状态 | 满足 I1–I4（依靠人工串行 + GitHub PR 保护） | **强满足 I1–I4**：消除本地可变锁 + GitHub 服务端强制保护规范分支 |
| **2. 真实权限边界** | **弱**：同机 `ian` 用户 + 共享 `markd3ng` 凭据，候选可改本机文件与自签 CLI | 依赖新增非 Admin Agent 凭据 + Ruleset 升级；单靠 worktree 无隔离 | 强（前提是 Promoter 凭据与 Builder 凭据分离或 Owner 手动合 PR） | **最强**（Owner 亲自控合并，无无人值守后台写） | **强**：GitHub Ruleset `L3a` 阻断直推 + PR 必需审查/线程解决 + Owner 独占合并 |
| **3. Stale Writer（失联旧写者复活）** | 试图靠本地 `flock` + `lease_id` 拦截（仅限同机，跨机失效且多次出竞态） | 旧写者只能推自己已废弃的 `attempt/e1` 分支，无法碰 `e2` 或受保护规范分支 | 同 B：旧写者无权写入治理权威与规范分支 | 几乎不可能（单受控会话，Owner 显式切分支） | 旧写者被锁死在只读/独立旧 `attempt` 分支，规范分支由 `L3a` 拒绝直推 |
| **4. 共享凭据风险（`BLK-10`）** | **高危**：共享 `markd3ng` 可绕过本机锁直接推 `L3a` 规范分支 | 若不拆 Token，Agent 仍可互推彼此的 `attempt/*` 分支（需 `L3b` 禁强推缓解） | 若 Owner 手动合并 + Ruleset `bypass_actors: []`，共享 Token 也无法直推受保护分支 | 低（人工显式触发） | **可控**：短期靠 `L3a` PR+CI+Thread 门禁 + `L3b` 禁强推缓解；中期拆 Fine-grained PAT 彻底隔离 |
| **5. 失败恢复能力** | 复杂（需同时恢复本地 JSON、锁文件、Git 分支、Multica metadata，极易撕裂） | 简洁：直接从上一 `attempt` 分支最后合法 commit 创建新 `attempt/e(k+1)` 分支 | 简洁：单写者基于 Git 历史与 PR 状态重开尝试，零本地状态同步 | 最简洁：人工读取上一次 PR/分支直接续做 | **高且无状态撕裂**：一切恢复基准在远端 Git Commit + PR，零本地持久状态文件 |
| **6. 旧 Run 返回处理** | 需靠 `checkpoint.mjs` 比对 `lease_id`（R6 已证伪） | 旧 Run 仅能追加到废弃分支，无法变更已合并的规范 PR | 旧 Run 评论被人工/单写者按 PR/HEAD 忽略 | 人工直接忽略或关闭旧 PR | 旧 Run 推送到独立旧分支，无法触发受保护 PR 合并 |
| **7. 迟到事件（晚到 Bot/Review）** | `verify-head-n7.mjs` 完全不检查 GitHub Review Thread | Git CAS 不保护 Review Thread，需额外配置 PR 合并前线程检查 | 单写者合并前跑只读脚本 + `required_review_thread_resolution: true` | 人工在 GitHub PR 页面一目了然 | **服务端 + 脚本双拦截**：`L3a` 开 `required_review_thread_resolution: true` + G2/G3 只读拉取全量线程 |
| **8. 数据一致性** | **差**（LF-03 已提交却报 `REJECTED`；LF-04 丢持久性；`checkpoint.mjs` 丢 `superseded_epochs`） | **高**（Git 对象内容寻址不可变） | **高**（单写者串行权威） | **高** | **高**（Git 不可变提交 + GitHub PR 单一真源） |
| **9. Promotion Authority** | 候选仓库内 CLI（实际可自授权） | 独立 Promoter 服务/凭据执行 CAS | 严格绑定单一 Promoter / Owner | Owner 本人 | **Owner（或独立非 Agent Token）经受保护 PR Merge 完成** |
| **10. 现有消费者迁移成本** | 看似为 0，实则 `koffi` 已破坏根 `pnpm install` 且 Alpine 崩溃 | **极低**：W1 产品代码 0 消费者；仅需废弃 `evidence/.../checkpoint.mjs` 演示脚本并从工具链移除 `koffi` | **极低**（同 B） | **极低**（同 B） | **极低**（1 页勘误 + 删除工具链 `koffi` 锁依赖，0 改动 W1 产品代码） |
| **11. 实施复杂度** | **极高**（2 条 LOCKFIX Lane + 7 套 Skill + 隔离 V3 项目/Squad + 独立 Deck） | 中等（需改造凭据 + Ruleset + 不可变 checkpoint 脚本） | 低（改 Ruleset + 1 页勘误） | **最低**（0 新基建） | **低**（仅 3 项确定性动作：改 2 条 Ruleset、发 1 页 N7 勘误、1 个 30 行 PR 线程检查脚本） |
| **12. 后续维护成本** | **极高**（持续维护跨平台 C-FFI POSIX 锁 + 5 角色 Skill/Workflow） | 低（依赖 GitHub 托管规则） | 低 | 极低（仅消耗人工中转时间） | **极低**（零自研锁、零自建调度器、零常驻 Steward） |
| **13. 真实产品交付时间（W1 启动）** | **高不确定（3–7+ 天，极可能继续返工）** | 1–2 天 | **≤ 1 天** | **≤ 半天（立即可干）** | **≤ 1 天（Phase 0 耗时 ≤ 2 小时即可启动 W1）** |
| **14. 可逆性** | **差**（沉没成本越滚越大，生态绑定越深） | 高 | 高 | 极高 | **极高**：若 Multica 再次卡顿，0 迁移成本直接退回 Option D；旧 `THEB-38`/PR #40/#43 全量保留只读 |
| **15. 尚未验证的假设** | ① `THEB-48` 能在 3 epoch 内修净所有 POSIX/N7 缺陷；② Multica Squad/Skill 真正改善质量 | ① 单人 repo 拆分独立 Agent Token 的运维摩擦可接受；② 多并发 `attempt/*` 无互写冲突 | ① 单写者合并不会成为 5 个 W1 模块的吞吐瓶颈（5 PR 吞吐极低，不会成瓶颈） | ① Owner 愿意承担轻量人工触发（对 5 个 W1 模块完全可控） | ① GitHub Ruleset `L3a` 升级在公开个人/组织仓库免费计划下可用（**已实证可用**：`L1` `28622917` 已成功启用全部同类规则！） |

---

## 三、推荐方案（Option E）的反证条件与回退契约

作为独立审计员，主动列出能够**推翻 Option E 推荐结论**的反证条件：

1. **反证条件 1（权限不可强制）**：若实测发现 `Skyline-Gazer/Suntory` 无法将 `BLK-07 L3a` 升级为 `pull_request + required_review_thread_resolution`（或无法阻止共享 `markd3ng` 凭据绕过），且 Owner 不愿拆出非 Admin Agent Token —— 则**自动回退至 Option D（全人工协调 + Owner 独占推送与合并）**，而非退回 Option A 修本地锁。
2. **反证条件 2（W1 真实代码发现对本地共享锁的隐性刚需）**：若在审阅 W1 全部 5 个模块规格时发现任何产品运行时功能必须依赖多进程写同一本地 JSON 锁 —— 则重新评估单机文件锁（且即使真需要，也应选用成熟标准库/SQLite WAL，绝不用手写 `koffi` 调用 `libc.so.6` `flock(2)`）。*（本次源码实查已确认 W1 为 0 依赖。）*
3. **反证条件 3（Multica 轻量调度 48 小时内仍发生编排停滞或误验收）**：若按 Option E 简化后，Multica 在 48 小时内未能验收 ≥2 个 W1 PR，或再次发生重复派发/忽略 Bot 评论事故 —— 立即触发止损，全量切换至 **Option D** 完成 W1–W3 产品交付，彻底将编排研究与产品开发解耦。
