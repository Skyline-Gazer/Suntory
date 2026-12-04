# 09 — Owner Decision Register：待 Owner 裁决决策登记册

本登记册汇总本次独立审计识别出的全部需 Owner 显式裁决的事项。严格遵守权限边界：**本审计不执行任何状态变更；任何决策在未获 Owner 于 GitHub `#15` 显式批准前，均维持保守默认状态（`EXECUTION_HOLD`）**。

---

## `OD-AUDIT-01`（P0 · 立即裁决）：处置 `15:08` 现场恢复漂移（`THEB-46/47/48` 与 PR #45）

- **背景**：Review v1.2.2（`8f95d757`）与本次审计指令均设定 `EXECUTION_HOLD`，但实时读回发现 `2026-12-04 15:08 +08:00`（`#15/7404302785` + `THEB-28`）已触发 OD-06 C 恢复，导致 `THEB-46/47/48` 被创建且 Composer 向 `dev` 提交了含 8 条未处理 Sourcery 评论的 **PR #45**，Integrator 未建 V3 隔离即宣告 Track A/B/C 完成。
- **可选方案**：
  - **Option A（推荐）**：在 `#15` 发正式指令将 `THEB-46/47/48` 置于冻结/归档（保留只读历史证据），关闭指向 `dev` 的 PR #45，重申当前处于审计裁决 `HOLD`，避免继续沿用旧 V3+LOCKFIX 路径消耗额度。
  - **Option B**：放行 `THEB-48` 按现有 V2 环境强行执行 Lane A/B 修复 `koffi` 锁（接受零 V3 隔离、Sol N5 未归因、继续阻塞 W1 的现实）。
  - **Option C**：暂停 `THEB-48` 但先要求把 PR #45 改基线并修完 8 条 Sourcery 评论（仍属继续为 LOCKFIX 服务）。
- **推荐选项**：**Option A**。
- **取舍与风险**：放弃刚投入的 4 次 Prep Run（`~545K input`），立即止血，防止再投入 20–40 次 Run 继续修不必要的锁。风险极低（所有历史分支/评论完整保留）。
- **对产品关键路径的影响**：**立即止损**，为 `OD-AUDIT-02` 释放 W1 扫清状态冲突。
- **未批准时默认状态**：`EXECUTION_HOLD`（不改动 `THEB-46..48` 与 PR #45，但亦不释放 `THEB-48` 或 W1）。

---

## `OD-AUDIT-02`（P0 · 关键路径解阻）：LOCKFIX 处置与 N7 安全等价替换

- **背景**：源码核验证实 W1（`THEB-39..43`）对 `checkpoint.mjs` / `koffi` 存在 **0 个产品/接口依赖**；LOCKFIX 源自 W0 PoC 演示脚本而非冻结规划基线 `84e06ad5` §6.2 原意，已消耗 37 Runs / ~20h15m / 0 验收。
- **可选方案**：
  - **Option A（现有冻结方案）**：继续在 `THEB-48` 修复 `checkpoint.mjs`、`koffi` `flock(2)` 与 `verify-head-n7.mjs`。
  - **Option B（推荐：Option E 混合等价替换）**：批准发布 1 页 **N7 Equivalence & Revocation Erratum**，退役共享可变本地 JSON 锁与 `koffi` 依赖，通过**升级 `BLK-07 L3a` Ruleset（Require PR + CI + `required_review_thread_resolution` + 禁直推）+ `L3b`（禁强推）+ 单写者晋升（Owner/独立凭据）+ 不可变 `attempt/*` 分支**等价满足 N7 不变量 I1–I4，并用该验收勘误合法替换 `#15/7370783688` 中 W1 对 `THEB-38` 的硬前置。
  - **Option C（极简人工兜底）**：直接全面暂停 Multica 自动编排，切回 Option D（Owner 人工协调单 Builder + 独立 Reviewer + GitHub PR）并发布同等 N7 等价勘误解除 W1 阻塞。
