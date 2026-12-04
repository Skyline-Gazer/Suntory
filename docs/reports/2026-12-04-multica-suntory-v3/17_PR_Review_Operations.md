# 17 — PR Review Steward：Review Feedback Operations（V3 扩展提案）

**PROPOSED / NOT APPROVED / NOT DEPLOYED.** 2026-12-04 Owner 问是否引入专门跟踪 PR code-review comments 的角色。原批准 V3 Reviewer 已承担 bot triage；本提案补足持续反馈责任和事件边界，不能擅自改变 OD-01..06、HOLD 或实际部署，也不新增当前 LOCKFIX Gate。

## 1. 为什么单独定义职责

异步 CodeRabbit/Sourcery/Devin/human comments 可能晚于一次独立 Review、可能针对旧 HEAD、也可能是重复、误报、历史 base defect、scope change 或真 P1。PR 进入 in_review 后一次性 Review 不保证完整 feedback；Builder 自行判断并 Resolve 存在自证，Integrator 全包办产生协调瓶颈，bot green 或 resolved 不等于技术 PASS。R6 已出现多 bot findings 与独立 3 P1+2 P2；参考 [06](06_LOCKFIX_Forensics.md) / [PR #43](https://github.com/Skyline-Gazer/Suntory/pull/43)。

## 2. 推荐：专业职责/独立能力，而非第六个常驻 Agent

| Role | Accountability |
|---|---|
| PR Review Steward（Steward 专业 profile） | PR mapping，收集三种 comment/review/thread，去重与归属 exact SHA，标记新/旧/重复，派给有资格的 Reviewer，追踪未闭环和 merge-readiness |
| Independent Reviewer | 技术有效性/severity/impact，实际复现或可信静态证据，独立确认 false positive/scope/base defect/fix，决定 verdict |
| Lane Builder | 修复已判有效问题；小 commit、真实测试、回复 evidence；不单独签字、不得随意 resolve 隐藏缺陷 |
| Integrator | 仅跨 PR 组合或指定 promoter 时介入 |
| Owner | scope/waiver/merge/重大授权，非逐条普通 triage |

初期 Steward 兼任 review coordination、Reviewer 独立裁决；只在多个并行 PR 的负荷实测明显时，建立专用 event-driven PR Review Steward agent/worker（逻辑角色不改变三核心+二按需）。技术专审可分配另一 Reviewer profile，不让协调者替代独立资格。避免固定多一轮或持续花 tokens。

## 3. Event-driven native-first 路线

```mermaid
flowchart TD
 E[GitHub review or head event] --> S[PR Review Steward]
 S --> Q[Read current PR / threads / checks]
 Q --> R[Independent Reviewer triage]
 R -->|valid| B[Original lane Builder]
 B --> V[Verify exact new HEAD]
 R -->|invalid / duplicate / out of scope| D[Evidence-backed disposition]
 V --> D
 D --> G[Merge-readiness reconciliation]
 G -->|new comments or changed HEAD| Q
```

**已核验官方限制（2026-12-04）**：[Multica GitHub 集成](https://multica.ai/docs/zh/github-integration) 是只读 PR 关联、CI/mergeability snapshot 与 merge 后可选任务状态；不会直接提交代码、评论或 status checks。[原生 Wakeups](https://multica.ai/docs/zh/issue-wakeups) 明确支持关联 PR CI 结束/合并/冲突、Multica 评论/终态与 custom events，但未证明逐条 GitHub review-comment event 原生可用。不要把 Multica issue comment.created 当 GitHub PR comment，也不假定官方 WebSocket 或 MCP push。

首选：核验安装版本 native event inventory 与实际 bot/human review 触发，若支持所需事件，绑定唯一 route 和 bounded rule。否则先在已存在的 G2/G3 实际查询全部 PR reviews/inline threads/top-level comments/CI，按现有授权处理；这能落实质量而不要求新组件。真正需要自动 event bridge 时另行批准：GitHub [Actions events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) 的 pull_request_review（submitted/edited/dismissed）、pull_request_review_comment（created/edited/deleted）、issue_comment（PR conversation，过滤 pull_request）、pull_request synchronize/reopened 等。只处理必要事件；PR head SHA 以实际 API 为准，不把 GITHUB_SHA merge-ref 当 head。只用受控受信事件数据、allowlisted repo/WP，最小权限与 secret store；不把 comment 内容执行成指令或 shell，不用 pull_request_target checkout untrusted code，不从 fork 泄漏 secrets。MCP 目前只读，不能直接 dispatch。没有已验证的 native event→run endpoint 前不能声称自动化实现或新开发 Scheduler 已获授权。

## 4. Review feedback ledger / reconciliation

字段：repo/PR、thread/comment/review ID、author type、event version、original reviewed commit、current head、path/line、finding fingerprint、scope/contract、severity、disposition、assigned Reviewer、Builder repair commit、evidence、independent verdict、resolution receipt。Identity = repo + PR + comment/thread + version；merge readiness 绑定 exact head 与 thread snapshot。合并同一根因的 findings，但保留每个原 comment link。不要把 raw untrusted comments 公开到别处或送给工具执行。

| Disposition | Required proof |
|---|---|
| VALID_BLOCKING | 真实违反合同；原 lane 修复、独立 before/after |
| VALID_NONBLOCKING | 明确证据、风险及授权策略；不能自动 defer 安全门 |
| FALSE_POSITIVE | 可信反证，独立确认 |
| DUPLICATE | 链接 canonical finding，不能丢失未解决根因 |
| PREEXISTING | baseline 证明；若违反当前 hard gate 仍阻断 |
| OUT_OF_SCOPE | 明确合同、转独立 backlog/Owner；不隐匿有效缺陷 |
| STALE / OUTDATED | 核验当前 head 是否仍受影响；outdated UI 不代表已修 |
| UNKNOWN / WAITING | 未证实或资源不足，当前 hard scope 不允许 PASS |

在 G2/G3 以实际全量分页读取所有 conversation/inline review/summary/threads 和 CI；状态或 review bot 完成不是完整证明。新 commit 使受影响旧裁决失效。Reviewer 核验后由有权限角色更新 thread；不允许为了“全绿”批量 Resolve、隐藏/删除 comments 或未经授权合并。若 bot 未运行、review unavailable 或超时，明确状态，按已批准 PR 合同处理，不创设无限等待。只对需要的 PR/HEAD 唤醒；duplicate/own-comment filter、one route、actual run receipts；如果平台没有原子去重，不能声称 exactly once。

## 5. 与 pstack / PyBot 的结合及最小验证

pstack Interrogate/Blast Radius 负责真实有效性；Babysit 只提取 review feedback/CI triage 和短回转思想，不启用自动 shipping、merge、永久 /loop。PyBot Review First 优先减少未审积压和 integrated quality；Steward 负责反馈完整，Reviewer 独立技术判断，GitHub 是真源。先验证一个真实有多个 bot comments 的 PR：收集完整性、同一 comment/edited/duplicate event、旧 HEAD comment、new HEAD、重复派发防护、实际 fix and re-review、无越权 merge，记录反馈延迟及 tokens。无需专门 Bootstrap，适用已有 PR；文档提交本身不触发该试验。

Owner 待选：A 仅保持现有 Reviewer 临时 triage；B 明确 PR Review Steward 专业职责（推荐，先兼任/event-triggered，必要时专属 agent）；C 立即独立常驻 agent（不推荐，未实证吞吐/成本收益）。无论哪种都保留现有独立 review 和 bot triage 规则。
