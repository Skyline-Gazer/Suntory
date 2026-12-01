# P4-E — Final Confirm & Combine（2026-11-30）

- **Status: P4_E_REVIEW_READY**
- 分支：`research/scope-closeout-p4-e`
- Base：`422cf31e7aa0b4d5dda851062f13c31a34928b59`（Product Trim Proposal，docs-only）
- 独立 worktree：`/home/ian/workspace/Suntory-p4-e`
- 独占报告：`docs/analysis/2026-11-30-scope-closeout-p4-e.md`
- 独占证据：`docs/evidence/2026-11-30-scope-closeout-p4-e/`
- 任务性质：七份冻结交付的只读合并、派生对账与交接索引；**未**修改产品代码、冻结输入、Issue 状态、Project 字段或 Firefly-Docs；**未**执行 TODO/PoC/SPEC/Gate B/implementation；**未**合并、发布、部署。
- 最终分支 SHA 与 GitHub 同步回读见 `github-sync.tsv`、`project19-live-readback.tsv` 及交付回复。
- 复审后微修正：**E-F1** residual 状态逐 ID 保留（98/8/6）；**E-F2** 有效依赖模型排除历史非阻断边 E231（232→231），冻结 B 图不变。

> 研究整合通过 **不等于** SEC 修复/关闭、PoC 通过、SPEC 批准、Gate B 通过或实施授权。所有 35 个 SEC、25 个产品 OD、8 条派生记录、112 条 residual、7 个 TODO 与 12 个上游定向目标保持原状态。

---

## 1. 冻结输入与边界

| 输入 | SHA | 角色 |
|---|---|---|
| Base | `422cf31e7aa0b4d5dda851062f13c31a34928b59` | Product Trim Proposal |
| P1 | `a4d32fbb38ef3912e0ba699d801bb1c8aa32f225` | Feature Scope / 20 Delta 权威 |
| P2 | `b9f1d003f7cb9b44c2b26bace13abcc5592f423a` | 安全/架构/PoC 台账与 112 residual |
| P3 | `6185a544d21481a48a83f7d33ac9fec4012d0236` | 184 Issue / 557 PR 上游映射 |
| P4-A | `07c263a98ae946a362e4173b0d7c3517c4811f41` | 最终产品范围与 OPTIONAL/REMOVE 统一 |
| P4-B | `d95bd0704225ad8d0d31b692d5af6e2b0a0b4aff` | 依赖图、决策/门禁/授权整合 |
| P4-C | `d9bb681d2eed125996055dd0db5d056a397333c5` | 上游重映射与安全证据精度 |
| P4-D | `18bd94cc23f01e2025222b5317090c4f465dd92c` | 残余移交索引与 GitHub 对账 |

冻结复审评论（完整读取）：

- #3 `7281888748`（P4-A FREEZE WITH MINOR ERRATA）
- #15 `7281840741`（P4-B PASS/FREEZE）
- #4 `7282289780`（P4-C PASS/FREEZE）
- #15 `7282945414`（P4-D FREEZE WITH INTEGRATION ERRATA）

全部 frozen 文件以 `git show <sha>:<path>` 回读；P4-E 只新增派生索引，不复制第二份事实台账。

---

## 2. Combine — 七份冻结交付合并

七个分支的分析报告与证据目录已逐字节进入本分支：

| 任务 | 文件数（报告+证据） | 合并方式 |
|---|---:|---|
| P1 | 10 | `git checkout <sha> -- docs/...` |
| P2 | 22 | 同上 |
| P3 | 33 | 同上 |
| P4-A | 10 | 同上 |
| P4-B | 15 | 同上 |
| P4-C | 27 | 同上 |
| P4-D | 40 | 同上 |
| **合计** | **157** | 全部与冻结 blob 字节一致 |

`frozen-input-integrity.tsv` 记录 157 个文件的 frozen SHA、git blob、SHA256、worktree SHA256 与 `match=YES`。P4-E 未改写任何冻结文件。

---

## 3. 最终权威数据索引

