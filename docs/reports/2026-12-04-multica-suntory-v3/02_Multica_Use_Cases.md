# 02 — Multica 应用场景、选型与未来用途

## 需求而不是工具驱动

采用 Multica 的初衷不是多一个 Dashboard，也不是为产品引入 AI 依赖，而是替代 Owner 在多个模型/Harness 之间的重复中转：拆分任务、将固定合同送到正确 Agent、等待异步执行、收集报告、发起独立 Review、返工、同步依赖与 GitHub，出现配额耗尽或 Runtime 失败时恢复上下文。Suntory 的大量研究和候选包实验天然可分片；人工中转会随角色、依赖和并行数增长，且任务上下文易漂移。

| 需求 | 采用能力 | 不能假定 |
|---|---|---|
| 持久任务上下文 | Project/Issue/Comment/Artifact/Run | 评论不等于有效验收 |
| 异构执行 | daemon/runtime/Agent + 本机 Harness | 同模型名不等于同资格、同额度或同成本 |
| 并行隔离 | Repository Resource、Worktree、独立 branch | Squad 不自动提高并发，也不是全局锁管理器 |
| 自动交接/复审 | Workflow、Squad、@mention、Wakeup | Run complete 不等于 issue done；事件可能绑定旧 step |
| 依赖调度 | Native blockers | cancelled/removed blocker 也可释放；不是产品 Gate |
| 知识复用 | Workspace Skills、共享合同 | 安装不证明实际加载或遵循 |
| 可观察性 | Runs、usage、状态、GitHub readback、MCP | token 计数不等于费用；看板不是产品状态真源 |
| 失败恢复 | native wakeup、有限接管、checkpoint | retry 不能刷新过期 authority；原生并不自动实现 N7 |

## 职责分离

```mermaid
flowchart LR
 O[Owner: scope and irreversible decisions] --> G[GitHub: contracts / PR / evidence]
 O --> M[Multica: issues / runs / coordination]
 G --> M
 M --> R[Daemon and heterogeneous harnesses]
 R --> W[Isolated worktrees]
 W --> G
 M --> Q[Read-only gateway / MCP]
 Q --> C[External observer]
```

GitHub 负责冻结输入、版本、审查、CI、产品验收权威；Multica 负责实际任务/Run 状态与调度；执行宿主负责工具、资源与隔离；Evidence Plane 保存可重跑证据。Owner 只决策产品范围、授权、重大成本及不可逆行为，不再转发每条 Agent 消息。外部主控通过 MCP 读状态即可减少中转，不能把 MCP 当成任务执行权威。

## 当前场景

1. Shared PoC：12 类实验并行执行，独立证据、Gate、Owner Brief 与 Final Combine；独立 negative result 也需收口。
2. 规划与评审：GLM Integration Closeout、Neon 规划审查、N1–N7 矫正、冻结规划、后续真实执行。
3. Toolchain/Governance：共享验证脚本、Checkpoint、Fence、权限、故障注入、跨 Runtime 接管。
4. 真正产品交付：LOCKFIX 先解除硬前置，W1 多模块按 Lane 独立交付，W2/W3 集成与资格。
5. 运行观察：ChatGPT/MCP 读取状态、长评论、Run 及 usage，再交叉核对 GitHub。
6. 上游协作：可复现的 Multica/Harness 缺陷单独反馈，分别提交 PR，不混入产品修复。

## 后续使用场景（计划，不是已验证能力）

- 同一工程模式复用于其他仓库：独立资源绑定、少量可复用角色 Skill、具体项目 Verification Skill、按风险定义 Gate。
- 分析/研究/迁移：文档与源码审计、跨模块研究、分片回归，保留工作所有权，避免大 Prompt 重开。
- 前端：UI/UX 专业审查按需激活，浏览器证据、截图、交互、a11y、移动端；macOS GUI E2E 作为独立后续候选，见 [#28](https://github.com/Skyline-Gazer/Suntory/issues/28#issuecomment-7380901632)。
- 故障恢复：原生事件接收、异常 Steward、必要时人类明确重新绑定。Mac notification 被观察到，不证明官方外部 WebSocket/API 推送可用；自定义 MCP listener 或 WebSocket 桥只在官方缺口实证后单独评估。
- 角色资格 Benchmark：从真实 Case Study 抽象盲测，衡量 Cost per Accepted Task 与接管质量，见 [#31](https://github.com/Skyline-Gazer/Suntory/issues/31)。
- 可复用编排可靠性：单独 [#41](https://github.com/Skyline-Gazer/Suntory/issues/41)，不成为当前产品关键依赖。

不适合使用 Multica 的场景：非常小且可单 Agent 完成的任务、简单确定性 CI、实时强一致锁、不可用模型的自动补偿。优先原生 Git/CI/脚本处理可确定性问题，不将 LLM 当轮询器或锁管理器。现阶段不建设第二套 Scheduler，不开启 MCP 写入，不迁移所有项目。

## 选型成功标准

有效性以已验收产品增量、人工中转次数、等待/重工、可复现证据、资源成本与失败恢复衡量，而非工具数、并发数或产出文字数量。真实对照尚不支持断言 Multica 比手工更省钱或 V3 比 V2 更高效。资料来源：[#28](https://github.com/Skyline-Gazer/Suntory/issues/28)、[#42 Final Baseline](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403355720)、[Multica 中文官方文档](https://multica.ai/docs/zh)。
