# 01 — Evidence and State Reconciliation：权威、证据与现场状态全面对账

本分册完成 **Audit B** 的全量事实核验：对照 GitHub 远端权威、Multica 实时现场、冻结规划基线（`84e06ad5`）、Review v1.2.2（`8f95d757`）以及本地工作树状态，识别所有账实差异、时间线漂移与语义混淆。

> **实读时间戳**：GitHub API / `git ls-remote` / Multica CLI 实时读回均采集于 **`2026-12-04T07:39Z`–`07:48Z`（UTC+08:00 `15:39`–`15:48`）**。

---

## 一、最关键发现：Review v1.2.2 与实时现场的重大状态漂移（`CONTRADICTED`）

Review v1.2.2（`00_Abstract.md@8f95d757`）及本次审计指令均以 `EXECUTION_HOLD`（`#15/7403354825`，`06:21:21Z`）为前提，宣称“V3 未部署、未创建后继 WP、未发布新 Run”。但实时 API 读回证实，在 **`2026-12-04T07:08Z`–`07:29Z`（UTC+08:00 `15:08`–`15:29`）** 期间已发生新的真实授权与执行：

| 时间（UTC / UTC+8） | 来源 | 实读事实 | 证据等级 |
| :--- | :--- | :--- | :--- |
| `06:21:21Z` / `14:21` | GH `#15/7403354825` | Owner 批准 OD-06 Option C 并下达 **`HOLD — EXECUTION NOT RELEASED`** | `VERIFIED_REMOTE_STATE` |
| `06:47:30Z` / `14:47` | GH `#42/7403876418` | 交付 PR #44（Review v1.0，后续更新至 v1.2.2 `8f95d757`），仍声明 HOLD | `VERIFIED_REMOTE_STATE` |
| **`07:08:05Z` / `15:08`** | **GH `#15/7404302785`** | **Owner 发布 `Owner resume authorization: bounded LOCKFIX successor`，明确回复“授权”恢复 OD-06 Option C** | `VERIFIED_REMOTE_STATE` |
| **`07:09:50Z` / `15:09`** | **Multica `THEB-28`** | Owner 成员账号（`0a8bd1f1`）发评论 `# SUNTORY — OWNER RESUME AUTHORIZATION` 触发恢复 | `VERIFIED_RUNTIME` |
| `07:12:54Z`–`07:13:19Z` | Multica `THEB-46/47/48` | Integrator（`f6f1ad3b`）在同一 V2 项目内创建 `THEB-46`（Track A）、`THEB-47`（Track C）、`THEB-48`（`B2-W0-LOCKFIX-V3`） | `VERIFIED_RUNTIME` |
| `07:14:52Z` / `15:14` | GH `#42/7404445573` | Integrator 发布 Track B manifest，但 `multica skill list` = `[]`、`multica squad list` = `[]`、仍挂在 V2 `handlers=none` 工作流下 | `VERIFIED_RUNTIME` |
| `07:15:13Z` / `15:15` | GH **PR #45** (`df2d8eea`) | Composer Executor 提交 Track A 文档 PR，**base 直接指向 `dev`**（5 文件，+225 行），收到 **8 条 Sourcery 评论（6 Medium + 2 Low）** | `VERIFIED_REMOTE_STATE` |
| `07:18:06Z` / `15:18` | Multica `THEB-46` | Integrator 在**未审查 PR #45 上 8 条 Bot 评论**的情况下宣告 Track A 验收 | `VERIFIED_RUNTIME` |
| `07:27:52Z`–`07:29:37Z` | Multica `THEB-47/48` | Sol Reviewer 完成 Track C Acceptance Deck + R6 复现；Integrator 收货登记到 `THEB-48`（当前仍被 `THEB-46`/`THEB-47` 阻塞，`0` Run） | `VERIFIED_RUNTIME` |

**解释与对账原则**：历史报告（`8f95d757`）与现场并非“报告造假”，而是 `15:08` 之后的新授权导致现场状态前进，但 Review v1.2.2 停留在旧快照、且本次审计任务仍按 `EXECUTION_HOLD` 授权执行。本审计保留双方证据、不做任何写入修改，并将此状态漂移列为 P0 Owner 裁决项 `OD-AUDIT-01`。

