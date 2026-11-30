# Scope Closeout P4-B — 架构与安全勘误整合（Architecture & Security Reconciliation）

日期：2026-11-30 · 分支：`research/scope-closeout-p4-b` · 基线：`422cf31e7aa0b4d5dda851062f13c31a34928b59`
状态：**P4_B_REVIEW_READY**（研究交付；未获任何产品/PoC/SPEC/Gate B/发布授权）

## 1. 任务与权威来源

关闭 P2 Freeze（`b9f1d003f7cb9b44c2b26bace13abcc5592f423a`）遗留的全部架构与安全依赖勘误，并落实对 `ebd55f952e2f0b11c44e2fb4bb3a2bd6ce242799` 复审提出的最终微修正（B-F1–B-F3）。冻结输入（只读，本交付零改动）：

| 输入 | SHA | 角色 |
|---|---|---|
| Base | `422cf31e7aa0b4d5dda851062f13c31a34928b59` | Trim 决策建议基线 |
| P1 | `a4d32fbb38ef3912e0ba699d801bb1c8aa32f225` | 特征决策矩阵 / Owner delta（F-55 参考表述） |
| P2 | `b9f1d003f7cb9b44c2b26bace13abcc5592f423a` | P2 Freeze：dependency-model / authorization-ledger / security-gate / decision / shared-PoC 寄存器 |
| P3 | `6185a544d21481a48a83f7d33ac9fec4012d0236` | shared-security-dependency-register（SEC-R11-06/07/11 修正依据） |
| ICR | `40b52ec33e75250cd5418921227ac16cc5849ec1` | 25 决策 / 39 门禁映射 / Shared PoC 协议 |

治理评论（完整读取）：#15 `7272847730`（ICR PASS/FREEZE）、`7273858313`（Owner scope delta：F-34/F-50 REMOVE）、`7279588657`（P2 复审 5/7 + P2-D1/D3 PARTIAL 勘误清单）、`7279776008`（P2 PASS/FREEZE + 4 条 binding errata）；#3 `7273847004`（Owner 82 ID 决策 + 7 TRIM-TODO）。

## 2. 勘误处置（15 项，全部闭环）

详见 `docs/evidence/2026-11-30-scope-closeout-p4-b/errata-disposition.tsv`。

