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

在 G2/G3 以实际全量分页读取所有 conversation/inline review/summary/threads 和 CI；状态或 review bot 完成不是完整证明。新 commit 或新建/编辑/撤销 review、comment/thread 状态变化、CI 结果变化均使受影响的 merge-readiness 失效，即使 HEAD 不变。建议 G4 晋升前由指定 promoter 重新完整核对 exact head/base、最新 reviews/threads/conversation、required checks 及有效阻塞项；存在新发现或无法读回则退回 triage，禁止晋升。最终核对与晋升之间仍有 TOCTOU 窗口：仅当实际保护规则/可信合并机制可以强制相关 required checks 与 review 条件时才宣称该部分原子保护；普通 ref CAS 只约束目标 ref，不约束评论。不能证明截止/强制语义时不得声称彻底消除竞态，按现有合同 fail closed 并提交 Owner 裁决；晋升后发现迟到的有效阻塞项立即停止下游释放，按已有安全处置权限处理，不假定自动回滚。本段是待裁决扩展，不改变现有冻结授权。Reviewer 核验后由有权限角色更新 thread；不允许为了“全绿”批量 Resolve、隐藏/删除 comments 或未经授权合并。若 bot 未运行、review unavailable 或超时，明确状态，按已批准 PR 合同处理，不创设无限等待。只对需要的 PR/HEAD 唤醒；duplicate/own-comment filter、one route、actual run receipts；如果平台没有原子去重，不能声称 exactly once。

## 5. 与 pstack / PyBot 的结合及最小验证

pstack Interrogate/Blast Radius 负责真实有效性；Babysit 只提取 review feedback/CI triage 和短回转思想，不启用自动 shipping、merge、永久 /loop。PyBot Review First 优先减少未审积压和 integrated quality；Steward 负责反馈完整，Reviewer 独立技术判断，GitHub 是真源。先验证一个真实有多个 bot comments 的 PR：收集完整性、同一 comment/edited/duplicate event、旧 HEAD comment、new HEAD、重复派发防护、实际 fix and re-review、无越权 merge，记录反馈延迟及 tokens。无需专门 Bootstrap，适用已有 PR；文档提交本身不触发该试验。

Owner 待选：A 仅保持现有 Reviewer 临时 triage；B 明确 PR Review Steward 专业职责（推荐，先兼任/event-triggered，必要时专属 agent）；C 立即独立常驻 agent（不推荐，未实证吞吐/成本收益）。无论哪种都保留现有独立 review 和 bot triage 规则。

## 6. Review Escalation Policy — repeated-failure decision tree (PROPOSED)