`final-authoritative-index.tsv` 共 34 个族；每行绑定权威任务、路径、冻结 SHA、期望/实际计数与验证检查。验收不变量：

| 族 | 计数 | 状态 |
|---|---:|---|
| Feature Scope | 82（58 KEEP / 15 OPTIONAL / 8 REMOVE / 1 DOC_ONLY） | 完整 |
| Owner Delta | 20 | 完整 |
| Upstream Issues / PRs | 184 / 557 | 完整 |
| 原始 Gate IDs / dispositions | 39 / 40 | 完整，0 PASS |
| 产品 OD / 派生记录 | 25 / 8 | 全部未批准 |
| Residuals | 112（98 开 + 8 scope-removed + 6 历史文本关闭） | 完整 |
| ICR E1/E2 | 16 | 完整 |
| SEC | 35（33 开 + 2 scope-removed） | 0 PASS |
| Research TODO | 7 | 未执行 |
| Upstream targeted verification | 12 | 未核验 |
| Adoption candidates | 38（34 GAP + 4 PARTIAL） | provisional，非采纳 |
| Security direct-defect edges / records / retained | 107 / 70 / 1 | 1 条 PR#86→SEC-R11-08e |
| Decision/Gate pairs | 46（44 直接 + 2 谓词） | 图结构，非已执行验收 |
| Authorization / Shared PoC | 8 / 16 | 7 NOT_AUTHORIZED + AUTH-07 DEFERRED |
| Dependency nodes | 107 | 冻结图节点保留 |
| Frozen dependency edges | 232 | 冻结证据，不删除 |
| Dependency override | 1（E231，`effective_edge=NO`） | 历史非阻断边 |
| Effective dependency edges | 231 | 冻结 232 − E231；无环 |
| Effective dependency nodes | 107 | 全部冻结节点保留；E231 源节点孤立而非删除 |
| Authority precedence | 3 rules | frozen → override → effective |
| Errata | 43 行 / 40 canonical | 全部 dispositioned |
| Unified residual index | 192 行 / 189 canonical | 3 个显式 alias |
| Issue handoff / stages | 17 / 11 | 状态未变 |
| Firefly-Docs scope | 8 | 未修改文档仓库 |

`source-manifest.tsv` 绑定全部七个冻结 SHA、base、四个最终复审评论、P1/P2/P3 freeze 评论、Owner Decision、ICR、产品基线、GitHub Issues 与 Project #19 只读来源。

---

## 4. Reconcile — 整合勘误（43 行 / 40 canonical）

`integration-errata-register.tsv` 复用 P4-D 的 39 行（36 canonical）并新增 D Freeze 的 D-F1–D-F4；三条 A→C alias 保留且不重复计数。

| 组 | 行数 | canonical | 处置 |
|---|---:|---:|---|
| P3_FREEZE | 3 | 3 | CLOSED_ACCEPTED |
| P4A | 10 | 7 | 7 canonical + 3 alias |
| P4B | 18 | 18 | CLOSED_ACCEPTED |
| P4C | 1 | 1 | CLOSED_ACCEPTED |
| P4E_INTEGRATION | 7 | 7 | CLOSED_ACCEPTED |
| P4D_FREEZE | 4 | 4 | CLOSED_ACCEPTED |
| **合计** | **43** | **40** | — |

关键关闭证据：