| ID | 要求 | 处置 |
|---|---|---|
| P4B-T01 | Q-PKG 通用 readiness 仅依赖 C1；C2/AUTH-04 仅阻断 SP-08 | shared-poc-register Q-PKG 行重写；图中 `C2-AVAIL -> SP-08-START` 是唯一 C2 边 |
| P4B-T02 | 分离 authorization / artifact availability / experiment start / candidate evidence / Owner decision / gate acceptance / overall PoC / SPEC / Gate B / Release | `dependency-nodes.tsv` 11 个节点类；AUTH-01 纯授权（入度 0）；执行/取证节点与验收节点彻底分离 |
| P4B-T03 | AUTH-05/06/07/08 前置完整入模 | AUTH-05←AUTH-01+AUTH-03+SP-07-BASE-ACCEPTED；AUTH-06←AUTH-01+AUTH-03+C1-AVAIL；AUTH-07←AUTH-01+基本 fail-closed 政策；AUTH-08←AUTH-01+OD-01+ICR-OD-11 |
| P4B-T04 | SP-02/SP-10 candidate attachment probes 先于 ICR-OD-05，最终 acceptance 后于裁决，无循环 | probe → ICR-OD-05-EVIDENCE → ICR-OD-05-DECIDED → SP-02/SP-10-ACCEPTED、SPEC、GATE-B；校验器证明不存在从任何 acceptance/overall/SPEC/Gate B/Release 节点回到 decision/candidate 节点的路径 |
| P4B-T05 | BASE/INCR 分离保留；INCR 取证先于 ICR-OD-08；C3 独立授权；Swup 候选基线；OD-10 OPEN | SP-07-BASE→SP-07-INCR 无反向边；INCR 取证链独立；AUTH-06→C3-START→C3-EXECUTED→ICR-OD-10 链；SP-09 用 Swup 候选基线，C3 永不是执行前置；ICR-OD-10 状态 UNAPPROVED/OPEN |
| P4B-T06 | Q-SP 离线资格认证不依赖 Q-PKG；OD-01/ICR-OD-11/Q-SP 只阻断安全验收 | Q-SP-QUALIFIED 祖先仅 ICR-OD-11-DECIDED（无 C0/C1/C2/C3 血统）；不阻断独立非安全候选实验 |
| P4B-T07 | 安全子门禁未通过不得通过 SP-10/SP-12 或整体 PoC | 子门禁→门禁验收→OVERALL；OVERALL 必须包含全部 12 个门禁验收（含安全子门禁化的 SP-10/SP-12） |
| P4B-T08 | G-P11-44 保持发布后 smoke | `RELEASE -> G-P11-44-POST-RELEASE` 是唯一接触边，汇点出度 0 |
| P4B-T09 | 跨 authorization/decision/gate/register 组合验证，不得靠删依赖消环 | `validate.py` 联合校验（见 §6）；84 条 P2 冻结边全部以整合路径保留（`C-NO-DROPPED-DEP`） |
| P4B-T10 | G-P11-21/66b 强制 legacy fail-closed；66a 与完整迁移工具可延期；不批准 legacy decrypt | 门禁寄存器状态保持：21/66b REQUIRED_SECURITY、66a DEFERRED、60–65 NOT_APPLICABLE_WITH_REASON；AUTH-07 DEFERRED；全模型无任何 decrypt 授权 |
| P4B-T11 | 保留合成 legacy fixtures、全部公开出口/资产/tarball/日志/cache/stale cleanup/状态转换负向验证 | Q-FIXTURE-AVAIL（含强制 legacy 合成负向 fixtures）喂给全部 13 个实验起点 + 两个安全子门禁 + 基本政策裁决；G-P11-12/16/20/22/23/32/33/40/45/50/53 负向断言保留 |
| P4B-T12 | 修正 SEC-R11-06/07/11 派生表述；保留 SEC-R11-16 scanner qualification | 仅派生整合措辞（冻结记录不动）：06 = F-48/F-70 Memos/动态 HTML 移除缺陷，绝非 F-44 评论系统缺陷；07 供应链/SRI 义务对保留第三方面（F-71 启用）保持 OPEN，F-63 移除不关闭它；11 重述为 F-44/F-57 KEEP（provider 默认无）+ F-71 OPTIONAL，保留零额外负担规则；16 经 ICR-OD-11/Q-SP 保留 OPEN |
| P4B-T13 | F-55：默认关、启用/禁用两态验收、SEC-R11-02 启用前门禁保留；激活/配置形态（site-config vs content-driven）保持 OPEN，均为未批准候选，关联 P2-NEW-OD-04 | B-F2 改写后见 P4B-MC-02 |
| P4B-T14 | 钉住冻结 SHA 与不变量 | source-manifest 钉全部输入；校验器断言 §5 全部不变量 |
| P4B-T15 | 阻断清单原样前推 | AUTH-01..06/08 NOT_AUTHORIZED、AUTH-07 DEFERRED；Gate B / 整合 SPEC / 实施 / 发布仍阻断；P4-B 未授权任何实验 |

## 3. Final micro-correction（B-F1–B-F3，复审 `ebd55f952e2f`）

