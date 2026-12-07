# 06 — 工作跟踪、状态收敛与 Progress Reporting

## 1. 一份逻辑工作包，多种视图

| 系统 | 权威字段 | 不应承担 |
| --- | --- | --- |
| Git 版本化合同 | SPEC/ATDD、适用 revision | 实时运行状态 |
| GitHub Issue | 业务 WP-ID、合同/CR/证据链接、正式处置 | 复制另一套规范性需求 |
| GitHub Projects | 现有 Issue 的组合管理视图（可选/最小必要镜像），非独立权威生命周期 | 独立重复 backlog 或阻塞 DoD 的未配置视图字段 |
| GitHub PR/CI | 候选/merge/检查/实际产物 | 独立 QA 或 Owner 授权 |
| Multica | 承包者/Run/执行状态与异常 | 独立定义验收 |
| QA/Owner receipt | 独立验收、授权及残余风险处置 | 冒充实际合并 |

WP-ID 稳定。通常一 WP → 一正式 Issue、一可选/适用 Project item 引用该 Issue、一已释放 Multica task、一或多个合同规定的 PR。Epic/Case Study/Incident/Research/TODO 是独立记录类型，不能自动分派为产品 WP；未释放 draft 无需运行 task。使用真实 Issue number、Project item ID（如适用）、Multica task UUID、PR number、contract SHA 做映射；标题、分支名、PR 自动链接不能作为唯一身份。

## 2. 逻辑状态映射

| 逻辑状态 | GitHub Issue | GitHub Project | Multica（建议映射） | 触发条件 |
| --- | --- | --- | --- | --- |
| DRAFT | Open | Backlog | 无 task 或 backlog | 起草 |
| READY | Open | Todo/Ready | todo，无无条件启动 | G0 contract+release ready |
| IN_PROGRESS | Open | In Progress | in_progress | 已合法分派，实际执行单独记录 |
| IN_REVIEW | Open | In Review | in_review | 候选证据可供独立 QA |
| BLOCKED/HOLD | Open | Blocked/标记 | blocked/现有等效状态 | 真实外部阻塞或授权 hold |
| ACCEPTED_PENDING_CLOSEOUT | Open | Closeout/标记 | 保留安全无启动的实际状态 | 已接受交付但必要收尾未完成 |
| DONE | Closed completed | Done | done | G5a 核验后合法提交终态转换，G5b 回读完成，最终 DoD |
| CANCELLED/SUPERSEDED | Closed not planned/相应原因 | Cancelled | closed 或等效 | 经授权并满足章 07 §4 的取消/替代前置核验后终止，保留替代关系 |

上表是逻辑语义枚举（`DRAFT` / `READY` / `IN_PROGRESS` / `IN_REVIEW` / `BLOCKED` / `HOLD` / `ACCEPTED_PENDING_CLOSEOUT` / `DONE` / `CANCELLED` / `SUPERSEDED`），全规范、模板与回执统一采用大写逻辑处置枚举（原生平台状态名在记录实际回读时保持字面大小写）。不是必须新建八个原生状态，亦不默认新建看板、额外视图或状态；GitHub Project 仅为现有 Issue 的组合视图，沿用既有 Project 与最小必要镜像，未配置或可选视图字段不阻塞 DoD（仅当现行批准政策明确要求某 Project 字段时才核验并收敛）。若无法安全写状态，明确 `pending_reconciliation`，不能伪造同步成功。

## 3. 收敛操作

由单一串行协调人 GC 在发包、实质候选/验收/合并变化、依赖释放、terminal closeout 或恢复时处理受影响包（`NW-04` / `OD-V3-04`：原生与按需收敛，不新建常驻同步/监控服务）。**权威 Owner HOLD / 释放 / 授权记录独立于普通可写进度字段（`OD-V3-05`）**：GC 严禁借状态同步覆盖或绕过 Owner 权威指令；即便 UI 状态漂移，`HOLD` 仍保持权威。对有效委托内的**常规可逆动作**，采用动作前读回、事后收敛并接受有限非原子时序残余风险（不新建原子授权服务），一旦发现已知 `HOLD` 立即停止受影响未来动作并安全收敛已完成工作；对**合并、发布、远端删除、跨 Harness 改派等高影响/不可逆操作**，必须保留适用显式授权与执行边界的可核验否决控制，安全或权限无法确认时 fail closed 交由 Owner 显式执行。

条件原子写入仅在目标平台实际支持时使用；已核实 GitHub REST Issues 与 GraphQL Projects V2 对任意状态/字段变更不提供原子 CAS，Multica 原子 CAS 为 `NOT_VERIFIED`。对允许执行的非原子写入，GC 必须遵循：(1) 部署前核查并识别冲突自动化（禁用或重配自动化属于未来另行授权的部署操作，不在本轮修订中执行）；(2) 写入前立即重新读回当前 Issue/Project/task/run/PR 状态及 Owner 权威记录，如检测到漂移或 `HOLD` 则中止并重评估；(3) 仅执行最小缺失转换，记录对象 ID、预期旧状态、执行结果；(4) 写入后强制读回实际状态，如出现意外差值则标记 `pending_reconciliation` 并核查。必须诚实说明残余 TOCTOU 风险：写前重读只能缩窄、不能消除并发竞态，写后读回亦不能证明未覆盖并发事件；若无法确保安全转换则不执行写入，亦不引入新分布式锁服务。

