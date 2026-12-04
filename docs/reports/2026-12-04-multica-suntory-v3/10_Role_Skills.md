# 10 — Role Skill Engineering

OD-04 C：Trim + Adapt + Native Injection，已批准；包尚未生成/import。固定 [pstack 0.15.50](https://github.com/cursor/plugins/tree/ee0b0d82edfc0b352f78943a4703b7866d0f98e6/pstack) MIT (Copyright 2026 Lauren Tan)。若复制 substantial 内容必须带版权及 LICENSE；本报告为方法适配说明，不重新分发 upstream SKILL。

## 源码实读台账（固定 commit，blob 短 SHA）
| Relative path | Blob |
|---|---|
| plugin.json / LICENSE | 1e3a0862 / 6b540023 |
| skills/poteto-mode/SKILL.md / worker.md | 82a19417 / 213fd63a |
| skills/poteto-mode/playbooks/bug-fix.md / feature.md / session-pickup.md | 0e9e734e / 27d76a56 / fcde2b22 |
| skills/architect/SKILL.md / tdd / interrogate / blast-radius | 0c1a1338 / ca6f24c9 / 169f5b47 / 1f5c9514 |
| skills/create-verification-skill/SKILL.md / maintain-verification-skill | 140d033a / a2680b91 |
| skills/reflect/SKILL.md / correct / create-formal-verification-skill | e7bcc3aa / c45e06f4 / 92f7aa4f |
| skills/principle-attack-the-premise/SKILL.md / model-the-domain / boundary-discipline | 5ee25b02 / 88ba012f / 95b2209c |
| skills/principle-sequence-verifiable-units/SKILL.md / experience-first | 3998185a / 5ea51741 |
| docs/harness/claude-code.md | 2a59bc80 |

session-pickup 是 playbook，非独立 Skill；独立 pause-safely、principle-visual-parity 猜测路径返回 404，未证明实际布局。其余 transitive references、arena、cursor-team-kit、external scripts 与 license closure 未完全读，须真实实施时核验，不能标全量完成。

## 最小 Role Pack
| Pack | Method & trigger | Output / boundaries |
|---|---|---|
| v3-governance | 所有角色权限/固定 refs/receipt/预算 | concise always-on instruction；不靠 skill enforcing |
| v3-steward-delivery | session-pickup, reflect, review-first, exception/reconciliation | exact state readback/dispatch receipt；不写代码或自签 |
| v3-builder-delivery | feature/bug-fix/TDD/model-domain/boundary/runtime-forensics/sequence | real before/after, scoped diff/PR, evidence；不 nested spawn |
| v3-independent-review | interrogate/blast-radius/verify/maintenance | independent exact-head findings, root proof, bot triage；不修自己裁决的代码 |
| v3-architecture-contract | architect/attack-premise/domain/ownership/bounded formal | minimal interfaces/negative controls, compare options only useful |
| v3-integration-verification | sequence/blast-radius/actual combined behavior | exact combined SHA/digest, authorized promotion evidence |
| verify-lockfix | create/maintain verification skill method | launch/doctor/drive actual writer & CLI/evidence/cleanup, fixture and scripts |
| verify-suntory-web | 后续 UI 激活 | 真实 consumer/browser/feature map |

候选五角色包+共享资产，不必几十个 binding。共享治理、角色任务触发保持短；详细 procedures 按需。Skill frontmatter/name/description/support files 与来源、license、hash、revision、依赖、harness 适配、实际 binding IDs 组成 manifest。实际输出单独 docs/skills PR；不得将报告当作已经写好的可导入 .skill。

## Trim 细节

保留原则、repro、actual verification、ownership、boundary；移除 Poteto Mode 默认编排、worker 的 nested agent、model slug defaults、arena/swarm 默认多模型、autopilot/shipping 自动合并、babysit/loop 持续轮询、无核验的 Cursor-specific tools。保留按需 formal verification/prototype；不得另设强制项目。原版 interrogate 偏向运行证据；适配后可信静态/形式证明也可成为 finding。原版 TDD 可因成本跳过，本项目关键任务的 independent test-first 优先。原版 worker 规则不覆盖 Owner authorization、frozen contract、cost、scope。Correct 优先 architecture→types→lint/CI→tests→docs，Reflect 将重复错误转成可验证修正而非无限写 Prompt；skill edits 走治理。至少两轮同前提失败先挑战假设。

## Injection 与资格

Multica workspace Skills + role Instructions + native Squad / Workflow；原始上游 disable-model-invocation 与 slash-command 语义不应照搬到非 Cursor harness。唯一名称，禁止覆盖共享 V2 bindings；reference pin + manifest digest；先在隔离 V3 角色中 verify import/bind/delivery，真实 run 查 context receipt（path 不等于 read）及使用方法的可观察证据，检查 cross-role isolation。四等级 Bound、Delivered、Applied、Effective；后者以真实结果为准。每次版本变更需受控更新，不自动 refresh upstream main。回滚只针对 pilot bindings、保留证据。详见 [11](11_Multica_Native_Deployment.md)。

[OD-04 pinned audit](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7402784073)、[Owner approval](https://github.com/Skyline-Gazer/Suntory/issues/42#issuecomment-7403187011)。
