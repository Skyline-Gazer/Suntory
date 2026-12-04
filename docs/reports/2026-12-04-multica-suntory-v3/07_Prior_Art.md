# 07 — Prior Art：PyBot、Legion、pstack 的学习与取舍

## 方法

学习目标不是复制其他系统，而是从真实项目提取可复用机制，以 Suntory 已经发生的问题验证适用性。外部报告是作者报告而非本项目实证；不能将外部大规模 Agent、模型排行榜、案例成功率或技术实现直接映射为 Suntory 性能。

## PyBot / Legion

Hugging Face field report [Scaling Swarms to Thousands of Agents](https://huggingfaceswarms-scaling-swarms.hf.space/)（2026-11-25，Carlos Miguel Patiño 等）；[PyBot 源码](https://github.com/huggingface/pybot)、[Legion](https://github.com/huggingface/legion)。原报告将共享质量尺度及整体比较视为更重要的改进，提供了从任务完成转向产品评价的经验。

| 外部机制 | 学习理由 | Suntory Adaptation |
|---|---|---|
| domain lanes | 将工作按连续产品责任组织 | Lane 完整可验收成果、固定 Builder |
| steward | 处理无人领取、待审与异常 | 保留调度容量，异常而非日常技术签字 |
| shared style + conversation deck | 独立于实现者的真实用户场景与标准 | Contract + 版本化 Acceptance Deck |
| candidate vs main | 对比实际整体行为 | 精确 frozen base / current failure baseline / candidate |
| independent review | 他人重跑比较、验证改善 | Reviewer 不自证、不改自己审查的产品 |
| merge queue | 集成结果再测试 | per-target serialized promotion / combined candidate |
| review first | 消化待审，限制堆积 | review capacity 驱动 WIP，优先 rework |
| private evaluation | 独立长期质量观察 | holdout 可用则明确隔离；长期产品 eval 与 benchmark 延期 |

PyBot 对场景比较的净改善规则适用于其对话产品，不能把安全、数据完整性、N7 不变量做加权折抵；真实回归或禁止状态必须 fail-closed。SmolTalkBench 为外部进展评估，不是每次 PR 的新硬门禁。报告中的通知机制包含控制器查询，不是通用事件推送或死锁检测证明。Legion 的 agent/operator controller 与我们原生 Multica 不是同一实现，不复制 scheduler、轮询和大型 swarm。源码固定提交与全量行为审计仍待实施时补证；目前基于 field report 与历史研究，明确不声称已复刻或验证。

## pstack

[固定快照 0.15.50](https://github.com/cursor/plugins/tree/ee0b0d82edfc0b352f78943a4703b7866d0f98e6/pstack)，MIT（Lauren Tan），通过 GitHub 内容 API 实读 selected files。四层：Principles → Playbooks → Specialized Skills → Poteto Mode orchestration。前三层是方法，第四层的内部子 agent、arena、自动合并、loop、默认模型等与 Multica 控制面冲突。不是直接安装 pstack，也不假定 Cursor-specific tools 跨 Harness 可用。

| 原理 | 具体采纳措施 |
|---|---|
| Attack the Premise | ≥2 次基于同一前提失败，先写出并反证前提；LOCKFIX 不能让 candidate 证明自身权威 |
| Model the Domain | 以状态机、discriminated union、typed model 代替同步布尔值；commit/durability/release 分离 |
| Boundary Discipline | 真实 CLI/config/remote ref 边界验证，内部共享已验证类型，不引入重复 guard |
| Architect | 比较必要形状、单一状态所有权、接口/共享写入先确定 |
| TDD / Bug Fix | before fail/after pass，真实入口先复现，cheap test 优先；关键任务强制独立 test-first |
| Sequence Verifiable Units | baseline→test→fix→check，按证据顺序小 commit |
| Interrogate / Blast Radius | 对抗性证据、真实运行、查隐蔽跨边界影响；保留有效静态/形式证明 |
| create/maintain verification skill | 项目专属 Launch/Doctor/Drive/Evidence/Cleanup、feature map、真实产品出口；验证资产维护不掩盖产品回归 |
| Correct / Reflect | 架构→类型→lint/CI→测试→文档；用真实旧缺陷证明新检查有效 |
| Experience First | 界面及 API 消费者体验、error/feedback、响应式、可访问性、交互；视觉 Reviewer 按需 |
| Formal Verification | 对并发/状态机关键性质 bounded model check 可选，不替代实际 CLI 测试，不新增强制项目 |

原版 interrogate 通过运行证明后保留 findings；Suntory 不能丢弃有证据的静态/形式化安全缺陷。原版 TDD 在不经济时可跳过；Suntory critical/repeated-failure 已批准独立 test-first 优先。原版 worker 允许较广的可逆自主操作、默认 ready PR；Suntory 明确 Owner 授权、成本、合并与独立 Gate 优先。实际源级审计和逐角色方法见 [10](10_Role_Skills.md)。

## 统一架构的职责

PyBot 定义产品如何评价，pstack 定义 Agent 如何实施与证明，Multica 负责调度与 Skill delivery，GitHub 提供持久权威及确定性强制，Suntory 冻结合同确定真正产品范围。避免三套控制面重叠。每项学习必须落地为实际 contract/case/skill/script/binding 或证据，而非仅新增 Prompt。固定学习计划见 [#42 7400769505](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7400769505)，最终批准见 [V3 Final](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403355720)。
