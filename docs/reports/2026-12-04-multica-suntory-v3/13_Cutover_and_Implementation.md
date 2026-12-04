# 13 — V3 MVP Cutover、实施与回滚

**APPROVED / FROZEN / HOLD**，Owner 12-04 明确“批准，然后你固化一下方案。等我下一步”。[权威 #15](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7403354825)、[V3 Final](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403355720)、[OD-06](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403319928)。当前报告交付不是执行 release。下面是恢复后的实施规格，未创建 WP、实际 agent/skills、branch 或运行（报告专用文档分支除外）。

## 1. 三条准备 Track

| Track | Concrete output | Acceptance / ownership |
|---|---|---|
| A Skill Engineering | 五角色 SKILL.md、governance、verify-lockfix、source/license/dependency manifest | actual package、readback revision；单独 docs/skills PR；不改产品 |
| B Native Deployment | 隔离 project/squad/agent/role binding、runtime capability/resource/permission manifest、one route、rollback | actual IDs、available models/capacity/eligible independent routes；不修改 V2 共享配置 |
| C Quality Engineering | independently authored executable Acceptance Deck、baseline negatives、Architect N7 authority design | exact R6 head、real CLI expected outcomes、pin/test ownership、失败证据；只读准备 |

可安全并行，不增加新的 W0、三轮审批或无关资格。Owner 明确 resume 后，A/B/C 准备阶段可并行开始；C 的只读准备负责创建并独立验证 deck 与 N7 authority design、基线反例（不修改产品或旧候选），不以自己尚未产出的 deck/authority 作为启动前提。C 准备可使用已授权且合格的人员/路线；若资格不足，仅保留可合法开展的只读分析，不签署独立验收。产品实现阶段（Lane A/B）才要求相关 skill、已验证独立 authority/旧路径撤销、deck 与 N5 route 全部 ready；未满足则不派发 writer。一个 accountable coordinator；真实模型额度与独立性不足明确 blocker。Abstract v1.2 的 Git-first 替代路径仍是待裁决建议，不自动改变下文已批准方案。

## 2. OD-06 C：解决 exhausted N7

原 §6.2 [frozen contract](https://github.com/Skyline-Gazer/Suntory/blob/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/05-governance-and-recovery-contracts.md#L150-L178) 规定 epoch 1–3、unique lease/owner run/attempt branch、coordinator metadata 在 replacement dispatch 之前、single promoter CAS、stale comments reject。R6 旧 lease/run 复用失败。A 继续 epoch3 错误；B epoch4 违反冻结；C 是明确授权的**一个独立后继 WP**（建议 B2-W0-LOCKFIX-V3），不是 reset 原计数，不假历史 PASS。

原 THEB-38 terminal-blocked，保留 #40/#43 与旧 attempt branches；append-only mapping old WP/attempt/PR→successor/target，实际 revoke old promotion path、检查 old active/queued/rules 与 stale writer；scope-only disable，保留历史不清理未恢复 work。新的 distinct WP domain 1–3、unique grants、exact attempt refs；每 writer 独立 owner/lease/run，不共享 fence。无法证明撤销或在真实平台流程绑定 owner run 前 grant 的，**不写入**，不虚构接口；若新 domain exhausted，不自动再生成。指定唯一 promoter，verified actual remote refs、reviewed exact fix pin、expected old SHA CAS；拒绝 candidate-controlled env/default 权威。权限/CI 与 actual CLI negative cases 强制，非仅 prompt。

## 3. 实际交付

Lane A checkpoint & lock correctness：LF-02..05，两真实入口一致、malformed fail-closed、commit/durability/release 区分、fd mode/no-follow、既有回归。Lane B N7 authority/promotion：LF-01、independent coordinator tuple、live refs/fix pin、stale domain/lease/run、old path invalidation、valid CAS positive. Architect 先解决共享权威/接口；实际源码路径冲突时单 owner 或序列，独立 PR 在真正 disjoint scope 下优先；两 lanes combined result 独立审查，不在旧 PR #43 写。Workflow/skills PR 与 repair PR 不混。

G0 准入和 grant、独立 test-first；G1 real before/after evidence + exact SHA；G2 clean independent review，N5 scoped authority/route qualification、bot triage；G3 组合实际验证、exact target CAS；G4 经授权 promotion / acceptance。若 candidate head 变化，重新核验影响；不自动 merge。只有 accepted successor evidence 和安全依赖替换才能解除原 hard prerequisite；禁止仅将 old failed issue 标 Done、Cancelled 或删 blocker 来释放。THEB-39–43 eligible 后按 verified WIP 释放；W2 5/5 accepted exact branches、921d3ec1 lineage，W3 frozen DAG。不扩大 L2 及产品范围。

## 4. Resume checklist / rollback

- [ ] Owner 下一步明确 resume 后重新实读 #15/#42、PR/branch/issue/active/queued/rule。06:18 UTC snapshot 非永久证明。
- [ ] actual isolated native capabilities、real quota/eligibility、roles/instructions/skills/receipts。
- [ ] independent deck baseline controls 与 grant ownership design，old-path revoke 证据。
- [ ] unique scope writer、actual run receipts、direct handoff/rework；exact-head independent review，所有硬门无 UNKNOWN。
- [ ] combined result + authorized single promoter；真实 W1 launch receipt。
- [ ] record binding/delivery/application/effectiveness、rework、人为干预、计量覆盖与 actual accepted increment。

配置失败：只停 pilot bindings/routes，保留原 V2 和历史；不复活 exhausted old writer。产品失败：bounded rework、同前提重复失败先 Architect；exhaustion terminal-blocked，不额外消费。若实际 W1 未启动，pilot 不能宣称完成。W1 accepted product increment 是 V3 broader adoption 证据。#31 benchmark、#41 reusable reliability、agy 隔离研究、MCP write、UI/UX future profile 依授权延期。

**新增 PR Review Steward 提案**参见 [17](17_PR_Review_Operations.md)；已批准的 reviewer bot triage 仍适用，额外独立角色或事件自动化待裁决，不成为当前新硬前置。