---

## 二、Authority–Evidence–State Reconciliation Matrix（完整权威-证据-状态对账矩阵）

| 维度 / 对象 | 权威定义（GitHub / 冻结基线） | 历史报告声明（Review v1.2.2） | 2026-12-04 15:40+8 实时实读 | 一致性判定与冲突说明 |
| :--- | :--- | :--- | :--- | :--- |
| **仓库 `main` / `dev`** | `main@9df2a1a2`、`dev@f3f1c085`（Firefly `6.17.0` bootstrap） | 与远端一致 | 远端 `origin/main=9df2a1a2`、`origin/dev=f3f1c085`；**但本地 `<WORKSPACE_ROOT>/Suntory` 为 `923da07e`（旧 Shirone `2.0.0`）且含 4 个未提交改动** | **本地/远端严重偏离**（`CONTRADICTED` 针对本地假设）：任何读取本地主工作树的工具/Agent 都会读到错误的旧 Shirone 代码库！ |
| **规划基线与 L2 授权** | `84e06ad5` 为 planning-only；`#15/7370783688` 批准 `W0_ACCEPTED / L2_W1_W3_CONDITIONALLY_AUTHORIZED`（硬前置：LOCKFIX） | 准确区分了 planning-only JSON 与 `#15` 后续授权 | 一致；但 `#15/7404302785` 新增恢复授权 | 早期 JSON 中 `L1/L2=LOCKED` 是历史快照，有效授权以 `#15` 评论序列为准。 |
| **W0 验收 vs Multica 看板** | `#15/7370783688` 验收 `THEB-28` 的 `W0_FINAL_REVIEW_READY` 及 5 包 + 1 资格记录，并要求 Integrator reconcile | 报告 `THEB-28=todo`、`THEB-35=todo`、`THEB-37=in_review`，标 `STATUS_RECONCILIATION_REQUIRED` | 实读确认：`THEB-28=todo`（24 runs）、`THEB-35=todo`（0 runs, 0 comments）、`THEB-36=done`、`THEB-37=in_review`（1 run, 2 comments）；`THEB-29..34` 均 `done` | **历史验收与看板状态确未同步**：`THEB-35`（BLK-08 属性验证沙盒）和 `THEB-37`（Composer epoch 2 live 接管沙盒）从未收口，而 `THEB-28` 一直兼作后续协调容器导致永不 `done`。 |
| **Multica 看板总单数** | `Suntory` 项目（`9df89b9c`） | `00_Abstract.md` 经 MCP 分页仅返回 **44 项**（`15 done/16 todo/4 backlog/8 blocked/1 in_review`） | 实读 CLI 全量返回 **47 项**（`15 done / 17 todo / 4 backlog / 8 blocked / 3 in_review`），多出的 3 项为新增的 `THEB-46/47/48` | MCP 默认分页/快照滞后导致漏看 3 张已创建的新单（`THEB-46/47/48`）。 |
| **THEB-38（LOCKFIX）** | `#15/7403354825` 明确 `THEB-38` 永久 `terminal-blocked`，PR #40/#43 只读保留 | `blocked`，37 terminal runs（29/7/1），30 metered，`3,964,139 / 274,371 / 46,934,317` | **完全吻合**：37 runs、29 comp / 7 fail / 1 canc、30 metered、token 计数逐位一致；但实读同时暴露 **`metadata: {}`、`properties: {}`** | 计数吻合，但揭示重大隐瞒事实：**`BLK-08` 5 项结构化属性与 `N7` coordinator metadata 从未实际写入 `THEB-38`**！ |
| **W1–W3（THEB-39..45）** | `#15/7370783688` 条件授权，受 LOCKFIX 阻塞 | 均 `todo`，0 已启动交付 | 均 `todo`，`runs=0`，`THEB-39..43` 全部 `blocked_by: [THEB-38 (blocked)]` | **完全吻合**：真实产品代码编写尚未开始。 |
| **GitHub Rulesets（BLK-07）** | `05-governance-and-recovery-contracts.md` §1 要求三层规则集 + 禁止共享 admin bypass | 未实读规则集明细，仍将其视为“须核验” | **4 条 Ruleset 均已 active**（`28622917` L1、`28622822` L2、`28622826` L3a、`28622828` L3b），`bypass_actors: []` | L1/L2 生效且无 admin bypass；**但 L3a 仅阻断强推/删除（不阻断 FF 直推），L3b 仅阻断删除（不阻断强推）**，权限隔离不完整。 |
| **PR #39 / #40 / #43 / #44 / #45** | PR 绿灯/Bot/Resolved 不等于工程验收 | #40 被替代，#43 失败未合，#44 临时审核未合 | #39 **已合并但残留 32 条未解决 Bot 线程**；#40 open（4 未解决）；#43 open（12 未解决）；#44 open（8/8 已解决，CI 全绿）；#45 open 指向 `dev`（8 条 Sourcery 评论） | 实读证实 Review Bot 线程管理与合并/验收门禁严重脱节。 |
| **Review v1.2.2 内部一致性** | 固定版 `8f95d757` 共 18 册 | 声称同步了 Raw 链接与范围裁决 | ① `00_Abstract.md` 内 17 册链接指向旧 SHA `3b9ade524`（经 `compare` 核验仅 `00_Abstract.md` 有改动，17 册内容等价）；② `00_Abstract.md` 提议 Git-first/人工降级与 24h/20 Runs 预算，而 `08/11/13` 仍按 OD-06 C 写两套 LOCKFIX Lane；③ `00_Abstract.md` 称 `agy`“六次同类零用量启动失败”，实读 Run #2（`01a23acb-5d01`）实际运行 3m42s 并消耗 `91,546 in / 8,043 out / 305,261 cache_r` 后才以 `exit status 2` 失败，其余 5 次才是零用量秒崩！ | **存在 3 处内部口径冲突/事实精度误差**（尤其 Run #2 实有 3m42s 推理消耗，不能统称为“零用量启动失败”）。 |