- **推荐选项**：**Option B**（并附带 48 小时硬止损自动切向 **Option C**）。
- **取舍与风险**：不再追求跨进程本地文件锁的通用基础设施能力；换取 **≤ 2 小时解阻 W1 产品交付**。唯一残余风险是单机共享 `markd3ng` 凭据下的同机文件越界（通过服务端 Ruleset 保护规范分支 + `OD-AUDIT-05` 凭据拆分控制）。
- **对产品关键路径的影响**：**直接把 W1 启动时间从“未知数周返工”缩短至 ≤ 1 个工作日**。
- **未批准时默认状态**：保持 `THEB-38` terminal-blocked，W1–W3（`THEB-39..45`）继续锁定，禁止任何产品写入。

---

## `OD-AUDIT-03`（P0 · 复审准入）：N5 独立复审最小资格路线裁定

- **背景**：Multica 内 `agy` 6 次 `exit status 2` 根因仍未定（`BLOCKED`）；Sol Reviewer 技术能力强但 `magpie/codex/gpt-6.2-sol` 归因仍 `UNVERIFIED`，且因缺失 `omp-strict.yml` 在 R2/R3 发生静默混用 `free-glm`。
- **可选方案**：
  - **Option A（推荐：分级最小路线验真）**：
    1. 立即给 `Suntory Sol Reviewer` 补齐 `--config=<CONFIG_HOME>/suntory/omp-strict.yml` 杜绝静默回落；
    2. 对 Tier-1 常规 W1 模块（`THEB-40/41/42`），允许任意已验证异模型家族 + 干净环境复跑；
    3. 对 Tier-2 安全/集成模块（`THEB-39/43/44/45`），执行 1 次 ≤10 分钟验真激活 **`Codex (DevBox)` 原生直连 Runtime（`6e31b58b`）**（或独立交互式非 Multica 审查会话）作为可归因 Tier-2 复审路线；`agy` 排障彻底移出产品关键路径。
  - **Option B**：在 `agy` 于隔离环境查明 `exit status 2` 根因并恢复前，继续冻结全部 Tier-2 任务与 W1–W3。
  - **Option C**：正式签发书面 N5 窄范围豁免，接受 `magpie/codex/gpt-6.2-sol`（补齐 `omp-strict.yml` 后）作为 W1–W3 临时 Tier-2 复审员，同时在报告中永久保留 `GATEWAY_ALIAS_UNVERIFIED` 标注。
- **推荐选项**：**Option A**（若 `Codex (DevBox)` 直连受限，再由 Owner 明确签发 **Option C**，绝不允许 Agent 像 `#42/7404445573` 那样擅自宣称“N5 合格”）。
- **取舍与风险**：用 10 分钟直连验证替代无限等待 `agy` 排障；保留真正的模型/供应商独立性，不稀释安全门禁。
- **对产品关键路径的影响**：解除 `N5_QUALIFICATION = NOT_VERIFIED` 对 W1 安全包（`THEB-39`/`THEB-43`）与 W2/W3 的硬阻塞。
- **未批准时默认状态**：`N5_QUALIFICATION = NOT_VERIFIED`，禁止一切需 Tier-2 复审的产品验收。

---

## `OD-AUDIT-04`（P1 · 架构瘦身）：V3 编排范围裁撤与 PR Review Steward 处置

- **背景**：当前 V3 蓝图（4 平面、5 角色、7 套 Skill 包、隔离 V3 Project/Squad、Vol 17 PR Review Steward）远超单一 Astro npm 主题的工程比例，且 Multica 源码证实原生不支持 PR Review Comment Webhook。
- **可选方案**：
  - **Option A（推荐：V3 强瘦身）**：将 V3 裁剪为“**Builder + Independent Reviewer + GitHub PR/CI + 30 行 G2/G3 全量线程校验脚本 + 2 次同根因失败即停（Attack the Premise）**”；**延期**独立 V3 Project/Squad、7 套 Multica Skill 导入与外部 Webhook Bridge；**否决**新增 PR Review Steward 常驻/事件角色。
  - **Option B**：按 `#42/7403355720` 全量落地 V3（新建隔离 Project/Workflow/Squad、真正导入 7 套 Skill、实测直连交接），并采纳 Vol 17 PR Review Steward。
  - **Option C**：彻底放弃 Multica 编排 Suntory（全面切回 Option D 人工协调）。
