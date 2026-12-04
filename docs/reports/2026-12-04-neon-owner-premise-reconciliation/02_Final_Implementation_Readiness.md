# Suntory × Multica — 实施前最终确认与可执行实施准备清单

**最终裁决：`IMPLEMENTATION_PLAN_READY_FOR_OWNER_AUTHORIZATION`**  
**授权状态：`IMPLEMENTATION_PENDING / DISCUSSION_ONLY / NO_NEW_EXECUTION_AUTHORIZATION`**  
**说明**：本裁决仅表示**实施计划本身已完备并可进入 Owner（项目所有者）分阶段授权评审**，**绝不等于**任何前置验证已通过、环境已改动或产品任务已释放。

**固定输入锚点**：
- 最终复核意见与 Owner 认可记录（`01` 册）：`d31674078f30a0c95ee5f20a14dac50adb775c2f`（[01_Final_Consensus_Preimplementation_Review.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/d31674078f30a0c95ee5f20a14dac50adb775c2f/docs/reports/2026-12-04-neon-owner-premise-reconciliation/01_Final_Consensus_Preimplementation_Review.md)）
- Neon 上一轮最终架构答辩（`00` 册）：`57267545ccde2abac77c8e78e00016101c59115b`（[00_Design_Premise_Reconciliation.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/57267545ccde2abac77c8e78e00016101c59115b/docs/reports/2026-12-04-neon-owner-premise-reconciliation/00_Design_Premise_Reconciliation.md)）
- 待合并的新版强制工程规范（Pull Request `#46`）：`5ba6536b2575ad63642ae9fc0573751914fd08b8`（[AGENTS.md](https://raw.githubusercontent.com/Skyline-Gazer/Suntory/5ba6536b2575ad63642ae9fc0573751914fd08b8/AGENTS.md)，当前 `open` / 未合并）
- 冻结规划基线：`84e06ad5cce7da3546ef87e1f64fccbf1e654ebe`；已验收勘误基线：`task-dispatch@cf174c97ae0db7abcedd78614b83e21db93fe8da`；公共验证工具链基线：`chore/r2-poc-toolchain@b4051d41c3127701be5951ced9cf8dfd6b215897`；候选产品主题基线：`921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`

---

## 1. 四个不可混淆的阶段边界与术语首用说明

### 1.1 阶段与授权边界（严禁混为一谈）

1. **架构认可（已完成，见 `d3167407`）**：Owner 认可 H1 方向、项目级容错、需求驱动 TDD 及六项决策推荐方向；不授权任何写操作。
2. **实施授权（本报告交付目标，待 Owner 分项批准）**：批准具体勘误文本、配置变更、权限隔离方案、只读清理与验证测试，**逐项分阶段授权，绝不打包**。
3. **验证通过（尚未发生）**：权限隔离、严格模型配置、重复触发收敛等实测产生可复核证据。
4. **正式开工授权（尚未发生）**：仅在必要验证通过且任务预检闭合后，由 Owner 签署首批工作包释放令。

### 1.2 术语与项目内部代号首用对照表（遵循行业通用定义）

| 缩写 / 项目代号 | 标准定义与项目内具体含义 |
|---|---|
| **H1** | 本项目推荐的混合架构方案：**轻量自动编排（Multica 自动派发/独立复审/回转修复）+ Owner 授权的正式代码交付（受控合并至目标分支）**。 |
| **N5 / N7** | 冻结规划 `84e06ad5` 中的两项治理合同：**N5** 为独立复审合同（要求作者与复审者具备不同底层模型家族/提供商、不同执行身份及独立干净复测路径）；**N7** 为有栅栏的恢复所有权与防过期写者合同（防范旧执行者污染新提交与正式分支）。 |
| **LOCKFIX** | 历史上的共享本地文件锁（`checkpoint.mjs` / `koffi`）并发修复专项，非 Suntory 主题产品依赖，拟停止并归档。 |
| **TDD** | 测试驱动开发（Test-Driven Development）：先依需求编写可揭示缺失行为的失败测试（Red），再做最小正确实现使测试通过（Green），最后在保持行为不变前提下重构（Refactor）。 |
| **RCA** | 根因分析（Root Cause Analysis）：发生异常或重复失败时定位底层原因的调查活动，不等同于自动更换执行者。 |
| **CAS** | 比较并交换（Compare-And-Swap）：仅当目标当前值与预期旧值一致时才原子性写入新值的并发控制原语。 |
| **PR / CI / SHA** | 拉取请求（Pull Request）、持续集成自动检查（Continuous Integration）、Git 40 位完整提交哈希（Commit SHA）。 |
| **URN / BCP-47 / RFC 8141** | 统一资源名称（Uniform Resource Name）、标准语言区域标签规范、URN 语法与百分号编码互联网标准。 |
| **OMP / `agy`** | Oh-My-Pi（本地智能体运行器）；`agy`（Antigravity CLI，当前在 Multica 守护进程内故障根因未定，建议移出关键路径）。 |
| **L1 / L2 / L3a / L3b** | GitHub 四层分支保护规则集：**L1** 保护 `main`/`dev`；**L2** 冻结历史研究与证据分支；**L3a** 保护 Round 2 正式目标分支（如 `fix/r2-wp-*`）；**L3b** 保护临时候选分支（`attempt/*`）。 |
| **W0 / W1 / W2 / W3** | 冻结执行依赖图中的阶段波次：**W0** 为基础准备与勘误；**W1** 为 5 个独立候选主题修复包；**W2** 为候选集成打包（`poc.7`）；**W3** 为安装包资格验证。 |
| **Tier-1 / Tier-2** | N5 独立复审风险分级：**Tier-1** 为常规非安全工作包（如 `THEB-40`、`THEB-42`）；**Tier-2** 为安全关键或集成资格工作包（如 `THEB-39`、`THEB-43`、`THEB-44`、`THEB-45`，遇独立性未证实必须失败关闭 fail-closed）。 |
| **`THEB-40` / `THEB-42` / `THEB-48`** | Multica 任务编号：`THEB-40` 对应 W1 分类注册、统一 Feed URN 与旧版内容处理包（`B2-W1-TAX-ID-LEGACY`）；`THEB-42` 对应 W1 多语言/CJK Pagefind 搜索索引包（`B2-W1-PAGEFIND`）；`THEB-48` 对应待冻结的旧 LOCKFIX 编码任务。 |

---

## 2. 对最终复核意见 `F1–F6` 的逐项正式答复

| 编号 | 本轮裁决 | 针对性确认、证据与最小修正 | 是否阻塞实施及阻塞节点 |
|---|---|---|---|
| **F1（Git 正式交付语义与真实权限）** | **`ACCEPT`** | **问题与纠偏**：完全接受指正。Git 原生不存在 `git push --ff-only` 参数；`git push --force-with-lease` 允许在租约匹配时执行非快进覆盖，与仓库禁止强推纪律冲突，**正式撤回上一轮 `00` 册 §3.4 中的这两处错误表述**。<br>**最小修正**：H1 正式交付统一采用**受保护 PR 合并**（固定为 `merge` 合并方式，记录 `经复审候选完整 SHA → 实际接受合并提交 SHA` 映射）；若未来确需直接推送更新，仅在服务端已启用 `non_fast_forward` 规则（拒绝任何非快进）+ 本地 `git merge-base --is-ancestor <expected_old_sha> <candidate_sha>` 祖先校验 + 单写者串行前提下执行普通快进 `git push`。同时明确：先读目标再合并不构成原子 CAS，剩余极小并发窗口靠"单一受控交付主体串行操作"收敛；优先复用最小非管理员隔离主体，**不先建新 GitHub App 再为其找理由**；Fork 方案同样须实证跨仓 PR、CI 与安全限制适用。 | **阻塞 W1 写入准入（Stage 2）**：须在一次性测试分支完成真实权限隔离负控验证 |
| **F2（串行协调与幂等处理）** | **`REVISED`** | **新增一手证据（`VERIFIED_LOCAL_READONLY`）**：本轮只读查询 `multica workflow list --output json` 核实，当前 Suntory 项目（`9df89b9c`）实际绑定的是 **`Suntory Engineering V2`**（`e02501e2`），其全部状态步骤均为 `handler: none`；此前带有固定 `in_progress`/`in_review` 处理器的旧工作流 `Suntory Engineering`（`aaeac13b`）已处于 `projects: []` 未绑定状态，因此**不存在固定工作流处理器与 H1 派发冲突**。<br>**最小修正**：接受"仅将 Integrator 并发数设为 1 不能证明零跨进程/崩溃重启竞态"的严谨限定。采用组合防线（见 §5）：① `Suntory Integrator` 并发数=1；② 终态单触发互斥；③ 派发前读回活跃 Run 与已登记 SHA；④ 无法确认状态唯一性时直接置 `blocked` 上报，绝不新建锁、调度器或账本。 | **不阻塞架构授权**；串行配置与单次交接验证作为 Stage 2/Stage 4 最小核验 |
| **F3（PR 反馈的真实覆盖边界）** | **`ACCEPT`** | 已被 `00` 册 §4.4 第 5 条涵盖并按本轮要求进一步明晰边界（见 §5.3）：严格区分三层——① `--until-pr checks` 一次性 CI 结束收割；② 最多一次原生定时延迟检查（仅在原生 `checkin` 静默模式可用时启用，否则省略）；③ 正式合并前完整 `gh api` 实时核验（承认不消除最后时刻的竞态）。明确列出合并前退回修复与合并后阻断受影响下游（W2/W3）并启动合规修复的具体路径；不要求 Owner 逐条搬运评论。 | **不阻塞授权**；作为 H1 运行与合并前检查清单执行（§5.3） |
| **F4（局部修复失败与根因调查）** | **`ACCEPT`** | 接受修正：明确"同一验收项/错误签名连续两次修复失败"为**拟议的默认局部熔断上限**（而非已证实的普遍最优值），并区分"表面错误签名重复"与"已确认根因"。触发局部停滞后，允许在既有授权与额度边界内由既有角色执行一次有界 **RCA 调查**（仅读与定位，不等于未经批准更换 Builder）；仅当需要改范围、换执行者、追加消费或无法定位时升级 Owner。额度耗尽、认证失败、`POLICY_BLOCKED` 立即停止不重试；普通可诊断运行异常与已冻结的 `agy` 故障分开处置；全局实验无自动终止阈值。 | **不阻塞授权**；已纳入 §5.4 局部止损与 RCA 规则 |
| **F5（Owner 权威与技术复审资格）** | **`ACCEPT`** | 完全接受并强化表达（见 §6）：明确区分 **Owner 授权/裁决权威** 与 **N5 独立技术复审资格**。Owner 审批、内部同模型 subagent（如 `THEB-46` 实证事故）、配置模型标签、Bot `APPROVED` 或作者自报 `PASS` 均**不能替代**符合 N5 要求的独立技术验收证据。若某高风险包暂缺合格独立复审路线，仅该包保持 `blocked`，其余合格包继续推进。Neon 不独自验证自身 H1 设计（§4.3 须由非 Neon 主体或 Owner 独立复核验证回执）。承认本机取证为 Neon 一手报告，ChatGPT 未在宿主机重放。 | **不阻塞 Tier-1 试点**；对 Tier-2 安全包构成硬准入门禁 |
| **F6（精确需求、TDD 及规范实际加载）** | **`REVISED`** | **本轮新增三项一手核验发现（`VERIFIED_REMOTE`）**：① PR `#46`（`5ba6536b`）指向 `dev`，全部 5 项必需 CI 检查与 Sourcery 检查均 `SUCCESS`，但存在 **5/5 条未解决 review 线程**，故状态为 `mergeable_state: blocked`、尚未合并；② 候选基线 `921d3ec1` 仓库根目录存在**旧版 `AGENTS.md`**（`sha: 2e180faf`，6,068 字节），不含 PR `#46` 新增的 6 条强制规范；③ 核对 `THEB-40` 与 `THEB-42` 的真实冻结规格、勘误与 `package.json`，发现 **3 处开工前必须先澄清的真实细节**（`THEB-40` 勘误编号应为 `E-R2-002` 及 `frontmatter id` 字段名与禁止运行期导入外部工具链；`THEB-42` 禁止改 `package.json` 但 `pagefind` 仅存在于根 `package.json` 而非 `theme/package.json`；两包目标分支 `fix/r2-wp-*` 尚未在远端创建）。两份 TDD 示例明确标为**待实跑设计清单**，并在 §7 逐项给出开工前闭合步骤。 | **三项预检澄清阻塞对应包正式开工（Stage 4 前闭合）**，不阻塞架构或环境准备授权 |

---

## 3. 交付项 1：可供 Owner 正式批准的最小 N7 勘误文本（草案）

> 以下文本为可直接复制至 GitHub Issue `#15` 由 Owner 签署生效的最小勘误草案（当前状态：**`PROPOSED / NOT_SIGNED`**）。

```markdown
## Erratum E-R2-N7-MIN-v1 — 简化恢复所有权与取消默认自动跨执行者接管

- **状态**：待 Owner 签署后生效（本勘误仅修订治理合同条款，本身不构成任何环境修改、权限变更或 W1 任务开工授权）
- **权威依据**：Owner 设计前提讨论记录 `c558ad64`（D1–D5）及架构共识确认 `d3167407`
- **适用范围**：Round 2 及后续所有 Suntory 候选研发工作包（`W1–W7`）；不追溯修改已冻结的 W0 历史分支、不重置 `THEB-38`（维持 `blocked`）、不修改 `PR #40` / `PR #43` 只读历史证据。

### 1. 正式替代与退役的旧条款（原 `05-governance-and-recovery-contracts.md` §6，`84e06ad5`）

自本勘误经 Owner 签署并完成下文"生效前提"后，原 §6.2（第 150–186 行）中以下依赖"默认自动跨执行者接管"的条款正式停止作为 W1+ 硬前置：
1. **取消默认自动跨执行者接管**（原 §6.2.1–6.2.2 自动多代故障转移）；
2. **退役共享本地可变文件锁与租约机制**（原 `checkpoint.mjs` / `koffi` / POSIX `flock` / `active_lease_id` / `lease` 宽限校验，同步解除 `THEB-38` 对 W1 的硬前置绑定）；
3. **退役独立恢复代次账本与两阶段 Run UUID 绑定**（取消 `fence_epoch` 1–3 自动递增、`superseded_epochs` 自动维护及提交 trailer 中的 `Suntory-Fence-Epoch`/`Suntory-Lease-ID` 强制校验）。

### 2. 继续保留且不可削弱的最小安全要求

1. **唯一有效责任方**：每个活跃工作包同一时刻仅允许 1 名负责执行者（Builder）。
2. **隔离候选分支**：执行者仅在独立候选分支开发并提交 Pull Request（PR），严禁直接推送至正式目标分支（`L3a` 如 `fix/r2-wp-*`）或主干分支（`L1` `main`/`dev`）。
3. **局部失败即停与 Owner 仲裁**：发生模型额度耗尽、认证失效、策略拒绝（`POLICY_BLOCKED`）、未明运行异常或超出有界修复次数时，仅阻塞该工作包、保全已提交 Git Commit 与日志并上报 Owner；资源与前置满足的其他独立工作包继续推进。跨执行者重新指派必须获得 Owner 显式批准。
4. **重派前旧执行者停止或隔离硬门禁**：Owner 批准更换执行者前，必须先证实旧执行者运行已进入终态且宿主机无残留活跃写入进程，关闭旧 PR 并为新执行者创建独立新分支；若无法证实停止且无真实写入隔离，任务必须继续保持 `blocked`。
5. **精确交付 SHA 与独立复审（N5）**：所有技术复审与正式交付均绑定完整 40 位 Git Commit SHA；复审后追加新提交须重新复审；严禁以作者自报、内部同模型子代理或 Bot `APPROVED` 替代独立复审。
6. **受控正式交付与证据保全**：正式合并/更新 `L3a` 及以上分支仅由独立可信主体（Owner 或经验证的独立交付主体）在核验全部门禁后执行；严禁自动执行 `git reset --hard`、`git clean -fd` 或删除未恢复的历史分支/工作树。

### 3. 生效条件

本勘误须同时满足以下两项方对 W1 写入生效：
1. Owner 在 GitHub `#15` 显式批准本勘误文本；
2. 完成独立测试分支上的最小权限隔离验证（证明执行者主体不可直推或自合受保护分支，且无法从宿主机获取 Owner 管理员凭据）。
```

---

## 4. 交付项 2 & 3：H1 具体实施方式与最小必要权限隔离及验证方案

### 4.1 H1 候选交付与 Owner 授权交付流程（`PROPOSED`）

1. **波次初始化（Owner 执行一次）**：在 `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` 上创建本次待启动工作包对应的 L3a 正式目标分支（如 `fix/r2-wp-tax-id-legacy`、`fix/r2-wp-pagefind`），随后在 GitHub `#15` 签署一次**波次批次授权**（无需每个 PR 重复请求开工）。
2. **日常自动闭环（Multica 内运行）**：
   - Builder 从 `921d3ec1` 检出独立候选分支（如 `attempt/b2-w1-tax-id-legacy/composer-r1`），按 TDD 实现并小步提交；
   - Builder 向对应 L3a 目标分支（如 `fix/r2-wp-tax-id-legacy`，**绝非 `dev`**）开启 PR，标题含 Multica 任务编号以触发自动关联；
   - CI 运行、Coordinator 归集反馈、独立 Reviewer 在干净目录检出精确 `head.sha` 复测并给出带 40 位 SHA 的验收结论；发现问题由 Coordinator 打包一次回转原 Builder 修复；
   - 全部通过后，Coordinator 将任务标为"待 Owner 正式交付（`READY_FOR_PROMOTION`）"，呈报 PR 链接、完整候选 SHA、独立复审收据与 CI 结果。
3. **Owner 授权正式交付（受控合并）**：
   - Owner（在未与 Builder 共享凭据的可信端）核验：① PR 目标分支为正确 L3a 分支；② 最新 `head.sha` 与独立 Reviewer 验收的 40 位 SHA 逐位一致；③ 全部必需 CI 检查绿灯、无未处置阻塞审查线程/顶层阻塞意见；
   - 使用固定 **`merge`（普通合并提交）** 模式完成受保护 PR 合并（**不使用不存在的 `git push --ff-only`，也不使用 `--force-with-lease`**）；
   - 在 Multica 任务评论与交接记录中落盘 `candidate_reviewed_sha -> accepted_merge_sha` 双 SHA 映射，任务置 `done`。
   - **串行与非原子 CAS 声明**：先核验目标再点击合并存在极短非原子时间窗；H1 通过"**单一受控交付主体（Owner）串行执行合并**"将并发修改风险降至可接受水平，并要求 L3a 启用 `strict_required_status_checks`（或合并前核对 base SHA 未变化）作为补充保护。

### 4.2 最小必要权限隔离方案（不先建多余 App，首选最小可行路径）

**核心原则**：同 Linux 用户下仅分离 `GH_CONFIG_DIR` 或 `GIT_CONFIG_GLOBAL` **不是安全边界**（`VERIFIED_REMOTE` / F1 确认）。真正隔离必须切断 Builder 进程获取 Owner 管理员凭据的物理路径。

**首选最小可行方案（二选一，均需 Owner 批准后再实施）**：

- **路径 M1（推荐，最简且无需新建 GitHub App）：独立非管理员机器账号 + 主机凭据物理剥离**
  1. **剥离宿主机 Owner 管理员凭据**：从运行 Multica Daemon 的宿主机 OS 用户中移除 `markd3ng` 的 `gh` 登录态、Admin PAT 与 SSH 私钥（Owner 仅在个人可信终端/网页端执行审批与合并）。
  2. **配置受限 Builder 主体**：使用一个独立非管理员 GitHub 账号（如仓库 `Write` 协作者或个人 Fork 写账号，**绝无 `Admin` 权限、绝不在任何 `bypass_actors` 列表**）签发最小作用域令牌注入 Multica 运行环境。
     - *若采用同仓 `Write` 非管理员账号*：需在 `Skyline-Gazer/Suntory` 为 `L3a`（`fix/r2-wp-*` 等）补充两层拆分 Ruleset——
       - **规则集 L3a-Gate（`bypass_actors: []`）**：禁止删除、禁止非快进（强推）、要求 PR 合并、要求至少 **1 名非作者审批（`required_approving_review_count: 1`）**、推送新提交自动作废旧审批（`dismiss_stale_reviews_on_push: true`）、要求最新推送审批（`require_last_push_approval: true`）、要求解决所有对话线程。
       - **规则集 L3a-Checks（`bypass_actors: []`）**：维持独立保护，绝不把任何主体加入 `always` 绕过列表，彻底避免 F1 指出的 `bypass_actors` 规则集穿透风险。
     - *若采用独立 Fork 跨仓 PR（路径 M1-Fork）*：Builder 账号对上游 `Skyline-Gazer/Suntory` **仅读无写权**（天然无法直推或合并上游任何分支），仅向其个人 Fork 推送候选分支并向上游 L3a 开跨仓 PR。**前提核验**：须先在一次性测试分支验证跨仓 PR 能否正常触发必需 GitHub Actions 工作流（不因 `pull_request` 令牌只读权限或需首次人工批准运行而卡死）。
- **路径 M2（备选，仅在 M1 不满足时采用）**：新建专用 GitHub App 作为 Builder 主体；遵循 F1 原则，不预设其必要性。

### 4.3 最小权限隔离验证方案（`NOT_VERIFIED`，须在一次性测试分支实测）

> **红线**：严禁在 `main`/`dev`、L2 冻结分支或真实生产 L3a 分支上执行负向权限测试。仅使用一次性测试分支（如 `sandbox/r2-perm-check-20261204`，配置与目标 L3a 完全相同的 Ruleset 副本）进行验证，并由**非 Neon 主体（Owner 或独立复核者）**核验回执。

| 验证编号 | 测试类型 | 执行主体 | 验证操作与预期结果（全部须留存命令输出与 API 读回） | 是否为 W1 写入硬前置 |
|---|---|---|---|---|
| **V-PERM-01** | 宿主凭据负控 | Builder 运行环境（模拟 Agent shell） | 检查 `gh auth status`、默认配置目录与 SSH 代理，证实**无法读取或使用 `markd3ng` Admin 凭据** | **是** |
| **V-PERM-02** | 直推拒绝负控 | Builder 受限凭据 | 尝试直接 `git push` 合成提交至测试受保护分支 `sandbox/r2-perm-check-*` → **服务端必拒（HTTP 403 / pre-receive hook declined）** | **是** |
| **V-PERM-03** | 自批自合负控 | Builder 受限凭据 | 由 Builder 对测试受保护分支开 PR，尝试自行提交 `APPROVE` 与调用 PR Merge API → **服务端必拒**；同时验证尝试修改 Ruleset → **HTTP 403** | **是** |
| **V-PERM-04** | 审后防漂移负控 | Builder + Owner | Owner 审批测试 PR 后，Builder 追加 1 个新提交 → 证实旧审批自动失效且合并被拒（`dismiss_stale_reviews_on_push` 生效） | **是** |
| **V-PERM-05** | 正向受控交付 | Owner 可信终端 | Owner 对最新精确 SHA 审批并使用固定 `merge` 模式合并测试 PR → **成功**，记录 `candidate_sha -> merge_sha` 映射并删除临时测试规则/分支 | **是** |
| **V-PERM-06** | 跨仓 CI 适配（仅选 Fork 时） | Builder Fork + 上游 | 验证 Fork 跨仓 PR 触发全部必需 CI 检查并正常回报状态，无权限阻塞 | 仅选 Fork 时为硬前置 |

**回退路径**：若 V-PERM-01..05 任一项未通过，**绝不放行自动写入**，先修正凭据或 Ruleset 后复测，或暂维持阻塞。

---

## 5. 交付项 4：原生任务交接、复审、PR 反馈与修复回转具体配置方案

### 5.1 平台现状核实与串行去重配置（`VERIFIED_LOCAL_READONLY` + `PROPOSED`）

1. **工作流处理器核实**：当前 Suntory 项目绑定 `Suntory Engineering V2`（`e02501e2`），各步骤均无固定自动处理器（`handler: none`），不会与任务派发或状态流转产生隐式抢占。
2. **消除双触发与并发竞态的四条最小配置**（零新建锁/调度器）：
   - **配置项 1**：经 Owner 授权后，将 `Suntory Integrator` 的 `max_concurrent_tasks` 由 `3` 改为 **`1`**（消除同一 Coordinator 并发读取/派发的常规竞态；承认不构成跨崩溃绝对分布式锁，因此辅以第 3、4 项兜底）。
   - **配置项 2（单触发互斥）**：Coordinator 派发 Builder/Reviewer 时注册一条 `mode=once` 的 `task.completed`/`task.failed` 唤醒；**执行器在终态评论中禁止 `@Suntory Integrator`**（直接消除 `THEB-46`/`THEB-47` 必现双触发）。
   - **配置项 3（活状态幂等预检）**：Coordinator 每次被唤醒（包括平台自动发布的 `system` 失败通知评论），在执行任何派发前必须先运行只读检查 `multica issue runs <id> --output json` 与 `multica issue get <id> --output json`：若该单已存在 `queued`/`running` 的执行 Run，或该 `head.sha` 已完成当前阶段登记，则直接静默退出不产生第二个有效动作。
   - **配置项 4（不确定即阻塞）**：若遇守护进程重启、网络超时导致无法确认旧 Run 是否仍在执行，Coordinator 不做推测性重派，直接置 `blocked` 上报 Owner。

### 5.2 正常交接与独立复审闭环

- **派发 Builder** → Builder 在独立候选分支按 TDD 开发，推送并开 PR（标题含 `THEB-XX` 触发 Multica 原生 PR 关联），静默结束（不 `@Integrator`）；
- **`task.completed` 唤醒 Coordinator** → 核验 PR 已关联且无活跃冲突 Run → 注册 `--until-pr checks` 一次性唤醒等待 CI 结束，并同步派发符合 N5 资格的独立 Reviewer（**严禁 Coordinator 自身或内部 subagent 替代复审**）；
- **独立 Reviewer 交付** → 在干净目录检出 PR 完整 40 位 `head.sha`，重跑测试并逐项对照需求输出带精确 SHA 的 `ACCEPT` 或 `REQUEST_CHANGES`（静默结束不 `@Integrator`）。

### 5.3 PR 反馈的三层明确边界（直接回应 F3）

| 层次 | 触发方式 | 覆盖范围与必需检查项 | 未覆盖边界与处理 |
|---|---|---|---|
| **第 1 层：CI 完成一次收割（自动）** | Multica 原生 `--until-pr checks`（`VERIFIED_LOCAL_READONLY` 支持） | CI 结束时唤醒 Coordinator 一次，经 `gh api` 全量拉取最新 `head.sha` 的 `reviewThreads`、`reviews` 与 `check_runs`（必需项：项目 CI 绿灯 + 已启用 Bot 如 Sourcery 的完成态；CodeRabbit 若为 `skipped` 须确认非必需项），与独立 Reviewer 意见按问题指纹合并打包一次回转 Builder | **不覆盖 CI 结束后才晚到的 Bot 或人工评论** |
| **第 2 层：最多一次延迟复查（可选，自动）** | 仅在实测确认 Multica 原生定时唤醒 + `checkin` 静默退出正常时，可在 CI 后附带**至多 1 次**固定延迟检查（如 +5 分钟）；若无新评论静默退出 | 捕获紧随 CI 后数分钟内落地的慢速 Bot 评论 | 若延迟仍未到达或该定时能力未验证，不循环轮询 |
| **第 3 层：正式交付前实时全量核验（必做）** | Owner 合并前执行一次实时 `gh api` 检查（不依赖历史缓存） | 核对 `exact_head_sha`、全部线程 resolved、顶层无 `CHANGES_REQUESTED`、必需 CI 全绿、独立 Reviewer 收据对应同一 SHA | **合并前发现新阻塞项**：拒绝合并，退回 Coordinator 打包给原 Builder 修复并重审；**合并后才出现迟到阻塞发现**：立即暂停受影响的下游集成（W2 `THEB-44` / W3 `THEB-45`），向 Owner 报告并开独立合规修复单 |

### 5.4 局部修复停止、按需 RCA 与最小 Skill（直接回应 F4 与 OD-FINAL-04）

- **局部修复熔断**：同一验收项或同一错误签名连续 **2 次**修复失败（拟议默认上限，可由 Owner 调整）→ 停止自动回转，转入一次**有界只读 RCA 调查**（由既有独立角色在既有额度边界内定位根因，**不更换 Builder**）；若 RCA 确认需改需求、换执行者、追加消费或仍无法定位，则置 `blocked` 上报 Owner。
- **零重试硬停止类异常**：模型额度耗尽（`QUOTA_EXHAUSTED`）、认证失效（`AUTH_FAILED`）、策略拒绝（`POLICY_BLOCKED`）立即停单上报，零盲目重试。普通可诊断运行异常（如可复现脚本环境错误）与已冻结的 `agy` 故障分开处置。
- **1–2 个极简非阻塞 Role Skill（`PROPOSED`）**：仅挂载 2 份精简 `SKILL.md`——① `suntory-tdd-and-agents-rules`（承载经批准的新版 `AGENTS.md` 六条规则与 TDD 流程）；② `suntory-handoff-guard`（承载单触发互斥、活 Run 预检与禁止内部 subagent 自审）。明确定性为**行为指导（非权限门禁）**，随时可单点停用。

---

## 6. 交付项 5：Reviewer 模型资格及严格配置核验方案（直接回应 F5 与 OD-FINAL-03）

1. **暂停 Multica 内 `agy` 路线**：保持 `THEB-49` 为 `blocked`，不触发任何新 `agy` 模型 Run，不升级/降级/重装当前 `1.5.24` 二进制；保留独立 Direct Neon 会话用于只读规划与非自身设计的交叉复审（遵守 F5：Neon 不独自验证 H1 实施验收）。
2. **`Suntory Sol Reviewer` 严格配置核验（须 Owner 批准修改配置后执行，当前 `NOT_VERIFIED`）**：
   - **配置变更**：为 `Suntory Sol Reviewer` 增加 `custom_args: ["--config=<HOME>/.config/suntory/omp-strict.yml"]`（与 `Suntory Reviewer`/`Suntory Integrator` 对齐，确保 `retry.modelFallback: false`）。
   - **最小正负对照验证（1 次有界只读验证）**：
     - *正向对照*：运行 1 次常规非敏感只读代码检查任务，回读 `multica issue usage` 与本机 pi-session 元数据，证实 `models_with_usage == 1` 且唯一有效模型为 `codex/gpt-6.2-sol`，无 `resolvedModelIsFallback: true`；
     - *负向/异常验证*：确认严格配置生效且未开启自动 fallback 链（不人为构造触发安全策略拒绝的提示词；以配置读回 + 合成无效模型参数或 dry-run 配置解析确认 `modelFallback: false` 生效）。
3. **N5 独立复审硬边界与风险分层**：
   - **Tier-1 常规包（`THEB-40`、`THEB-42`）**：若 Builder 为 `Suntory Composer Executor`（Composer 2.5 Standard）或 `Claude/DeepSeek` 路线，则配置严格模式并验证单一模型回执后的 `Suntory Sol Reviewer`（或不同底层模型家族的独立 Reviewer）可承担 Tier-1 独立复审；每次复审报告必须附带 `author_agent_id != reviewer_agent_id`、`effective_model_family` 及 `multica issue usage` 单模型核对回执。
   - **Tier-2 安全关键包（`THEB-39`、`THEB-43`、`THEB-44`、`THEB-45`）**：继续维持 fail-closed；按 `(role × task_scope × actual_route × account_tier)` 逐项核验独立技术复审资格，**绝不以 Owner 审批、内部 subagent、Bot `APPROVED` 或自报 PASS 代替有效独立技术复审**。若无合格自动化路线，该包保持阻塞或等待合规独立复审途径就绪，不阻塞已合格的 Tier-1 包。
   - **安全策略拒绝处置**：任何任务触发 `cyber_policy` 等安全策略拦截时，立即失败关闭并记录 `POLICY_BLOCKED`；严禁自动切换模型、改写提示词或路由绕过；对合法防御性工作的误拦，通过官方合规通道（如 OpenAI Daybreak Blue 申请或官方支持）或暂缓处理。

---

## 7. 交付项 6：`THEB-40` 与 `THEB-42` 需求准确性、冲突预检、真实依赖与 TDD 开工清单（直接回应 F6）

### 7.1 真实前置依赖核查（`VERIFIED_REMOTE`）

| 依赖对象 | 当前真实状态 | 对 `THEB-40` / `THEB-42` 的影响 |
|---|---|---|
| `B2-W0-ERRATA`（`THEB-29`） | **`done`**（`task-dispatch@cf174c97`，含 `blk-02-feed-urn-erratum.md` 即 `E-R2-002` v1.1 与 `qfixture-migration-mapping.tsv`） | 已满足 |
| `B2-W0-TOOLCHAIN`（`THEB-32`） | **`done`**（`chore/r2-poc-toolchain@b4051d41`，含 `feed-urn.mjs` / `feed-assert.mjs`） | 可作为只读参考校验基准 |
| `B2-W0-LOCKFIX`（`THEB-38`） | `blocked` | 须待 **N7 最小勘误 `E-R2-N7-MIN-v1` 经 Owner 签署 + `EQ-01` 权限验证通过** 后正式解除其对 W1 的前置绑定 |
| L3a 正式目标分支 `fix/r2-wp-tax-id-legacy` 与 `fix/r2-wp-pagefind` | **远端尚未创建**（本轮 API 实测 0 命中） | **真实硬前置**：Owner 须在开工前于 `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` 初始化这两条目标分支，否则 PR 无合法目标基线 |

### 7.2 开工前必须闭合的 3 项需求/规格澄清（防假设当需求）

依据新版 `AGENTS.md` 第 1 条（*"never invent a requirement, silently resolve an ambiguity"*），本轮逐文件比对发现以下 **3 处必须先明确口径、不得让 Builder 自行猜测的细节**：

1. **`THEB-40` 澄清点 1（勘误编号与 `frontmatter id` 字段名）**：
   - `THEB-40` Multica 描述中引用了 `E-R2-007` 与 `用 toolchain feed-urn/feed-assert 库`，但实际已验收的 `task-dispatch@cf174c97` 中正式编号为 **`E-R2-002`（`blk-02-feed-urn-erratum.md` v1.1）**；且 `E-R2-002` §2 规定 `declaredId` 来源为显式 frontmatter `id`（缺失即 exit 2 fail-closed），而 `921d3ec1` 现有 `identity.js:51` 读取的是 `entry.data.declaredId`。
   - **开工前闭合要求**：① 在 `THEB-40` 开工简报中更正权威引用为 `E-R2-002`（`cf174c97`），并写明 `poc/shared-poc/theme/src/identity.js` 为运行时主题模块，**不得 runtime import `chore/r2-poc-toolchain` 目录文件**（仅可在自测中交叉对照 `E-R2-002` 规范）；② 确认 `collections.js` schema 中 frontmatter 键名映射（`id` → `declaredId` 还是直接保留 `declaredId`）严格遵循冻结 `03-corrected-work-package-specifications.md` 与 `E-R2-002` 原文，不擅自发明新键名。
2. **`THEB-40` 澄清点 2（`OUT-0361` 旧版相册隔离字段范围）**：
   - `03` 册要求 `OUT-0361` 对 legacy gallery manifest/cover/metadata 逐条 WARN 隔离，Multica 描述同时提及 `MIG-001..010`（`qfixture-migration-mapping.tsv`）。
   - **开工前闭合要求**：开工简报直接链接 `task-dispatch@cf174c97:dispatch/2026-12-03T05-00-00Z/errata/qfixture-migration-mapping.tsv` 作为唯一权威字段清单，禁止 Builder 自行揣测需要隔离的字段名。
3. **`THEB-42` 澄清点 3（`pagefind` 依赖声明归属与 npm/pnpm 消费者验收范围）**：
   - 实查 `921d3ec1`：`pagefind: "^1.6.0"` 仅位于**仓库根目录 `package.json`**，`poc/shared-poc/theme/package.json`（仅含 `yaml` 与 `astro` peer）和 `poc/shared-poc/consumer/package.json` 均**不含 `pagefind`**，且 `THEB-42` 明确禁止修改 `package.json` 与 `index.js`（属 W2 `THEB-44` 范围）。
   - **开工前闭合要求**：在 `THEB-42` 简报中显式界定——W1 交付独立的 `poc/shared-poc/theme/src/search-pagefind.js`（动态解析 `pagefind` Node API，缺失时非零 fail-closed）与 `poc/shared-poc/scripts/pagefind-selftest.mjs`（在临时夹具中以已安装 `pagefind` 分别做 npm/pnpm CJK 与 `data-pagefind-ignore` 负例实测），而将 `pagefind` 写入 `theme/package.json` 及接线 `index.js` 明确归属 W2 `B2-W2-CANDIDATE-INTEGRATE`（避免 Builder 违规改 `package.json` 或因找不到依赖卡死）。

### 7.3 `THEB-40` 与 `THEB-42` 并行无冲突证明（不仅看文件不重叠）

- **写范围零重叠（`VERIFIED_REMOTE`）**：`THEB-40` 仅限 `taxonomy.js`、`content-tree.js`、`identity.js`、`collections.js/.d.ts`、`legacy.js`、`tax-id-legacy-selftest.mjs`；`THEB-42` 仅新建 `search-pagefind.js` 与 `pagefind-selftest.mjs`，不触碰任何既有文件。
- **语义与接口零耦合**：`THEB-40` 负责内容树解析、标签回退、Feed URN 校验与旧版内容隔离；`THEB-42` 仅作为 Astro 构建后钩子读取已生成的静态 HTML（`dist/`）与 `data-pagefind-ignore` 标记，不调用 `THEB-40` 修改的任何模块导出。
- **W2 真实集成依赖明确**：两包均禁止触碰 `index.js` 与 `package.json`，其最终接线与 `poc.7` 打包统一在 W2（`THEB-44`）串行汇聚。
- **共享运行资源（共同故障域）防范**：两包共用同一宿主机与模型额度池；须在各自独立 Git worktree 目录（位于根盘充裕空间，避开已达 88% inode 的 `tmpfs`）运行，并明确区分资源池共享风险。

### 7.4 TDD 开工与独立复审检查清单（两份 TDD 映射目前均为待实跑设计候选，`PROPOSED`）

> 详细的需求—RED—GREEN—REFACTOR 逐项映射直接复用 `00` 册 §6.1–§6.2（不重复抄录），开工时按下列门禁逐条勾选：

- [ ] **派发前（Coordinator）**：上述 §7.2 三项澄清已写入任务简报；引用 `E-R2-002` 与 `qfixture-migration-mapping.tsv` 固定 SHA；移除旧 `THEB-38`/`checkpoint.mjs` 硬前置描述；确认 L3a 目标分支已初始化于 `921d3ec1`。
- [ ] **开工前（Builder）**：核对工作区基线精确为 `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`（零混入 `dev` 提交）；先写出覆盖所有正负需求的 RED 测试并留存**变更前基线失败日志**（既有正确回归用例保持通过，不人为造红）。
- [ ] **提交前（Builder）**：最小实现使所有测试 GREEN；重构不改变对外契约；留存 `git diff --stat`（确认 0 越界文件）与脱敏自测全量日志；提交 PR 至对应 L3a 分支且静默结束不 `@Integrator`。
- [ ] **独立复审（Independent Reviewer）**：在干净独立目录检出精确 40 位 `head.sha`，独立复跑 `*-selftest.mjs`、核对 `00` 册 §6.1–§6.2 全部需求与负向边界（`THEB-40`：未注册 tag 回退、非字符串/空 tag 必拒、`E-R2-002` URN 编码等价碰撞与缺失 `declaredId` 必拒、`ja/hello.md` 无双重前缀、`ja/admin.md` 必拒、`OUT-0361` 隔离与 `OUT-0266` 加密仍 fail-closed；`THEB-42`：CJK 检索命中、`data-pagefind-ignore` 零命中、缺 `pagefind` 非零 fail-closed），并附带单模型使用回执。

---

## 8. 交付项 7：新版 `AGENTS.md`（PR `#46`）的实际加载与遵守验证方式

1. **当前状态实证（`VERIFIED_REMOTE`）**：PR `#46`（`5ba6536b`，`base: dev`）目前为 `open` / 未合并，5 项必需 CI 均 `SUCCESS`，但存在 **5/5 条未解决 Bot 审查线程**；且候选基线 `921d3ec1` 根目录已有旧版 `AGENTS.md`（`2e180faf`）。**在 PR `#46` 经 Owner 审阅、处置线程并合并至 `dev` 之前，严禁宣称新版规范已生效。**
2. **向 `921d3ec1` 候选谱系注入规范的正确方式（绝不合并 `dev` 入 `921d3ec1`）**：
   - PR `#46` 正式合并至 `dev` 并产生固定合并 SHA 后，采用**双通道显式注入**：
     1. 挂载轻量非阻塞 Role Skill（`suntory-tdd-and-agents-rules`），全文摘要并锚定已合并 `AGENTS.md` 的固定 SHA URL；
     2. 在每单 W1 派发简报顶部显式写入该固定 SHA 引用及 6 条规则核对点。
3. **遵守情况的三节点实际核验（遵循新版 `AGENTS.md` 第 6 条："Enforce at handoff, not just in prose"）**：
   - *派发节点（Coordinator）*：不完整、存在未澄清假设或范围冲突的任务简报禁止派发；
   - *开工节点（Builder）*：提交证据中必须包含变更前 RED 失败日志、精准需求条目对照及无越界 `git diff --stat`；
   - *复审节点（Independent Reviewer）*：逐条核查"需求 → 测试 → 实际成果"覆盖度与术语一致性，若缺失任一必需检查则记 `NOT_VERIFIED` 并拒绝 `ACCEPT`。

---

## 9. 交付项 8 & 9：分阶段实施清单、并行 vs 硬依赖与 Owner 操作顺序

### 9.1 并行能力与真实硬依赖划分

- **可并行推进的准备工作**：
  - `[P1]` PR `#46`（新版 `AGENTS.md`）的审阅、线程处置与合并；
  - `[P2]` 旧 LOCKFIX 路线归档处置（`PR #45@d583a88d` 关闭或保留未合并、`THEB-48` 显式停派）；
  - `[P3]` `THEB-40` 与 `THEB-42` 的 3 项规格澄清简报起草（§7.2）；
  - `[P4]` W0 历史单（`THEB-28/35/37`）账实核销（不阻塞 W1，`THEB-28` 路由未迁出前不归档）；
  - `[P5]` 宿主机独立 `tmpfs` 与 5 个 `theb-9` 孤儿活进程的只读归属确认（若 W1 直接指定根盘充裕目录，清理可与 W1 解耦）。
- **不可跳过的真实硬依赖链路（顺序执行）**：
  `Owner 签署最小 N7 勘误 + 批准权限隔离方案` → `宿主机凭据剥离 + 受限 Builder 主体与分层 Ruleset 配置` → `一次性测试分支 V-PERM-01..05 实测通过（非 Neon 独立复核）` → `Sol 补齐 omp-strict.yml 正负核验 + Coordinator max_concurrent_tasks=1` → `Owner 初始化 fix/r2-wp-tax-id-legacy 与 fix/r2-wp-pagefind 于 921d3ec1 + 闭合 §7.2 三项澄清 + PR #46 合并后注入规则` → **`Owner 签署 W1 首批（THEB-40 + THEB-42）开工释放令`**。

### 9.2 分阶段可执行清单与必须由 Owner 完成的操作（严禁打包执行）

| 阶段 | 阶段性质 | 必须由 Owner 完成的操作（按序） | 明确验收条件（通过方可进入下一阶段） |
|---|---|---|---|
| **Stage 0：只读准备** | 只读，无环境写入 | 审阅本实施清单与 §3 N7 勘误草案；审阅并处置 PR `#46` 的 5 条未解决线程 | Owner 确认勘误文字、权限路径（M1 同仓非管理员账号 vs M1-Fork）及 `PR #45` 处置意见；PR `#46` 线程清零并就绪 |
| **Stage 1：Owner 批准的文档/环境/权限变更** | 受控配置变更（需分项授权） | 1. 在 GH `#15` 签署 `E-R2-N7-MIN-v1` 与 `OD-FINAL-01..05` 授权；<br>2. 合并 PR `#46` 至 `dev` 并记录固定 SHA；<br>3. 按选定处置处理 `PR #45`（关闭归档或保留未合并）并冻结 `THEB-48`；<br>4. 执行宿主机 Owner Admin 凭据剥离 + 配置非管理员 Builder 凭据 + 为 L3a 配置分层 Ruleset；<br>5. 批准修改 `Suntory Integrator` `max_concurrent_tasks=1` 与 `Suntory Sol Reviewer` 添加 `omp-strict.yml`（及可选挂载 1–2 个最小 Skill） | 所有变更留存前后读回记录；宿主机已无 Owner Admin 凭据；`THEB-48` 仍 0 runs；`agy` 维持 `blocked` 无重试 |
| **Stage 2：最小实测验证** | 隔离验证（零生产写入） | 批准并监督执行：<br>1. 一次性测试分支上的 `V-PERM-01..05`（选 Fork 含 `06`）；<br>2. `Sol Reviewer` 严格配置 1 次正负对照；<br>3. （如启用）原生 `--until-pr checks` 与单触发互斥冒烟核对 | `V-PERM-01..05` 全部有拒绝/成功回执；`Sol` 实测 `models_with_usage=1` 且 `modelFallback=false`；临时测试分支与规则已清理 |
| **Stage 3：独立验收与 W1 预检闭合** | 独立核对 | 1. 由非 Neon 主体（Owner 或独立复核者）确认 Stage 2 全部证据回执；<br>2. Owner 在 `921d3ec1` 初始化 `fix/r2-wp-tax-id-legacy` 与 `fix/r2-wp-pagefind`；<br>3. 确认 §7.2 三项规格澄清与已合并 `AGENTS.md` 固定 SHA 写入 `THEB-40`、`THEB-42` 任务简报 | L3a 两目标分支均精确指向 `921d3ec1`；两包无未决假设、无范围冲突 |
| **Stage 4：首批 W1 正式开工授权** | 独立开工释放 | Owner 在 GH `#15` 签署 `THEB-40` 与 `THEB-42` 批次开工授权（明确遵循 H1 交付与 TDD 闭环，无 48h 全局自动止损规则） | 两包进入正常自动回转；各自完成后由 Owner 独立核验精确 SHA 并以固定 `merge` 模式完成正式交付 |

---

## 10. 证据索引、未验证项与零影响核验声明

### 10.1 本轮新增只读核验证据

| 证据项 | 来源 / 固定 SHA | 证据级别 | 核心事实 |
|---|---|---|---|
| **PR `#46` 状态与线程** | `Skyline-Gazer/Suntory#46`（`5ba6536b`，`base: dev`） | `VERIFIED_REMOTE` | 5 项必需 CI 与 Sourcery 均 `SUCCESS`，`5/5` 线程未解决，`mergeable_state: blocked`，未合并 |
| **`921d3ec1` 基线 `AGENTS.md` 与依赖** | `921d3ec1` 根目录 `AGENTS.md`（`2e180faf`）、根 `package.json`、`theme/package.json`、`consumer/package.json` | `VERIFIED_REMOTE` | `921d3ec1` 含旧版 `AGENTS.md`；`pagefind ^1.6.0` 仅在根 `package.json`，不在 `theme/` 或 `consumer/` |
| **`E-R2-002` 与 W0 完成态** | `task-dispatch@cf174c97`（`blk-02-feed-urn-erratum.md` v1.1）、`chore/r2-poc-toolchain@b4051d41`、`THEB-29/32` | `VERIFIED_REMOTE` / `VERIFIED_LOCAL_READONLY` | W0 勘误与工具链已 `done`；`THEB-40` 真实勘误号为 `E-R2-002`；`fix/r2-wp-*` 远端尚未初始化 |
| **Multica 工作流处理器** | `multica workflow list --output json` | `VERIFIED_LOCAL_READONLY` | Suntory 项目绑定 `Suntory Engineering V2`（`e02501e2`），各步骤 `handler: none`，无固定处理器冲突 |

### 10.2 仍未验证项（`NOT_VERIFIED`，须在 Stage 2 闭合）

1. `V-PERM-01..06`（宿主机物理凭据剥离、受限 Builder 直推/自批/自合拒绝、审后防漂移、Fork 跨仓 CI 兼容性）。
2. `Suntory Sol Reviewer` 补齐 `omp-strict.yml` 后的单模型回执与 `modelFallback: false` 实测生效。
3. `Suntory Integrator` `max_concurrent_tasks=1` + 单触发互斥 + `--until-pr checks` 在真实任务上的端到端回转表现。
4. `THEB-40` 与 `THEB-42` 的 TDD RED/GREEN 实跑结果（当前仅为设计清单）。

### 10.3 零影响核验声明

本轮全程在直接 Agent 会话只读边界内完成：未修改任何产品代码、冻结合同、PR/Issue、Multica/OMP/Runtime 配置、凭据或 GitHub Ruleset；未执行清理、未重启或重跑 `agy`、未产生新模型消费、未合并 PR、未释放 W1。唯一写入仅为独立讨论分支 `review/neon-final-implementation-readiness-2026-12-04`（基于 `d31674078f30a0c95ee5f20a14dac50adb775c2f`）新增本脱敏报告。

---

**最终裁决：`IMPLEMENTATION_PLAN_READY_FOR_OWNER_AUTHORIZATION`**
