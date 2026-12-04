# 08 — V3 Lane-based Engineering Delivery

**TEMPORARY REVIEW TRANSFER / NOT CURRENT PRODUCT DOCUMENTATION / DO NOT MERGE INTO DEV.** 本报告分支仅用于中转审核，不是 docs/README.md 所定义的权威当前行为文档，不应纳入正式索引；如需持久归档，另由 Owner 裁决非权威归档位置及公开披露范围。

**APPROVED DESIGN / HOLD / NOT DEPLOYED.** [Final Baseline](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403355720)、[OD-06 authorization](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7403354825)。目标是减少交接、错误依赖与自证返工，确保真实产品交付。以下为逻辑设计，不是 Multica 已实现的数据结构或强一致性承诺。

## 平面与角色
```mermaid
flowchart TD
 O[Owner: scope and authorization] --> G[GitHub: contracts / PR / acceptance]
 G --> S[Steward: admission / exceptions]
 S --> A[Architect on demand]
 S --> L1[Lane A Builder]
 S --> L2[Lane B Builder]
 A --> L1
 A --> L2
 L1 --> R1[Independent Reviewer]
 L2 --> R2[Independent Reviewer]
 R1 -->|rework| L1
 R2 -->|rework| L2
 R1 --> F[Integration Frontier]
 R2 --> F
 F --> V[Integrator if needed]
 V --> G
 G -->|accepted evidence| S
```
Control Plane: Multica；Execution Plane: Agent/Model/Harness/Runtime/Worktree；Evidence Plane: logs, test, exact SHA/digest；Governance Plane: Owner/GitHub/CI/permissions/independent review。角色、模型、Harness、Runtime、额度池不是一一对应。

| Role | Trigger and responsibilities | Prohibited |
|---|---|---|
| Steward | 新目标/异常/终态；校验合同与资源，唯一首次派发，收口、释放 eligible lane | 写产品、技术自签、轮询占用、绕过授权 |
| Builder | 领取 exact scope/base/owned paths/grant；端到端实现、测试、PR 与 rework | 自审、改独立期望、无权合并、nested routing |
| Reviewer | exact head / deck / qualification；独立重跑、对抗检查、bot triage、SHA-bound verdict | 自审、修自己签的代码、UNKNOWN=PASS |
| Architect | 复杂/共享接口、合同冲突、重复失败；最小设计、invariants、权责 | 每任务强制前置、擅改冻结要求 |
| Integrator | 系统级/多 PR、真实集成；组合验证及经指定 promotion | 日常中转、未授权合并 |

三核心+二按需；UI/UX/security/performance 是 specialist Reviewer profile。另见 [17](17_PR_Review_Operations.md) 新 PR review coordination 扩展提案，**尚未批准新增角色**。

## Lane & dependency

Lane 是完整可独立验收结果，必须固定 WP、scope、base、路径所有权、接口、deck、Builder、Reviewer 资格、grant、PR head、证据。不是按工作流阶段拆。相同文件不能安全并发则单写者或序列边；共同冻结合同可使独立工作并行。

| Edge | Mapping |
|---|---|
| HARD_ACCEPTANCE | 真正 accepted artifact 前置；native blocker + 独立验收证据 |
| HARD_INTERFACE/OWNERSHIP | 必须先确立接口/唯一 writer；可冻结 interface 后并行 |
| SOFT_CONTEXT | 只读链接，不建立 blocker |
| RESOURCE_QUEUE | WIP/容量，不伪造产品依赖 |
| EXTERNAL_BLOCKER | 只阻塞受影响路线，不全局停 |

当前 W1 五包仅直接依赖 LOCKFIX，随后汇入 W2；config×taxonomy schema、taxonomy×surfaces URN、surfaces×Pagefind eligibility、surfaces×attachment publication 是潜在接口风险，非已实证文件冲突。保持冻结 DAG。

## 逻辑状态及 Gate

| State | Gate |
|---|---|
| Backlog | 不满足合同/依赖/资源/权限，不可直接 @ 绕过 |
| Ready | G0：exact base、owner、contract、deck、grant 与资格 |
| In Progress | G1：真实 test、commit、PR exact remote head |
| In Review | G2：independent exact-head review / PASS、CHANGES_REQUIRED、BLOCKED、INCONCLUSIVE |
| Merge Ready | G3：CI、bot triage、prospective combined verification（适用） |
| Done | G4：authorized acceptance/promotion，实际结果与 release receipt |
| Blocked | 类别、affected set、证据、下一步；不假 PASS |

研究分支 promotion 不等于 main merge。新 head/digest 使受影响的证据失效，最终 qualification 必须针对实际组合结果。下游在验收前保持安全 backlog，不能仅凭 Closed/Cancelled 或移除 blocker 释放；实际 native 能力必须验证，若无法保护则 stop。

## 原生交接协议

Steward first dispatch → Builder direct native handoff → independent Reviewer → CHANGES_REQUIRED 回原 owner；PASS→Steward 或按需 Integrator。每 transition 仅一个 route，不同时启用 fixed handler、mention、wakeup。直接 handoff 的固定阈值（同两成员三轮、24h 20次、失败、无下一负责人）会返回 leader，不是工程恢复预算；部分非指定更新也会唤醒 leader。[官方 Squad](https://multica.ai/docs/zh/squads)、[Wakeups](https://multica.ai/docs/zh/issue-wakeups)。

最小逻辑 receipt：wp/lane/contract_ref/authority_ref；attempt_epoch/lease/owner_run/attempt_branch；phase/exact_head/deck_ref/review_attempt；expected_next/eligible_route/trigger_id；actual queued/running/terminal run receipt/verdict；blockers/affected set/next action。Identity = WP + fence/attempt + phase + SHA + authorized review attempt。查看实际已有 queue、run、rule，不把 LLM 检查当原子去重。失败时 bounded reconciliation，必要使用 verified leader routing，非自制 scheduler。

| Exception | Action |
|---|---|
| 技术 FAIL | 同 Builder 修，非换 reviewer 找 PASS；≥2 次同前提失败先 Architect |
| Runtime/供应商失败 | 保存证据，合格独立 fallback，唯一触发，quota 不足 stop |
| orphan/stale step | 核验 step、receipt、规则；不可盲 retry 409 |
| capacity | review-first、Steward reserve，真实 reviewer capacity 控 WIP |
| contract conflict | 最小 shared interface；重大冻结变化需 Owner |
| invalid grant/old writer | reject；无真实撤销或新 grant 不写 |
| exhausted | terminal-blocked，停止自动唤醒与付费升级 |

初始最多两 active lanes 为可调候选，非必须并发。终态汇总可报告非 PASS；不新增 W0、全量 benchmark、常驻 agent。批准方案 C 优于 fixed stage 或所有交接 central steward，仍需实际运行验证。详细 [OD-03](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7400924524)、[批准](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403187011)。
