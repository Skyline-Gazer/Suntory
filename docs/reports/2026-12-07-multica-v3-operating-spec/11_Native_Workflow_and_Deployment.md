# 11 — Multica 原生 Workflow、配置实施与回滚

**本章是实施规格，不是已执行的配置或可盲目运行的 CLI 脚本。** 编制时未读取 DevBox 实际安装版本、项目状态字段、GitHub Project field IDs、全部角色权限及模型访问；不得将官网能力直接视为部署验收通过。

## 1. 官方原生能力核对（2026-12-07）

| 能力 | 官方文档 | 设计采用 / 必须现场确认 |
| --- | --- | --- |
| Workflow status handoff | [Workflows](https://multica.ai/docs/workflows) | 原生状态进入时可启动 handler；Run 结束不会自己推进状态；创建 issue 可能触发对应 handler；跨项目共享 Workflow 修改会波及使用者。V3 使用独立配置，Backlog/Todo 不设无条件启动。 |
| Issue status | [Issues](https://multica.ai/docs/issues) | 文档描述 run 失败且无其他运行/重试时可能回 Todo；所有关联 PR 合并可自动改状态。核验安装版本实际行为，不依赖状态标签作判定；按 `NW-04` / `OD-V3-04`，失败回退 `todo` 的恢复可依托原生事件或 GC 按需对账发现，不要求新建常驻监控或实时告警服务。 |
| GitHub read integration | [GitHub integration](https://multica.ai/docs/github-integration) | 原生读取授权 repo 的 PR/CI，按 issue identifier 关联；不写 GitHub。部署时核对关联和 PR-merge status setting，不能假定能写 Projects。 |
| Skills | [Skills](https://multica.ai/docs/skills) / [providers](https://multica.ai/docs/providers) | Skill 按 agent 绑定，更新作用于后续 Run；源更新可覆盖本地裁剪；按 Harness 原生目录注入，实际使用需证据。 |
| OpenCode/AGY/其他 Harness | [providers](https://multica.ai/docs/providers) / [OpenCode Agents](https://opencode.ai/docs/agents/) | 官网列出 opencode 和 agy 等 runtime 与 session resumption；不能据此证明当前非交互式调用等待内部 workers、实际 session 无损恢复、模型访问或权限配置正确。 |
| Squad | [Squads](https://multica.ai/docs/squads) | 负责人接收后派发，非自动并发调度；本方案不强制额外 Squad routing。 |
| CLI | [CLI](https://multica.ai/docs/cli) | 文档明确具体 flags 以安装版本 --help 为准；现阶段仅规划只读核验及后续适用配置操作。 |
| GitHub Projects automation | [GitHub Docs](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-built-in-automations) | 状态/关闭/合并自动化可能改变看板或 issue；必须避免早关和反馈环。 |

上述链接是滚动公开文档，访问日期已注明；独立复审须核验本方案中的能力结论。不会假设 Multica MCP 有写权限、原生动态 handler 或原子锁。

## 2. 最小原生 Workflow 映射（`NW-01`–`NW-04`）

按 `NW-01`，优先复用现有 `backlog` / `todo` / `in_progress` / `in_review` / `blocked` / `done` / `closed` 实际可用状态，**不强制新建原生状态或 handler**；若 `blocked`/`closed`/`closeout` 不在安装项目中，以安全无自动启动的现有状态与显式回执表达，不只按显示名称推断行为。按 `NW-02` 每个授权发包只走单一已验证启动路径；按 `NW-03` 复用原生 GitHub PR/CI 关联，PR 合并绝不替代完整 DoD，Project 镜像可选；按 `NW-04` 不新建常驻调度、监控、同步或恢复服务。

| 状态 | Handler 设计 | 进出条件 |
| --- | --- | --- |
| backlog | 无 handoff | 合同草案/未释放；不会因建 Issue 自动开始 |
| todo | 无自动 agent handoff | G0 释放就绪或失败后恢复等待；仅 GC 合法显式释放。若 Run 失败退回 `todo`，依托原生事件或 GC 按需对账发现恢复，且重启前必须重新确认零 active/queued runs |
| in_progress | 默认无固定 contractor handler；使用单一已验证 assignment/transition 启动路径 | GC 已序列化登记特定 C、owner 和合同；C 内部完整循环；不重复 assignment + mention + status start |
| in_review | 优先原生独立 QA handoff（能证明固定 handler 的适用性时）；否则由 GC 执行一次明确独立 QA assignment | G1/G2 可供验收的候选 receipt、固定 head、无冲突 writer；不会随 bot 中间反馈重复触发 |
| blocked | 无自动 retry/handler | 明确外部原因；GC 解决并安全释放 |
| closeout（若需且支持） | 可选 GC 一次终态 handoff；否则用安全无启动状态加 closeout 标记/既有受控事件 | QA ACCEPT 后核验 G4/G5；不自动标 Done |
| done/closed | 无自动 agent handoff | G5a 允许的终态转换后 G5b 实际回读确认，或获授权且满足章 07 §4 前置核验的取消/替代处置；不从 Run 或 PR merge 自动推断 |

重要：若平台某版本只能固定 in_progress handler、不能动态返回原 C，**不配置固定错误接管者**；采用 GC 从已登记 owner 单次受控派发，确认当前 assignment/run 后恢复同一 WP。QA 拒收不能在 send-back 自动触发与显式 assignment 同时启用。选择一个可验证机制并记录，不能两套都跑。若没有安全的 closeout 事件，复用合法的总包操作/业主报告入口收敛，不引入常驻轮询 Agent。状态可少、工程事实不能少。

## 3. 角色绑定和隔离

| 角色 | 配置要求 |
| --- | --- |
| GC | 有授权的工作包计划/调度、必要 GitHub/Multica 管理权限、只读证据；产品写入与独立 QA 不混用；单协调人序列化发包 |
| C | 一个 WP 一个 accountable Harness，项目内约束写入 ref/worktree，内部 workers 自主；以现有合格可用订阅为先 |
| QA | 独立 Session/作者/执行路线，读取精确候选与 CI/evidence，不能拥有候选写入和无约束的写 MCP/凭据；必要的独立验证用隔离/最小权限方式 |

按角色 Skill 绑定实际 Agent IDs（不是仅改角色名字）；候选内容章 10。先读取现有 skills/instructions/custom args/model/runtime/permission mode，保存回滚快照；确认同名 repo Skill 冲突、注入目录、版本及实际生效。仅向 V3 专属角色/配置绑定，不改正在运行的旧角色或全局 Skill。OpenCode 原生子 Session 等能力是 C 自主工具，不外层创建子任务。

## 4. 实施顺序（获批后执行；不是新增 W0）

A. **Batch I · 最终 SPEC 收敛与独立复审。** 按章 12 §4 完成文档候选与精确 SHA 复审。按章 12 的 OD-F03–05 执行条件授权；进入 Batch II 前必须完成实际冻结与耐久留存。

B. **Batch II · 构建受控资产。** 依据章 12 §4.1 的冻结来源，仅在获授权的候选 PR 中制作七条路径所列三份 Role Skill、三份 Agent Instructions 与 README。README 以冻结 SHA 和路径引用已有模板，并记录资产摘要。能力清单和实机配置属于 Batch III。由独立非作者 QA 核验精确资产 SHA、路径、来源与摘要，完成适用准入和 Batch II 验收后，按 OD-F05 的现有条件授权进入 Batch III。

C. **Batch III · 原生预检与隔离配置。** 先完成只读预检与 §5 能力清单：在 Batch II 验收后按 OD-F05 的已授权范围，于授权 DevBox 读取当前安装版本与 CLI 帮助（例如示意命令 `multica version`、`multica daemon status`、`multica ... --help` 均为示意且当前运行态 `NOT_VERIFIED`，须以实机 `multica --help` 实际输出为准）、已选 Harness version/model list、当前项目 workflow/agent/skills/PR auto-done/wakeup/assignment semantics、GitHub Project 字段与自动化权限、active/queued runs 与 Git refs。不得盲用示意命令、虚构未验证参数或泄露 secrets；本轮修订不执行任何运行时读取或配置变更。记录旧配置和回滚快照后，在 Batch III 授权范围内隔离配置。使用可独立回滚的 V3 workflow/agent/skills 范围；如现有 workflow 被共享，按原生能力复制而非就地改。记录原项目/角色/绑定/状态自动化、实际 ID 和 revision；若需禁用或重配与 G5/DoD 冲突的 GitHub Project / PR 自动状态规则，须作为另行授权的未来部署动作执行（本轮不改动现网自动化）。如果只能全 workspace 修改且影响现有工作，不执行，保留可用安全替代路径。

D. **Batch IV · 真实 WP 接入。** 在适用 L5 产品 release 与 V3 deployment 授权均存在时，选择第一个真实可发包且 scope/依赖独立的 WP，登记一次 launch 并读回 actual run；把 skill bound/delivered/applied、handoff/返工/验收/closeout 等证据嵌入其实际交付。没有单独 synthetic benchmark 或额外启动阶段；如果平台不能在安全条件下执行，精准报告，仅影响该路线。

E. **Batch V · 交付并扩大。** 先依据现行产品 gate 验收真实成果，确保 no duplicate writes/starts、实际 QA/merge/closeout 和真实项目状态一致；对剩余包按独立性和批准资源释放。不是固定 N 个 canary；可以在共享触发安全已验证后按 OD-F05 和独立 #15 产品授权逐个接入合格 WP；既有独立产品路线可按自身授权并行继续。V3 运行故障不重启全部产品规划。

## 5. 实际配置清单与能力矩阵（待填，非伪配置）

Batch III 只读预检时须逐项核验并标注能力归属：`NATIVE_VERIFIED`（已实机验证原生可用）、`NATIVE_UNVERIFIED`（文档记载但实机未证）、`SKILL_CONTROLLED`（由 Skill 约定引导）、`MANUAL`（GC/Owner 安全人工路径）或 `DEFERRED`（按需延期）；未知项一律标 `NOT_VERIFIED`，原生不可用时采用安全人工替代，不新建外部服务。

清单记录：project ID、workflow ID/revision、status IDs/category、每个 status handler/completion/send-back、PR auto-done 设置及范围、GC/C/QA Agent ID + runtime + 有效权限、Skill package/version/digest/bindings、GitHub Project/item field IDs（如适用）与 automation、dispatch/transition path、scope/branch mapping、rollback old state、实际读回证据。实际命令和参数由执行者根据已安装版本生成并 double check，不能从本章推导未经验证的 API 字段。

## 6. 三层回滚与停止条件（`RB-01`）

误启动/双 writer、失去独立 QA 或 oracle 控制、权限/质量门漂移、实际状态错误、资源超权：立即停止受影响发包/写入，保存 checkpoint/证据，按现有授权隔离。按 **`RB-01`** 区分三类回滚，**绝不因编排或配置故障自动回滚已合法接受的产品成果**：
1. **Skill 回滚**：仅恢复受影响 Agent 的已验证旧版 Skill 版本/digest 与绑定并读回确认。若原 Run 已加载被撤回的 Skill，保全其 checkpoint 并核验旧 writer 已停止或隔离；不得续接该原 Session。仅在现有授权下用单一启动路径开启新 Run，读回恢复版本的实际注入后方可继续写入。
2. **配置/工作流回滚**：只有在确认旧/新 writer 静默与回滚权限后，撤销 V3 专属绑定/设置、恢复记录的旧 workflow/状态及角色配置并实际读回；不强删 shared skills/仓库、不修改正在执行的旧任务。
3. **产品回退**：仅针对产品自身缺陷按常规产品 CR/修复或经批准产品回退执行。

复核旧配置实际读回、Run/ref/Issue/Project 状态、未完成事项，再按现有产品授权决定续作。不要把切回旧配置当成业务验收通过。
