# Round 1 Closeout Report — Shared PoC（THEB-25）

日期：2026-12-01 · 作者：Suntory Integrator（Integrator 兼 Engineering Lead，Round 1 收口）
基线：dev `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` · main `9df2a1a2ebe895c277ea267434476acff7758fd6`（冻结）
权威链：#15/7298974845（执行授权）→ #15/7302956846（执行移交）→ #15/7305086090（编排台账）→ #15/7308565810（执行状态读回）→ #15/7309543261 + #15/7310258563（OD checkpoint）

本报告为本轮（THEB-3..THEB-24）统一收口。**本报告不改写任何历史任务结论、验收状态或冻结输入；全部结论可回溯至原始评论/证据。**

## 0. 本报告的独立核验方法

- 全量读取 THEB-3..THEB-24 的 issue 描述、评论、运行历史（runs/wakeup），并对照 GitHub #15 权威评论。
- 2026-12-01 本 Integrator 以 `git ls-remote` 独立核验远端全部 54 refs（13 个实验分支、main/dev/audit-and-analysis/全部 research 分支），与任务记录逐一比对。
- 冻结 artifact 逐字节重算：C1 `poc.5` = `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2` ✓；C2 `poc.6` = `8ad22bc68619eb711fdd3243d5391d3ada1857dcf7b29423b998ba6b3470ad38` ✓；Q-FIXTURE SHA256SUMS = `cc7b6dcf…` ✓、tree = `3caa8c1e…`（642 files + 5 symlinks）✓；Q-SP `fixtures/fixture-spec.json` blob 实测 `9d8975bf…`（证实权威引用 `68eee1ec…` 为过期引用）。

## 1. 总体结论

1. **零产品 Gate PASS。** 10 个已执行 gate/实验（SP-01、02-EVID、03、04、05、06、07-BASE、08、09-EVID、10-EVID、11、12、C3）全部为 FAIL 或 NOT_VERIFIED 级结论；无任何 GATE_ACCEPTANCE 成立。负面证据全部真实、可复现、被独立复审接受。
2. **13 个任务的 EVIDENCE_ACCEPTANCE 是证据质量验收，不是产品验收**。SP-01 与 SP-12 的 Multica `done` 状态 = Agent Run Completed + EVIDENCE_ACCEPTANCE；两者复审评论均显式声明 Gate = FAIL、不构成 GATE_ACCEPTANCE。**语义核验结论：不存在把负面证据验收解释为产品 PASS 的情况**；唯一需保留的记录差异是 THEB-3 释放表最初将 SP-01 标为 GATE_ACCEPTANCE、后续以 EVIDENCE_ACCEPTANCE 收口，差异已在 01a230df/01a230d9 评论如实记录。
3. **SP-11 存在证据持久化缺陷**：其复审结论（"交付复审通过；Gate FAIL 属实"）仅存于 run `result.output`，无评论 artifact（见 Harness Retrospective §2）。
4. **去重后根因 14 项**（RC-01..RC-14，见 root-cause-register.tsv），其中 **RC-01（taxonomy 隐式回退缺失）为最大共同根因**：单点导致 SP-03/05/06/07 的 7+153+61+36 ≈ **257 行 binding NOT_VERIFIED** 及 8 个 gate 的站点构建失败，并级联饿死 SP-07-INCR、THEB-22。跨任务检查确认：taxonomy implicit fallback 是多站点构建失败的共同根因（源码级定位 `src/taxonomy.js:5` / `src/content-tree.js:162`，Owner readback #15/7308565810 确认 ICR-OD-06 已裁决、候选必须遵从）。
5. **级联 NOT_VERIFIED 未被计为独立产品缺陷**：所有 NOT_VERIFIED 保持原级，归并到 RC-01/RC-11 级联；未发现"未验证断言被计为缺陷"的情况（SP-09 A-14、SP-10 SEC-FIX-REGRESSION 等均如实 NOT_VERIFIED）。
6. **三个 Owner Decision 全部 OPEN**（ICR-OD-05/08/10，22/25 历史裁决之外）；THEB-21/23 Brief 已发布待裁决，THEB-22 因断链（SP-07-BASE→INCR）不可产出。
7. **C3 未运行四种 Router 实现**（四组候选元数据各跑一次同一 C1；绑定 NOT_DEFINED；四机制比较 NOT_VERIFIED）—— ICR-OD-10 Path B 证据不足，Path A 可裁决。

## 2. 任务状态汇总

| 状态 | 任务 |
|---|---|
| done（= Run Completed + EVIDENCE_ACCEPTANCE，Gate 均 FAIL） | SP-01, SP-02-EVID, SP-03(evid accepted→blocked 前置), SP-09-EVID, SP-10-EVID, SP-12, C3, ICR-OD-05-BRIEF(已发布), ICR-OD-10-BRIEF(已发布) |
| blocked（真实候选缺陷 + 复审独立确认） | SP-03, SP-04, SP-05, SP-06, SP-07-BASE, SP-08, SP-11 |
| NOT_RUN（0 runs / 0 comments，依赖或 OD 饿死） | SP-02-GATE, SP-07-INCR, SP-09-GATE, SP-10-GATE, ICR-OD-08-BRIEF, FINAL-CONFIRM-COMBINE |
| coordination（无产品证据，按设计） | SP-POC-COORD |