对已接受交付，G5a 验证允许关闭的业务/证据/安全与转换前状态健全性条件（不预要求 Issue/Project/Multica 已 Done 或未来下游 Run 已开始），然后按授权提交终态转换；G5b 读回实际终态（`CL-05`）并确认适用已配置对象一致及依赖就绪评估。若中途出现部分终态成功（如 Issue 已关闭而 Project 或 Multica 未同步），保留真实各系统状态，逻辑处置保持 `ACCEPTED_PENDING_CLOSEOUT` / `pending_reconciliation`，安全重试缺失转换，不反复关闭/重开已正确对象或误触发新运行。满足章 07 §4 前置条件且获授权的取消/替代若仅部分完成同步，逻辑处置保持 `CANCELLED` / `SUPERSEDED`，另记 `pending_reconciliation`，按本节非原子写入规则仅安全补齐缺失转换。下游依赖判定必须以明确的 G5b DoD 完成回执（或合同规定的 accepted-input 验收回执）为准，不得仅凭原始 Issue 关闭事件释放下游。硬依赖若要求 accepted-input，仅在合同规定验收后释放；若要求完整 DoD，须先完成 G5b，绝不以未来下游 Run 或其成功作为上游关闭前置。

- **所有工作包（含单 PR 与多 PR）**在 G5a 通过并获授权执行终态转换前，一律使用非关闭式关联；PR 描述和提交消息（含最终 squash/merge 提交消息）均不得使用会自动关闭 Issue 的关键字（如 `Closes #N`），防止合并瞬间绕过 G5a 提前关闭 Issue。终态关闭操作以 G5a 的已验证条件和适用授权为依据，G5b 回读后才确认完整 DoD。GitHub Projects 的 built-in automations 可由事件更新 Status，也可能在同步状态时改变 Issue。参见 [GitHub 官方说明](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-built-in-automations)。部署前核验已有规则，避免双向循环、自动 Done 或自动归档隐藏未完成工作。
- Multica 的 GitHub integration 文档说明读取关联 PR 与状态，不推送/评论/写 GitHub；不能假定它自动更新 GitHub Projects。若需要写入，核验授权的 GitHub API/CLI/连接能力；没有写能力则如实保留待收敛。
- 不以行政 Comment 当默认同步渠道，不假定 no-start、无 mention 或 status change 后一定无 run。历史意外启动见章 01；实际核验已配置 workflow、queue、wakeup、active run、timeline。出现未授权启动应停止冲突写入、记录并在合法权限内纠正，不重复启动。
- 当 Project/Issue、Multica、PR 有冲突：merged 但未 Done 先验全合同；Done 无必要 evidence 则标异常并纠正；failed Run 但成果已独立接受不重作；误关闭核验并修复；重复 item/task 按稳定身份和实际所有权收敛，保留历史；未接受/取消不能释放硬依赖。

复用现有 GitHub Project 与必要字段，默认不新建 Board、额外视图或自动化；仅在现行批准政策明确要求时配置并同步特定视图/字段。

## 4. Progress Report

C 汇报真实里程碑：开工、可恢复 checkpoint/实质成果、提交 QA、真实阻塞、返工结论、terminal；不用每条内部指令/commit/Review Comment 通知 GC。按 `OD-V3-04` 与 `NW-04`，长工作包的 liveness 优先用现有 GitHub/Multica 事实按需查看，不设 24/7 报告 SLA、强制心跳、常驻监控服务或常驻报告 agent。

GC 项目报告（按 Owner 请求、约定 cadence、重大风险/决策或真实交付变化）：固定 snapshot 时刻/来源；已发包（报告范围内实际已释放 WP 总数，含已取消的历史释放）、已接受（以适用验收回执为准，区分待收尾与已 Done；另记待收尾的 `BLOCKED` / `HOLD`）、尚无验收回执的已释放活跃/阻塞/待验收（含释放后进入 `HOLD`）、已释放后取消/替代、未释放（含释放前 `HOLD`）分列；不得重复计数，未释放的取消另列。若采用排除取消的净交付分母，必须同时给出总释放数、取消数和口径；不能把已取消计成已交付，不能以 Agent 自报百分比代替需求证据；关键依赖路径和下一可交付成果；每个活跃/阻塞 WP 的 owner、actual run vs status、PR/head/base、CI/QA/merge、关键失败原因/下一动作、真正 Owner decision；风险/资源/配置变化与清理欠账、与上次相比的 delta。未知数据标 NOT_VERIFIED/last-known，不虚构 ETA。长篇日报不是生产任务。

## 5. Closeout receipt

WP-ID、Issue/Project（如适用）/task/PR ID、contract revision、实际 accepted SHA/产物 digest、CI/QA/authority、最终 disposition、各系统状态与时间、依赖就绪判定（实际下游 Run 如后续发生则作为独立后置记录，非上游 Closeout 前置）、保留/归档资源和剩余欠账。报告本身不构成授权或派发。详细清理约束见章 07。