---

## 三、四类核心语义的严格界定（杜绝概念偷换）

历史执行中反复出现把低等级状态当成高等级证明的混淆，本审计重申并固化以下区分：

1. **`Issue Done` ≠ `Accepted Artifact`**：Multica Issue 状态可由任意具备权限的 Agent 修改；如 `THEB-30`（GM-POC）标 `done` 且 PR #39 合并，但遗留 32 条未解决 Bot 线程并直接引发后续 37 次 Run 的 LOCKFIX 危机。
2. **`Review PASS` ≠ `Product Gate PASS`**：R2（`67a34d44`）与 R3（`cc0afa41`）的 Sol 局部 `REVIEW_PASS` 均在随后被机制级反例推翻；且单次 PR 审查不能替代冻结基线上的全量消费者回归（`#7`）。
3. **已通过的 PoC ≠ 真实产品功能**：`poc/shared-poc/theme`（`0.0.0-poc.5`）是可弃置候选原型，Wave A 29 次 Run 产出 **0 个产品 Gate PASS**（`257 NOT_VERIFIED` 行）；`dev@f3f1c085` 上合并的 PR #27（`AUTH-08`）属于 Firefly 单体分支，按 `BLK-01=A` **不嫁接**到 `921d3ec1` 候选谱系。
4. **冻结研究证据 ≠ 当前代码行为**：`audit-and-analysis@2d3be761` 与 `84e06ad5` 中的离线脚本（如 `validate-closeout.mjs` 2,283 条断言）仅验证规划文档自洽（`live_w0_runtime_executed = false`），绝不证明运行时机制已落地。

---

## 四、专项核查：`<WORKSPACE_ROOT>` 中大量 Suntory 相关目录的真实成因（回应 Owner 附言）

经对 `<WORKSPACE_ROOT>`、`<MULTICA_WORKSPACES_ROOT>`、`<HOME>/.omp/wt`、`<TMPDIR>` 及 `git worktree list --porcelain`、`stat` 时间戳与 `.git` 指针的只读溯源，结论**清晰且可量化（`VERIFIED_RUNTIME`）**：