完整逐任务矩阵（含 SHA/远端回读/分类/阻塞/依赖/OD 要求）见 `task-acceptance-matrix.tsv`；全部 13 个实验分支远端 SHA 与记录一致（2026-12-01 ls-verified）。

## 3. 实际 Gate Verdict（字面记录，非升格）

- SP-01-GATE = FAIL（G-P11-40, SEC-R11-12, OUT-0398; OUT-0399 NV）
- SP-02-GATE = FAIL（证据级；最终 gate NOT_RUN @ THEB-6）
- SP-03-GATE = FAIL（3P/3F/7NV）
- SP-04-GATE = FAIL（6P/1PARTIAL/10F + 6 构建 NV）
- SP-05-GATE = FAIL（9P/5F/153NV + 1 conflict-history 保留）
- SP-06-GATE = FAIL（0P/3F/61NV + 1 conflict-history）
- SP-07-GATE = FAIL（12P/2F/36NV + 2 CANDIDATE）
- G-P11-42 = FAIL（SP-08, 3P/1F）
- SP-09-GATE = FAIL（证据级 32P/9F/1NV；最终 gate NOT_RUN @ THEB-15）
- SP-10 = 证据级 FAIL，SP-10-SECURITY NOT_CLAIMED（293P/20F/5NV；最终 gate NOT_RUN @ THEB-17）
- SP-11-GATE = FAIL（4P/2F/1NV；阈值比较 NV）
- SP-12-GATE = FAIL，含安全子门禁 FAIL（207P/3F；SEC-FIX-REGRESSION-PASSED NOT_VERIFIED）
- C3 = 无产品 gate；比较 NOT_VERIFIED、绑定 NOT_DEFINED（4 CANDIDATE_PROBE PARTIAL）

## 4. 根因与级联（摘要）

14 项去重根因、四大类：直接根因/产品缺陷（RC-01/03/04/05/08/10）、候选能力缺失（RC-02/07/09）、流程与合同（RC-06 候选过期、RC-12 harness/权威记录、RC-13 预算缺口）、结构阻塞（RC-11 可观测性、RC-14 OD 阻塞）。级联影响总量：≈257 binding NOT_VERIFIED 行 + 8 gate 站点构建失败 + 2 个任务饿死（SP-07-INCR、THEB-22）。详见 `root-cause-register.tsv`。

## 5. Owner 裁决清单

1. ICR-OD-05 —— 就绪，可直接裁决（THEB-21 Brief）。
2. ICR-OD-10 —— Path A 可裁决；Path B 需绑定冻结 + 四实现（C3 证据不足，见 §1.7）。
3. 新候选授权（poc.7/poc.8，自 dev 重建，含 AUTH-08 修复面）。
4. G-P11-42 路径确认（修复 OUT-0488 或重释要求）。
5. 性能预算冻结或"记录不判定"声明。
6. ICR-OD-08 —— **不就绪**，明确不要求 Owner 在现有证据下裁决；补充路径见 `owner-decision-readiness.md`。

## 6. 建议修复工作包与并行关系

13 个工作包（WP-01..WP-13，WP-03 并入 WP-01），1 个串行点（content-tree.js：WP-01→WP-02）+ 1 个汇聚点（WP-10 重建/再冻结）；四波并行结构、Finding→Remediation→Regression 映射与证据复用依据见 `candidate-remediation-plan.md`、`remediation-dependency-graph.md`、`regression-coverage-matrix.tsv`。原则：C1/C2 不变；binding 行全量重执行；冻结 fixture/scanner/harness 与冻结 OD 裁决可复用。

## 7. Harness 改进要求

见 `harness-retrospective.md`：6 项 VERIFIED 集群 + 5 项 PARTIAL 缺陷（派发延迟 33–104 min、成本未计价、delivered_comment_ids 失联、THEB-18 评论缺失、wakeup 未端到端）+ 6 项 NOT_VERIFIED（额度交接、checkpoint、跨模型 handoff、wakeup 重注册、全局编排演练、权威文档自动校验）。6 项改进建议，本轮不修改任何配置。

## 8. 交付物索引（本目录）

| # | 交付物 | 文件 |
|---|---|---|
| 1 | Round 1 Closeout Report | `README.md`（本文件） |
| 2 | Task Acceptance Matrix | `task-acceptance-matrix.tsv` |
| 3 | Cross-Gate Root Cause Register | `root-cause-register.tsv` |
| 4 | Candidate Remediation Plan | `candidate-remediation-plan.md` |
| 5 | Remediation Dependency Graph | `remediation-dependency-graph.md` |
| 6 | Regression Coverage Matrix | `regression-coverage-matrix.tsv` |
| 7 | Owner Decision Readiness Report | `owner-decision-readiness.md` |
| 8 | Harness Retrospective | `harness-retrospective.md` |
| 9 | Next Bootstrap Requirements | `next-bootstrap-requirements.md` |

## 9. 剩余阻塞与下一阶段启动条件

- 阻塞：ICR-OD-05/08/10 未裁决；新候选未授权；WP 修复未执行（本轮按范围不执行）；THEB-24 的 13 项前置均未满足。
- 启动条件：O-1/O-2/O-3（§5.1–5.3）裁决 + 授权后，按 `remediation-dependency-graph.md` 波次 W0–W6 推进。
- 最终状态：**ROUND_1_CLOSEOUT_REVIEW_READY** —— 交付就绪，等待 Owner Review。SPEC/Gate B/Release 仍未授权，本报告不释放任何后续工程任务。