| ID | 要求 | 处置 |
|---|---|---|
| P4B-MC-01 | blocked_gates / blocks_individual_poc_acceptance 全部成为可执行依赖边或验收谓词；OD-03 约束 SP-05/SP-06、ICR-OD-10 约束 SP-09；聚合满足全部成员条件；SEC-FIX 回归证据门；负向 mutation tests | 新增 28 个决策节点；29 条 blocked_gates 关系中 27 条映射为 `决策 -> 最终门禁验收` 可执行边（`C-DEC-GATE-COMPLETE`）；SP-07-INCR 用 evidence→decision→SPEC/Gate B 谓词、Q-PKG 用授权台账谓词表达；OD-03→SP-05/06（`C-DEC-OD03-SP0506`）、ICR-OD-10→SP-09（`C-DEC-OD10-SP09`）；成员→聚合边 + 成员条件断言（`C-AGG-EDGES` / `C-AGG-CONDITIONS`）；P2-NEW-OD-07 移出 SPEC 侧聚合、只连 GATE-B（`C-OD07-GATEB-ONLY`）；`SEC-FIX-EXECUTED -> SEC-FIX-REGRESSION-PASSED -> 安全子门禁` 三段链（B-F1.5，`C-SEC-FIX-REGRESSION`）；16 项负向 mutation tests（`C-MUT-01..16`）证明任一关键依赖被删除时对应谓词 fail-closed。候选实验/工件可用性/取证/Owner 裁决/最终验收的分离保持不变：无决策指向 EXPERIMENT_START 或 CANDIDATE_EVIDENCE（`C-DEC-NO-EXEC-BLOCK`）；无新循环（C-ACYCLIC / C-NO-BACK-PATH 仍 PASS）；无新 Owner Decision |
| P4B-MC-02 | F-55 配置形态 OPEN | site-config 与 content-driven 均为未批准候选（P2-NEW-OD-04 项下 OPEN）；默认关、启用/禁用两态验收、SEC-R11-02 启用前门禁不变 |
| P4B-MC-03 | 精确计数 24 REQUIRED_SECURITY / 7 REQUIRED_ARCH / 2 DEFERRED / 1 REMOVAL_VERIFICATION / 6 NOT_APPLICABLE_WITH_REASON | 全枚举计数断言 `C-INV-GATE-APPLICABILITY`（此前 "25 REQUIRED_SECURITY" 为报告口径错误）；未改动任何 gate disposition 值 |

## 4. 整合依赖模型

107 节点 / 232 边（`dependency-nodes.tsv` + `dependency-model.tsv`）。节点类：AUTHORIZATION、ARTIFACT_AVAILABILITY、EXPERIMENT_START、CANDIDATE_EVIDENCE、OWNER_DECISION、GATE_ACCEPTANCE、OVERALL_POC_ACCEPTANCE、SPEC、GATE_B、RELEASE、POST_RELEASE_SMOKE。B-F1 后新增：29 条 blocked_gates 关系全部可执行（OD-03→SP-05/06、ICR-OD-10→SP-09 等 27 条决策→最终验收边 + 2 条谓词）；成员→聚合边使聚合条件可执行；`SEC-FIX-EXECUTED -> SEC-FIX-REGRESSION-PASSED -> 安全子门禁` 三段链。

关键链：

```mermaid
graph LR
  A1[AUTH-01 授权<br/>入度 0] --> FS[Q-FIXTURE-AVAIL<br/>含强制 legacy 负向 fixtures]
  A1 --> S[SP-xx-START ×12]
  FS --> S
  C1[C1-AVAIL<br/>通用 readiness] --> S
  C2[C2-AVAIL] --> S8[SP-08-START]
  S --> EX[SP-xx-EXECUTED<br/>candidate evidence] --> ACC[SP-xx-ACCEPTED]
  EX2[SP-02/SP-10-EXECUTED] --> PR[attachment probes<br/>candidate] --> EV[ICR-OD-05-EVIDENCE] --> D5[ICR-OD-05-DECIDED] --> ACC
  D5 --> SPEC
  INC[SP-07-INCR 取证] --> D8[ICR-OD-08-DECIDED] --> SPEC
  C3E[C3 取证] --> D10[ICR-OD-10-DECIDED<br/>OPEN] --> SPEC
  D10 --> S9[SP-09-ACCEPTED]
  D3[OD-03-DECIDED] --> S5[SP-05/SP-06-ACCEPTED]
  DOD[27 条 blocked_gates 决策边] --> ACC
  MEM[成员→聚合边] --> AGG[DECISION-* 聚合] --> SPEC
  D1[OD-01 + ICR-OD-11] --> SUB[SP-10/12-SECURITY-ACCEPTED] --> ACC
  QSP[Q-SP-QUALIFIED<br/>无 Q-PKG 血统] --> SUB
  FXE[AUTH-08 修复执行] --> FXP[SEC-FIX-REGRESSION-PASSED<br/>实际回归证据] --> SUB
  ACC --> OV[OVERALL-POC-ACCEPTANCE] --> GB[GATE-B]
  SPEC --> GB
  GB --> PREREL[PRE-RELEASE] --> REL[RELEASE] --> P44[G-P11-44<br/>发布后 smoke，汇点]
```