| 分类 | 代表目录（及实测磁盘占用） | 创建时间（UTC+8） | 是否由 Multica 导致？ | 精确成因证据 |
| :--- | :--- | :--- | :--- | :--- |
| **A. Pre-Multica 手工/早期研究 Git Worktree（15+ 目录）** | `Suntory-audit`(19M), `Suntory-icr`(12M), `Suntory-p1/p2/p4/p4-b..e`(89M), `Suntory-q-fixture`(23M), `Suntory-qsp`(21M), `Suntory-research/r01..r11`(129M), `Suntory-sec`(819M), `Suntory-shared-poc`(13M), `Suntory-trim`(12M), `r6-runtime`(93M)；另 `~/.omp/wt/*`(3 目录) 与 `<TMPDIR>/*`(8 目录) | `2026-11-28 11:29` 至 `2026-12-01 11:17` | **否**（早于 Multica Suntory 项目创建时间 `2026-12-01 15:23:36`） | 全部 `.git` 文件指向 `gitdir: <WORKSPACE_ROOT>/Suntory/.git/worktrees/...`，为前期多分支研究、Scope Closeout 与 Shared PoC 手动/OMP 创建后未执行 `git worktree remove` 的遗留。 |
| **B. Pre-Multica 非 Git 临时实验目录** | `.spoc-work`(5.5G), `r11-poc`(1.4G), `.r01-poc-run`(264M), `r6-scratch`(182M), `r08-closeout`(15M), `.qsp-tmp`(3.1M / **209 子目录**), `Suntory-shared-poc-artifacts`(200K) | `2026-11-30 11:47` 至 `2026-12-01 14:12` | **否**（早于 Multica 启用） | 前期脚本直接在 `<WORKSPACE_ROOT>/` 下建临时目录且无退出清理。 |
| **C. Multica Wave A Agent 逃逸写入的临时目录（6 个目录，共 ~9.2 GB）** | **`sp04-scratch`(3.8G)**, **`theb-18-sp11`(2.5G)**, **`sp07`(1.8G)**, **`sp-09-evid-scratch`(796M)**, **`sp06`(259M)**, `claude-tmp` | **`2026-12-01 17:13` 至 `18:33`** | **是（Multica 任务内 Agent 越界写入）** | 精确吻合 Wave A `THEB-8(SP-04)`、`THEB-10(SP-06)`、`THEB-11(SP-07)`、`THEB-14(SP-09)`、`THEB-18(SP-11)` 运行窗口！Agent 未将临时实验目录限制在自身 `~/multica_workspaces/.../workdir/` 内，直接写入 `<WORKSPACE_ROOT>/`，完全绕过了 Multica Daemon 的 GC 清理！ |
| **D. Multica Daemon 原生托管工作区（122 目录，8.2 GB）** | `<MULTICA_WORKSPACES_ROOT>/thebe-vz32-d203e0b371a2/`（122 个 `theb-*` 目录） + **拼写错误逃逸目录** `thebe-v32-d203e0b371a2/theb-31-a5491f27bd93` | `2026-12-01 15:36` 至 `2026-12-04 15:29` | **是（Multica 原生创建 + GC 滞留）** | 核验 `multica-upstream-prep/CLI_AND_DAEMON.md:398-417`：Multica 默认 `MULTICA_WORKSPACES_ROOT=~/multica_workspaces`，仅对 `done`/`cancelled` 任务 24h GC，**而大量 `blocked`/`todo`/`in_review` 任务需等待 14 天（`MULTICA_GC_COMPLETED_TASK_TTL=14d`）才清理**！且 `theb-9` 仍残留 **5 个运行了 3 天的孤儿 `astro dev` 进程（~1.7 GB RAM）**。 |

**核心结论**：`<WORKSPACE_ROOT>` 中 **~9.2 GB** 临时目录确由 Multica 任务中 Agent 路径逃逸直接导致，而 **15+ 个 `Suntory-*` Git Worktree** 是启用 Multica 之前的历史积压；两者叠加造成总计 **~26 GB** 磁盘占用并直接诱发 `<TMPDIR>` 磁盘配额耗尽（`EDQUOT`，已在 R6 与 `THEB-47` 两次复现）。必须在后续工程约束中加入**强制工作目录围栏、进程组清理（PGID）与更激进的 Multica GC TTL**（详见 [04_Multica_Orchestration_Audit.md](04_Multica_Orchestration_Audit.md) 与 [10_Product_Recovery_Roadmap.md](10_Product_Recovery_Roadmap.md)）。