Owner asked how to prevent repeated unsuccessful fixes and unresolved review threads from becoming indefinite blockers. This is a proposed extension for external review, not an approval or change to OD-01..06/HOLD. The unresolved thread is a tracking object; the underlying validated finding and applicable gate determine engineering blocking. GitHub may independently enforce conversation resolution: [branch protection documentation](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#require-conversation-resolution-before-merging). Never bypass a configured rule or resolve without an evidence-backed disposition.

### State, budgets and ownership

- Count **ineffective repair cycles per root-cause fingerprint / affected invariant**, not bot comment count, model run count or PR count. Duplicate/edited/outdated comments and provider startup errors are not technical repair failures. Maintain both finding-local and WP-wide bounded budgets; neither a new comment, new HEAD, new agent nor renaming a finding resets the governing attempt budget. All existing N7 authority/recovery limits take precedence; a technical repair cycle is not automatically a new fencing epoch. Escalate immediately for critical security/data-loss/authority risk, unreliable repro, contradictory contract, or dangerous blast radius; do not require two failures first.
- Level 0: independent Reviewer validates finding and exact expected outcome; original Builder gets bounded normal remediation. On the first unsuccessful repair, require exact before/after and identify whether failure mechanism is the same; no blind retry.
- Level 1: two ineffective fixes sharing the same premise and failing the same gate => stop ordinary rework; apply pstack [Attack the Premise](https://github.com/cursor/plugins/blob/ee0b0d82edfc0b352f78943a4703b7866d0f98e6/pstack/skills/principle-attack-the-premise/SKILL.md). Steward reconciles evidence, no product implementation or technical verdict. Group repeated symptoms by invariant. Architect/qualified investigator independently reproduces, traces boundary and challenges assumption; if reviewer disagreement, appoint an independent qualified adjudicator against frozen contract. Investigation outputs ROOT_CAUSE_CONFIRMED / ROOT_CAUSE_UNDETERMINED, rejected hypotheses, evidence, minimal plan and independent acceptance controls.
- Level 2: if root cause confirmed and original Builder capable, continue same lane/owner with a revised test-first plan. If demonstrated skill/complexity gap, choose specialist/higher-capability Builder (not automatically a pricier model); use exact checkpoint, repro, rejected hypotheses, contract, patch/head and known residuals. Transfer only after actual ownership/fencing grant and old writer isolation, never share a lease, no extra paid usage without authority. Reviewer remains independent. If runtime/limit failure, route to qualified available independent resource pool without downgrading review or counting a technical failure.
- Level 3: after one proposed bounded mechanism-level correction fails, or authority/time/cost budget is exhausted sooner, stop automatic retries. Steward presents a concise decision packet: affected invariants, severity/risk, root-cause confidence, exact evidence, attempted repairs and cost/remaining budget, eligible alternatives, split/defer implications, recommended disposition. Architect can investigate read-only within authority but no endless analysis; no automatic new generation. Owner is needed only for scope/contract/waiver, extra budget or irreversible authority changes, not ordinary repair/valid false-positive triage. Thresholds are proposed defaults, not a new override of frozen N7.

### Decision routing

| Evidence | Route | Gate / thread |
|---|---|---|
| Local implementation issue, understood | Same Builder with regression | Open until independent proof |
| Same premise repeated or unknown cross-boundary root cause | Architect/Investigator; new acceptance control before fix | Open; affected lane blocked for investigation, unrelated eligible lanes continue |
| Skill gap demonstrated | Qualified expert takeover with explicit grant | Open; independent exact-head re-review |
| Disputed requirement / finding | Independent adjudicator; Owner only if real contract ambiguity/change | Evidence-backed false-positive or valid defect; no reviewer shopping |
| Duplicate / stale / invalid | Canonical finding or current-HEAD counterevidence | Document disposition; independent resolution, do not lose live defect |
| Valid but genuinely nonblocking or preexisting/out-of-scope | Linked follow-up Issue, acceptance impact and risk assessed independently; Owner if scope/waiver needed | DEFERRED_ACCEPTED only under permitted policy/authority; resolve with link and reason, never falsely FIXED |
| Valid hard invariant, unbounded uncertainty, or exhausted authority | TERMINAL_BLOCKED or safe independent split | No resolution by waiver/status/PR close; no downstream release for affected dependency |

A separate PR can proceed only if independent review proves it excludes the unresolved behavior and satisfies its own contract without depending on the blocked changes. A valid mandatory security/fencing/data-integrity defect cannot be deferred to achieve a green PR. Severity label alone is not sufficient: real contract impact governs. Closing/superseding a PR does not erase defect or qualify the product. Preserve old evidence; no unapproved merge. Track per-finding states NEW → TRIAGED → REWORK → VERIFY → VERIFIED_FIXED / FALSE_POSITIVE / DUPLICATE / DEFERRED_ACCEPTED, with ESCALATED / BLOCKED paths; thread resolution is a GitHub action after independent disposition, not the authoritative quality verdict. Keep actual merge-ready reconciliation bound to current HEAD and all relevant findings/checks.

### Suntory LOCKFIX example

R6 passed 44/44 helper selftests yet independent review found old run/lease self-authority and actual CLI defects; this is a repeated premise/invariant failure, not a reason to send the same task to a stronger model blindly. Stop old domain, Architect clarifies independent coordinator grant/old path invalidation and actual CLI acceptance, independent Reviewer defines negatives before implementation, original or qualified successor Builder repairs only under approved bounded successor authority. No defer of N7 or W1 release before genuine accepted prerequisite. V3 remains HOLD; no task dispatch.

Proposed policy for review: normal repair → same-premise escalation → independent RCA / contract clarification → same-owner or qualified expert repair → evidence-backed resolution / safe split or deferred accepted / terminal blocked. No per-comment always-on agents, polling, automatic paid upgrades or merge. PR Review Steward owns tracking and routing; Reviewer owns technical verdict; Steward owns affected lane and resource reconciliation; Architect owns investigation/design when needed; Owner owns exception authorization.