- **P4-E-P3-01**：C frozen 输入逐字节一致；398 cell 差异登记；双跑 SHA 一致；C validator 37/37。
- **P4-E-P3-02**：重新计算 38 = 36 ordinary + 2 retained subset；34 GAP + 4 PARTIAL；候选 ≠ 采纳。
- **P4-E-P3-03 / C-F1**：107 条冻结节 / 70 记录；严格机制重审后仅 1 条保留（PR #86 → SEC-R11-08e），106 条降级；35 条 SEC 原始字段保持不变。
- **P4B-MC-01**：实际 46 对 = 44 直接边 + 2 谓词（ICR-OD-08/SP-07-INCR；P2-NEW-OD-06/Q-PKG），不是 29/27。
- **D-F1**：112 条 residual 重新绑定原决策：45 条 `AS_REGISTERED_UNRESOLVED`、29 条 `NONE_IDENTIFIED`、38 条显式 canonical ID；RH-13/14/27、SEC-R11-02/16 逐项核对。
- **D-F2 / E-F2**：Stage 表改为「SPEC frozen；Gate B follows SPEC」（P4-B E144）。P2-NEW-OD-07 `blocks_gate_b=NO`；冻结 B 图 232 边完整保留，`dependency-override.tsv` 将 E231 标记为 `HISTORICAL_NON_BLOCKING` / `effective_edge=NO`，`effective-dependency-model.tsv` 为 231 边有效强制模型，未移除其他依赖；TRIM-TODO-01 仍为 OPEN，不新增阻断。基础 fail-closed policy 的 P2-NEW-OD-01/02 仍是迁移侧的 Gate B 前置。
- **D-F3**：TODO-04..07 的 `P3 UI/visual` 历史引用改为下游 UI/行为研究；#20 的 quarantine/explicit/decrypt 仅为选项，decrypt 未批准；SEC-R11-11 历史 OPTIONAL 措辞与 Owner KEEP 分离。
- **D-F4**：SEC-R11-07 移交路由接受为 #7（实现/运行时 SRI、pin、回归）、#22（包分发边界）、#8（发布核验）；原始 #22 保留，风险未关闭。
- **E-INT-06**：P4-E 使用 `(record_type, number, sec_id)` 类型化复合键、长度唯一性与精确三元组相等；实际数据无 Issue/PR 编号重叠。
- **E-INT-07**：P2 `b9f1d003` 为当前权威；7 条 `p2_reason` legacy fixture 追加、旧 source 引用、SEC-R11-11 措辞与 F-55 OPEN 均登记在 `authority-corrections.tsv`。

`authority-corrections.tsv` 共 12 条，区分历史字段与当前权威，覆盖 F-37 激活登记、shared_cost 归一、OD-07 Gate B 边、ERRATA/OD alias。

---

## 5. 最终残余移交

`final-residual-handoff.tsv` 是索引，不复制 P4-D 的 112 行事实台账；完整字段仍以 P4-D `residual-handoff.tsv` 为准。

| 集合 | 状态 |
|---|---|
| 112 residuals | 98 `OPEN_NOT_VERIFIED` + 8 `OPEN_SCOPE_REMOVED_NOT_VERIFIED` + 6 历史 `CLOSED_TEXT_HISTORICAL`（Matrix v2 E1–E6） |
| 35 SEC | 33 `OPEN_NOT_VERIFIED` + 2 `OPEN_SCOPE_REMOVED_NOT_VERIFIED`；0 PASS |
| 25 产品 OD | 全部未批准（22 UNAPPROVED + 2 SCOPE_REMOVED_NOT_APPROVED + 1 DEFERRED_NOT_APPROVED） |
| 8 派生记录 | 全部 `UNAPPROVED_NOT_A_PRODUCT_DECISION` |
| 16 E1/E2 | 全部 OPEN |
| 7 TODO | 全部 `OPEN_NOT_EXECUTED` |
| 12 上游目标 | 全部 `NOT_VERIFIED` |

`final-residual-owner-linkage.tsv` 逐条给出原始决策字段、最终 canonical ID、解析类型与状态。**E-F1**：`p4e_status` 不统一硬编码，逐 ID 保留 P4-D 状态（98 `OPEN_NOT_VERIFIED` / 8 `OPEN_SCOPE_REMOVED_NOT_VERIFIED` / 6 `CLOSED_TEXT_HISTORICAL`）；38 显式关联、45 未解析关联、29 无已识别决策关联保持不变。`issue-responsibility-map.tsv` 重算多归属计数：

- #7 = 50 residuals / 20 SEC；#22 = 9 / 6；#8 = 11 / 2。
- 全体 Issue 的 residual 并集 = 112，无重复计数；G3-U10 为全局约束（`ALL`）。
- #6、#20、#21、#23 无直接 residual；由派生 OD/阶段门间接承接。

---