要点：
- 授权与就绪分离：AUTH-01 不再出现在其自身 start 条件里（P2 冻结台账的循环已在整合合同消除）；fixture 冻结由 AUTH-01 授权，但 readiness 是每个实验起点的独立前置。
- 决策只依赖 candidate 取证，永不依赖任何最终验收（`C-NO-BACK-PATH`）；反之，最终验收依赖其 blocked_gates 决策（B-F1 可执行边）。
- DECISION-MIGRATION-BASIC（P2-NEW-OD-01/02 基本政策）→ SPEC/Gate B，并保留冻结 E50 的 fixtures→基本政策依赖；完整迁移工具走 AUTH-07（DEFERRED）。
- 聚合决策节点的成员集与成员条件由 `decision-aggregate-membership.tsv` + `C-AGG-EDGES`/`C-AGG-CONDITIONS` 共同约束；AUTHORIZATION_ONLY 记录（P2-NEW-OD-06）走授权台账而非聚合。

## 5. 不变量（全部通过）

| 不变量 | 值 | 校验 |
|---|---|---|
| 原始 Security Gate IDs / dispositions | 39 / 40 | C-INV-01 |
| 实际 Security PASS | 0 | C-INV-02 |
| 原始 OD / 派生记录 | 25 / 8（19 PRE_SPEC / 3 POC_DEPENDENT / 2 SCOPE_REMOVED / 1 DEFERRED） | C-INV-03/04 |
| Authorization records | 8（7 NOT_AUTHORIZED + AUTH-07 DEFERRED） | C-INV-05 |
| Shared PoC records | 16 | C-INV-06 |
| 原始 residuals | 112（34 RH / 35 SEC / 8 C / 8 OD / 9 E / 8 B / 10 G3-U） | C-INV-07 |
| ICR E1/E2 | 16 | C-INV-08 |
| Native Capabilities | 50 | C-INV-09 |
| P2 冻结门禁处置漂移 | 0 行（仅新增派生列） | C-INV-10 |
| 门禁适用性精确计数 | 24 REQUIRED_SECURITY / 7 REQUIRED_ARCH / 2 DEFERRED / 1 REMOVAL_VERIFICATION / 6 NOT_APPLICABLE_WITH_REASON | C-INV-GATE-APPLICABILITY |

## 6. 验证证据

`validate.py`：62 项检查全部 PASS（`validation.json` / `validation.log`）。分组：

