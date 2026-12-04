# 11 — Multica 原生部署与资源配置

**OD-05 原则已批准；HOLD，不实际部署。** [权威](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403225074)。2026-12-04 再读官方中文文档。当前线上文档随版本变更，不代表历史 DevBox 0.14.0 (3d2dbf62a) 全部支持；每条命令先对本机 --help。部署前实际 readback，禁止改共享 V2 workflow/agents/settings 或现有 agy。

## 原生能力与限制

| 能力 | 官方文档及应用 | 核验要求 |
|---|---|---|
| [Core concepts](https://multica.ai/docs/zh/core-concepts)、[中文首页](https://multica.ai/docs/zh) | project、issue、agent、run、runtime | 区分业务任务与执行实例 |
| [Workflow](https://multica.ai/docs/zh/workflows) | project-level steps/handlers/next/back | 实际状态可用性；不让固定 handler 与 direct handoff 双派发 |
| [Issues](https://multica.ai/docs/zh/issues)、[Resources](https://multica.ai/docs/zh/project-resources) | dependencies、repo resource | actual repo SHA/worktree、真实 edge；取消/移除 blocker 不等于工程 PASS |
| [Squads](https://multica.ai/docs/zh/squads) | leader-first、direct member handoff、exception return | 3 rounds/20 handoffs per 24h 固定阈值，失败或无下一个负责人回 leader；非通用跨 issue 调度器 |
| [Wakeups](https://multica.ai/docs/zh/issue-wakeups) | time、comment、field/status、terminal run、subtasks、linked PR CI/merge/conflict、custom events | 一次/有界重复；检查原始条件、filter、consumed、actual receipt；不假定支持任意 GitHub Review Comment |
| [Skills](https://multica.ai/docs/zh/skills) | workspace package、role binding、runtime delivery | import snapshot、revision、context receipt；文件交付 ≠ 被读取/应用；不覆盖旧名称 |
| [Agents](https://multica.ai/docs/zh/agents)、[Providers](https://multica.ai/docs/zh/providers) | instructions、runtime/model/effort、access、concurrency、不同 provider skills | 真正 model slug/route、实际 quota、harness 发现路径 |
| [Daemon / runtime](https://multica.ai/docs/zh/daemon-runtimes)、[CLI](https://multica.ai/docs/zh/cli) | 本机 daemon、执行与状态读回 | host identity，installed version，auth 与权限 |
| [GitHub integration](https://multica.ai/docs/zh/github-integration) | 只读授权仓库，PR 自动/手动关联、CI/mergeability snapshot、可选 merge→status | 集成不写评论/commit/check，不证明 review-comment event；PR auto-complete 保持关闭，避免全局设置变更 |
| [Auth tokens](https://multica.ai/docs/auth-tokens) | 受控认证 | 最小权限、禁止 secret 入库 |

GitHub 关联规则：分支名或标题含实际 issue identifier，或正文 closing phrase；普通 Related to 不自动关联。手动粘贴 PR 链接可验证。CI 无 check 不等于绿；过期快照不能用作准入。官方原生 PR wakeup 支持 CI/merge/conflict，但未明确保证逐条外部 review comment；见 [17](17_PR_Review_Operations.md)。

## 候选资源矩阵（不是当前有效资格证明）

| Role | Primary candidate | Conditional alternative / boundary |
|---|---|---|
| Steward | GLM / OMP | DS 合格路线；保留 coordinator slot |
| Builder | Composer 2.5 / Cursor | GLM 或 DS 独立额度池；实际 Composer route 已有运行证据，非普适质量资格 |
| General Reviewer | DeepSeek Flash | GLM，实际风险资格/独立性 |
| Critical Reviewer | Sol / OMP | 仅此前 #15 scoped N5 technical authority；upstream attribution unverified；其他路线须符合冻结资格 |
| Architect | Neon（隔离恢复后） | Sol 或另合格路线；设计者不可独立自签 |
| Integrator | GLM / DS 合格路线 | 按需，遵守 N5 和单一 promoter |
| UI/UX reviewer | 未选型 | 真实视觉及 browser tools，后续激活 |

OMP/Codex 同一订阅额度池的切换不是额度 fallback；同一 provider alias 也不等于独立模型。使用已隔离 OMP 严格配置（历史 retry.modelFallback=false，实际路径和 effective settings 本机核对），不静默 provider routing。模型列表、配置和推理 receipt 分开记录。无额外付费权限，不公开账户 ID、私有库存或 token。优先按实际任务成本及质量选择，不建全模型评测。agy 不进入当前 pilot critical path。

## 操作 Runbook（只在 Owner resume 后执行）

1. Readback installed CLI/version、daemon/runtime/agents、资源、quota/permissions 与当前 V2 snapshot；禁止共享 host 变更。
2. 建隔离 V3 project/workflow（或验证等价隔离），绑定 canonical repo，唯一项目/agent/skill/squad 名称；不切换 active V2 project-wide workflow。确认原生设置是否允许单条安全 route；不能隔离则 stop。
3. 准备源审计后的 compact role packs，导入固定 revision；绑定对应 agent；共享 Governance 与 applicable verification。先检查 agent name/model/runtime/effort/cap/allowed paths/权限；不要把 upstream pstack installer 直接跑在生产。
4. 创建 V3 Squad，Steward leader；只在 installed CLI 支持且实际可验证时采用 direct mode，必要局部 leader routing。Agent instructions 定义 role/authority/trigger/receipt；Skill 方法；Workflow 调度；CI 实施硬门。
5. 以实际 LOCKFIX 第一次真实验证收据检查 Bound→Delivered→Applied→Effective；不要新增昂贵 mock bootstrap。独立资源/branch、权限、queued run、旧路径撤销、唯一 promoter 在产品写前核验。回滚仅 pilot 对象，不修改 V2 全局。

官方 CLI 示例（占位符必须替换，**不是已执行命令**）：
```sh
multica --version
multica agent list
multica agent get <agent-id>
multica agent create --help
multica agent update <agent-id> --help
multica skill list
multica skill import --help
multica skill import --file ./v3-builder-delivery.skill
multica skill get <skill-id>
multica agent skills add <agent-id> --skill-ids <skill-id>
multica squad create --help
multica squad create --name "Suntory V3" --leader <steward-id>
multica squad member add <squad-id> --member-id <agent-id> --type agent --role "Builder"
multica squad update <squad-id> --handoff-mode direct
```
官方文档支持 import local archive、add binding、direct squad；实际安装版本 help 为准，缺少某参数不要猜。不要用 set/overwrite/refresh 无意替换旧绑定或源代码。UI 可用 Skills 页面 import→agent Skills 添加；run context receipt 查看路径与 delivery status，工具调用与真实结果验证 application。

## Deployment manifest 验收

记录 source commit、package digest/license、project/squad/agent/workflow ID、runtime version/host、requested/effective model/route、quota pool（非秘密标记）、concurrency/access、binding revision、trigger/receipt、fallback qualification、rollback manifest。不得在公开 repo 放真实认证内容。技术 eligibility、resource availability、independence 三者都满足才派发。当前没有该 manifest 的 actual values，MCP 不提供写或完整 native config inventory。