- **推荐选项**：**Option A**（若 48h 内不达标则自动退回 **Option C**）。
- **取舍与风险**：放弃短期内把 Suntory 当作“通用多 Agent 编排平台试验田”的副目标，把 100% 精力聚焦于先交付 `suntory-theme` 产品；通用编排研究继续严格归入延期议题 `#41`。
- **对产品关键路径的影响**：将协调 Run 占比从 74.8% 压降至 ≤ 50%，消除多角色交接空转。
- **未批准时默认状态**：维持已冻结但未落地的 V3 设计基线（HOLD）。

---

## `OD-AUDIT-05`（P1 · 宿主机与安全卫生）：清理 ~26 GB 历史工作树/逃逸目录、结束孤儿进程与凭据隔离

- **背景**：本机存在 ~9.2 GB Multica Agent 路径逃逸目录（`<WORKSPACE_ROOT>/sp04-scratch` 等）、~8.6 GB Pre-Multica 残留 Worktree/Scratch、8.2 GB `~/multica_workspaces` 滞留目录、5 个运行 3 天的僵尸 `astro dev` 进程（~1.7 GB RAM）、`<TMPDIR>` `EDQUOT` 磁盘配额耗尽，以及 `<WORKSPACE_ROOT>/Suntory` 仍停留在旧 Shirone `923da07e` 脏工作树；同时 DevBox 共享 `markd3ng` Admin 凭据。
- **可选方案**：
  - **Option A（推荐：分步受控清理 + 围栏配置）**：
    1. 核对远端分支备份后，清理 15+ 旧 worktree、~17.8 GB 临时实验目录及 5 个僵尸 `astro dev` 进程，恢复 `<TMPDIR>` 空间；
    2. 收紧 Multica Daemon GC 环境变量（`COMPLETED_TASK_TTL=48h`、`ARTIFACT_TTL=4h`）并把“严禁写入 `<WORKSPACE_ROOT>/*` 与 `<TMPDIR>/*` + PGID 子进程清理”写入全局 Agent 硬约束；
    3. 为 DevBox Agent 换发最小权限非 Admin Fine-grained PAT（仅限推 `attempt/*` 分支与开 PR，不可改 Ruleset、不可直推/合并受保护分支）。
  - **Option B**：仅结束 5 个僵尸进程并腾出 `<TMPDIR>` 配额，暂不清理 `<WORKSPACE_ROOT>` 目录、暂不拆分凭据。
  - **Option C**：维持现状不动。
- **推荐选项**：**Option A**（最低限度也须先做 **Option B** 解除 `<TMPDIR>` `EDQUOT`，否则干净环境复测仍会失败）。
- **取舍与风险**：清理前需逐项核对无未推送有效代码（尤其 `<WORKSPACE_ROOT>/Suntory` 上的 4 个未提交旧 Shirone 修改，应先确认去留或另迁目录）。
- **对产品关键路径的影响**：解除 `<TMPDIR>` `EDQUOT` 对独立干净检出复测的硬阻塞；堵住共享 Admin 凭据与磁盘打满风险。
- **未批准时默认状态**：零清理、零进程终止、零配置修改（本审计严格遵守只读边界）。

---

## `OD-AUDIT-06`（P2 · 看板账实核销）：W0 遗留看板项（`THEB-28/35/37`）一次性收口

- **背景**：`#15/7370783688` 已验收 W0，但 `THEB-28` 仍 `todo`、`THEB-35` 仍 `todo`（0 runs）、`THEB-37` 仍 `in_review`。
- **可选方案**：
  - **Option A（推荐）**：由 Owner 或指定协调者逐项核对已接受 SHA 后，将 `THEB-35`/`THEB-37` 标为归档/完成（注明历史沙盒范围），将 `THEB-28` 关闭为 W0 历史容器（不再复用其作为后续波次总控单）。
  - **Option B**：保留三单现状不动，仅在 `#15` 注明看板不代表权威状态。
- **推荐选项**：**Option A**。
- **对产品关键路径的影响**：无直接阻塞，消除后续 Agent 读回看板时的状态误判。
- **未批准时默认状态**：三单保持原状不动。