- 结构：节点类约束、端点完整性、全图拓扑排序无环（C-ACYCLIC）。
- 组合跨台账：授权台账每条前置/启动边都在图中（C-XREG-AUTH）；决策 SPEC/Gate B 阻断经聚合可达（C-XREG-DECISION）；每个 REQUIRED_SECURITY 门禁绑定安全子门禁（C-XREG-GATE）。
- B-F1 决策/门禁一致性：C-DEC-GATE-COMPLETE、C-DEC-OD03-SP0506、C-DEC-OD10-SP09、C-DEC-NO-EXEC-BLOCK、C-AGG-EDGES、C-AGG-CONDITIONS、C-SEC-FIX-REGRESSION、C-OD07-GATEB-ONLY。
- 勘误专项：C2 仅 SP-08（C-C2-SCOPE）、AUTH-01 入度 0（C-AUTH01-PERM）、AUTH-05/06/07/08 前置完整（C-AUTH-COMPLETE[-2]）、OD-05 取证/验收顺序（C-OD05-ORDER）、无回边（C-NO-BACK-PATH）、INCR 顺序（C-INCR-ORDER）、OD-10 OPEN（C-OD10-OPEN）、Q-SP 独立（C-QSP-INDEP）、安全绑定（C-SEC-BINDING）、安全阻断（C-SEC-GATE-BLOCK + C-OVERALL-COMPLETE）、发布后 smoke（C-POSTRELEASE）、legacy 政策（C-LEGACY-POLICY）、负向测试（C-NEGATIVE-TESTS）、SEC 措辞（C-SEC-WORDING + C-SCANNER-QUAL）、F-55 OPEN（C-F55-RECONCILED）、阻断清单（C-BLOCKERS）。
- 消环合规：84 条 P2 冻结边在整合图中逐条保持为路径，无一条被删除（C-NO-DROPPED-DEP）——没有通过遗漏依赖消除循环。
- 负向 mutation tests（B-F1.6）：C-MUT-01..16，逐条删除关键依赖（C2→SP-08、Q-SP/OD-01→安全子门禁、子门禁→验收、BASE→INCR、probe 链、evidence→decision、决策→最终验收、发布后 smoke、overall 完整性、legacy fixtures、OD-03 决策边、聚合成员边、回归证据门、ICR-OD-10→SP-09、AUTH 前置），被绑定谓词全部 fail-closed。

## 7. 剩余阻断（P4-B 关闭后仍未解除）

- AUTH-01..06/08 NOT_AUTHORIZED；AUTH-07 DEFERRED。无 PoC、C0/C1/C2/C3、SP-07-INCR 或真实打包消费者验证；release/crawler/browser/CWV 未验证。
- 全部 25 个原始 OD 与 8 条派生记录 UNAPPROVED；ICR-OD-05/08/10 为 POC_DEPENDENT（取证在前）；ICR-OD-10 OPEN。
- OD-01 / ICR-OD-11 / Q-SP 仍是安全验收阻断（SP-10/SP-12 安全子门禁）；OD-01/ICR-OD-11/Q-SP 不阻断独立非安全候选实验（SP-01..SP-09 启动、SP-02/SP-10 探针、SP-07-INCR、C3）。
- 全部 112 原始 residuals 与 16 E1/E2 保持 OPEN：处置 ≠ 关闭；SEC 无一关闭；legacy 基本政策未批准；AUTH-07 完整迁移延期；7 个 TRIM-TODO 仍 OPEN。
- F-55 激活/配置形态 OPEN（P2-NEW-OD-04 项下，两个候选均未批准）。
- Gate B、整合 SPEC、实施与发布继续阻断，等待相应 decision/evidence/gate。#15 保持 OPEN。

## 8. 交付物与停止状态

`docs/evidence/2026-11-30-scope-closeout-p4-b/`：integrated-security-gate.tsv、integrated-decision-register.tsv、decision-aggregate-membership.tsv、integrated-authorization-ledger.tsv、dependency-nodes.tsv、dependency-model.tsv、shared-poc-register.tsv、errata-disposition.tsv、source-manifest.tsv、build_deliverables.py、validate.py、validation.json、validation.log、SHA256SUMS。

仅修改 P4-B 独占路径；冻结输入、其他 worktree、产品代码、Issue/Project 均未触碰；未执行任何 TODO/PoC/SPEC/implementation；未批准任何 OD。

**STOP at P4_B_REVIEW_READY.**