## 6. 阶段依赖与授权

`stage-dependency-authorization.tsv` 共 11 行。P4-E 仅完成 reconciliation；其余阶段保持阻断：

| 阶段 | 状态 |
|---|---|
| P4-E reconciliation | **P4_E_REVIEW_READY** |
| Integrated Content Contract SPEC | BLOCKED（25 OD 未批准） |
| Minimum Shared PoC | NOT_AUTHORIZED（AUTH-01） |
| SP-07-INCR | NOT_AUTHORIZED（AUTH-05） |
| C3 router comparison | NOT_AUTHORIZED（AUTH-06） |
| Legacy migration tooling | DEFERRED（AUTH-07）；decrypt 未批准 |
| Security remediation | NOT_AUTHORIZED（AUTH-08） |
| Trim implementation | BLOCKED（SPEC/Gate B/PLAN） |
| Upstream adoption | BLOCKED（12 定向核验 + 38 candidates） |
| Packaging / #5 | BLOCKED（契约/SPEC/Gate B） |
| Release / #8 | BLOCKED（独立 Owner 批准） |

---

## 7. GitHub 同步

通过全部验证后，向既有 Issue #3、#4、#5、#7、#8、#9、#15 发布 P4-E 最终状态、SHA、残余移交与下一步阻断说明。实际 comment ID、URL、时间与内容范围见 `github-sync.tsv`。

Project #19 只读回读见 `project19-live-readback.tsv` 与 `github/project19-live.json`：

- 既有 11 个 item 的状态不改变。
- #16–#24 加入 Project（Status=Todo）仍为 **待 Owner 批准的 Proposal**；P4-E 未执行 item-add/edit。
- 2026-11-29 草稿 item 不删除、不改名、不归档。
- 未关闭任何 Issue，未创建新 Issue，未修改 Firefly-Docs。

---

## 8. 验证

| 验证 | 结果 |
|---|---|
| P4-A `verify.py` | 44/44 PASS，`P4_A_REVIEW_READY` |
| P4-B `validate.py` | 62 PASS / 0 FAIL / 0 SKIPPED |
| P4-C `validate-p4c.py` | 37/37 PASS，`P4_C_REVIEW_READY` |
| P4-D `verify.py` | 73/73 PASS，`P4_D_REVIEW_READY` |
| P4-E `verify_p4e.py` | 52/52 PASS，`P4_E_REVIEW_READY` |
| Effective dependency model | 232→231，E231 excluded；无环；SPEC→Gate B / 46 pairs / SEC regression 保持 |
| Builder 双跑 | `reproducibility.log`：MATCH YES |
| 冻结文件完整性 | 157/157 byte-identical |
| 范围隔离 | 仅七份冻结 docs + P4-E docs；无产品代码变更 |
| 校验和 | `SHA256SUMS` 全部匹配 |

验证脚本与日志：`build_p4e.py`、`verify_p4e.py`、`run_validators.sh`、`reproduce_p4e.sh`、`frozen-validators.log`、`reproducibility.log`、`validation.json`、`validation.log`。

---

## 9. 未解决与未验证

- 35 SEC 全部未关闭、0 PASS；无修复或 removal 负向回归执行证据。
- 25 产品 OD 与 8 条派生记录未批准；16 E1/E2 无一致契约证据。
- 7 个 Research TODO 未执行；12 个上游定向目标未核验；263 个 merged ancestry 未验证；557 PR 运行时等价未验证。
- 38 个 adoption candidates 仍为 provisional；无采纳。
- 无 PoC、C0/C1/C2/C3、SP-07-INCR、真实打包消费者、浏览器/CWV/发布验证。
- #16–#24 的 Project 归属待 Owner 批准；2026-11-29 草稿 item 待 Owner 决定。

---

## 10. STOP

**STOP at P4_E_REVIEW_READY。** 不 merge、不实施、不执行 TODO/PoC/SPEC、不裁决 OD、不关闭 SEC、不改产品代码、不改 Firefly-Docs、不改变 Issue/Project 状态。等待独立最终复审及合并批准。
