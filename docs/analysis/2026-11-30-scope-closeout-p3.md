# P3 — Upstream Issue / PR Scope Remapping（D1–D7 Closeout Correction）

- **Status: P3_REVIEW_READY。** 仅交付范围筛选输入；不执行上游 PR adoption、不关闭 Issue/SEC、不提交上游 PR、不更新 GitHub Issue/Project、不修改产品代码、不 merge、不执行 P4。
- **Branch:** `research/scope-closeout-p3`
- **Base:** `422cf31e7aa0b4d5dda851062f13c31a34928b59`（固定 Product Trim Proposal，docs-only）
- **Reviewed previous HEAD:** `c593f026114c90bd8bf24f00f1fc166927500f05`
- **Correction inputs:** P1 reviewed delta `eb56a2b12a647d260bcd82f5ede553b93dc89da9`；P2 security ledger `5876ccad8df30a87a7cd206d1492d545ffc3a7cd`
- **Exclusive paths:** `docs/analysis/2026-11-30-scope-closeout-p3.md`；`docs/evidence/2026-11-30-scope-closeout-p3/`
- **Remote readback:** 推送后记录于 `docs/evidence/2026-11-30-scope-closeout-p3/verification/remote-readback.txt`；最终 HEAD/远端 SHA 在交付回复中报告。

---

## 1. 本轮修正范围（D1–D7）

本轮只做 docs-only 修正，不重新抓取上游、不重跑全量审计：

| ID | 修正 |
|---|---|
| D1 | 删除 `MERGED_UPSTREAM → MERGED_UPSTREAM_NOT_BASELINE` 的自动规则；拆分 merge state、baseline ancestry、artifact provenance、G3 coverage、runtime equivalence |
| D2 | Mixed Scope 覆盖 primary/secondary/shared/incidental；区分直接修改、共享依赖、偶然关联；重核 #229/#699 等 |
| D3 | 增加独立 `technical_disposition` 与 `downstream_work_item`；COVERED 不再默认进入 adoption 候选 |
| D4 | 以 P2 35 SEC 台账为权威；补正 SEC-R11-06 confirmed medium、SEC-R11-07 OPEN；区分直接证据/Feature 风险/共享依赖暴露；SEC-R11-06 不映射 F-44 |
| D5 | F-40 仅允许本地渲染研究，禁止外部 PlantUML 服务；增加 15 项 OPTIONAL 激活/禁用登记 |
| D6 | 使用 P1 `proposal-owner-delta.tsv` 的 Delta ID；P3 旧 ID 作为历史别名 |
| D7 | 修正 174/555、SD-02/05/06/09/11、SEC-R11-06/F-44 等局部一致性问题 |

固定输入、Owner 82 项决策、20 项变化、184 Issues/557 PRs 原始 bucket/G3 判定/证据均未改变。

---

## 2. 最终统计

### 2.1 Issues（184/184）

| applicability_primary | 数量 |
|---|---:|
| RETAIN_RELEVANT | 116 |
| SHARED_FOUNDATION | 22 |
| TRIM_RELATED | 13 |
| OPTIONAL_RELEVANT | 7 |
| SECURITY_RELEVANT | 9 |
| NEEDS_VERIFICATION | 10 |
| OUT_OF_SCOPE | 7 |
| **合计** | **184** |

正交 flags（可重叠）：RETAIN 155、SECURITY 93、CONFIRMED_SEC_DIRECT 33、TRIM 25、FEATURE_SEC_EXPOSURE 16、MIXED_SCOPE 12、SHARED 12、ORIGINAL_UNVERIFIED 10、OPTIONAL 9、INCIDENTAL_KEEP_ONLY 6、DOC_ONLY 5、TOOL_RESIDUAL_OPEN 3、SHARED_SECURITY_EXPOSURE 3、PLANTUML_LOCAL_RESEARCH 1。

### 2.2 PRs（557/557）

| applicability_primary | 数量 |
|---|---:|
| RETAIN_RELEVANT | 192 |
| SHARED_FOUNDATION | 263 |
| TRIM_RELATED | 21 |
| OPTIONAL_RELEVANT | 12 |
| SECURITY_RELEVANT | 3 |
| NEEDS_VERIFICATION | 2 |
| OUT_OF_SCOPE | 64 |
| **合计** | **557** |

正交 flags：SHARED 282、FEATURE_SEC_EXPOSURE 272、SHARED_SECURITY_EXPOSURE 266、RETAIN 175、SECURITY 135、NO_PRODUCT_FEATURE 56、SECONDARY_ONLY_RETAINED 41、CONFIRMED_SEC_DIRECT 40、TRIM 24、MIXED_SCOPE 14、OPTIONAL 13、DOC_ONLY 11、TOOL_RESIDUAL_OPEN 10、PLANTUML_LOCAL_RESEARCH 1。

### 2.3 PR screening（仅供 #4，不构成 adoption）

| adoption_screen | 数量 |
|---|---:|
| SHARED_FOUNDATION_REVIEW | 263 |
| REFERENCE_ONLY_COVERED | 134 |
| NOT_FOR_ADOPTION_OUT_OF_SCOPE | 64 |
| ELIGIBLE_FOR_REVIEW | 30 |
| SECURITY_MIGRATION_ONLY | 16 |
| NOT_APPLICABLE_REFERENCE | 14 |
| OBSOLETE_SUCCESSOR_CHECK | 13 |
| OPTIONAL_GATED_REVIEW | 6 |
| SUPERSEDED_SUCCESSOR_CHECK | 3 |
| SPLIT_REVIEW_RETAINED_ONLY | 3 |
| PARTIAL_GAP_REVIEW | 3 |
| SPLIT_REVIEW_SHARED_ONLY | 2 |
| NOT_FOR_ADOPTION_TRIM | 2 |
| DEFER_VERIFICATION | 2 |
| SECURITY_REVIEW_REQUIRED | 1 |
| PLANTUML_LOCAL_RESEARCH_ONLY | 1 |

`REFERENCE_ONLY_COVERED` 与 `SUPERSEDED_SUCCESSOR_CHECK` 明确不是默认采纳候选；`ELIGIBLE_FOR_REVIEW` 仅覆盖 GAP/CANDIDATE 且 retained 的记录（30 条）。

### 2.4 Technical Disposition（D3）

| technical_disposition | Issues | PRs |
|---|---:|---:|
| COVERED_REFERENCE_ONLY | 112 | 242 |
| GAP_FIX_CANDIDATE | 46 | 48 |
| PARTIAL_MISSING_PART | 16 | 4 |
| OBSOLETE_SUCCESSOR_CHECK | 2 | 58 |
| NOT_APPLICABLE_ARCHIVE | 0 | 71 |
| UNKNOWN_TARGETED_VERIFY | 4 | 2 |
| UPSTREAM_ONLY_REFERENCE | 4 | 0 |
| SUPERSEDED_SUCCESSOR_CHECK | 0 | 132 |
| DUPLICATE_REFERENCE | 0 | 0 |

原始 G3 状态与 bucket 全部保留；technical disposition 是组合筛选字段，不覆盖原判定。

### 2.5 Baseline Provenance（D1）

| 字段 | 分布 |
|---|---|
| upstream_merge_state | MERGED 269 / NOT_MERGED 288 |
| baseline_ancestry | EXPECTED_ANCESTOR_VIA_UPSTREAM_BASELINE 269 / NOT_APPLICABLE 288 |
| baseline_ancestry_verification | PER_PR_MERGE_COMMIT_NOT_VERIFIED（269 merged） |
| baseline_artifact_provenance | VERBATIM 5 / PRESENT 13 / PARTIAL 92 / NO_ARTIFACT 447 |
| runtime_equivalence | NOT_VERIFIED（557/557） |

`5de25c40` 是 `9df2a1a` 的祖先；merged PR 的 `merged_at` 不晚于上游基线观测。P3 只记录 ancestry **期望**，未逐 PR 重验 merge commit，因此 `baseline_ancestry_verification=PER_PR_MERGE_COMMIT_NOT_VERIFIED`。Merged 不再自动判为不在基线；COVERED 也不再自动视为行为等价。

---

## 3. 相较上一版（c593f026）的分类差异

### 3.1 Issue 变化（2 条）

| Issue | 旧 | 新 | 原因 |
|---|---|---|---|
| #504 | SECURITY_RELEVANT | TRIM_RELATED | 动态/私密功能请求；F-34 为 secondary，删除义务保留在 security flags |
| #439 | SECURITY_RELEVANT | RETAIN_RELEVANT | SVG 灯箱缺陷；F-50 为 secondary，F-65 为直接 retained |

### 3.2 PR applicability 变化（64 条）

主要模式：

- `SHARED_FOUNDATION → RETAIN_RELEVANT`：记录在共享 domain 下但标题/内容直接指向 retained 产品 Feature（如 #747 build assets、#741 config、#738 feed/SEO、#742 pagefind、#721 code groups、#680 Biome、#64、#67、#8 等）。
- `SHARED_FOUNDATION → OPTIONAL_RELEVANT`：如 #18（umami/analytics）。
- `RETAIN_RELEVANT → OPTIONAL_RELEVANT`：如 #435（51LA widget）、#283/#278/#249/#159/#152（analytics/calendar 可选面）。
- `SHARED_FOUNDATION → OUT_OF_SCOPE`：#520（instance README）。
- `SECURITY_RELEVANT → RETAIN_RELEVANT`：#738（feed/SEO retained，安全风险降为 feature exposure）。

完整逐条见 TSV 的 `legacy_applicability` 与 `applicability_primary`。

### 3.3 PR screen 主要迁移

| 旧 screen | 新 screen | 数量 |
|---|---|---|---:|
| SHARED_REVIEW | SHARED_FOUNDATION_REVIEW | 262 |
| ELIGIBLE_FOR_REVIEW | REFERENCE_ONLY_COVERED | 117 |
| SHARED_REVIEW | REFERENCE_ONLY_COVERED | 16 |
| ELIGIBLE_FOR_REVIEW | OBSOLETE_SUCCESSOR_CHECK | 13 |
| NOT_FOR_ADOPTION_TRIM | SECURITY_MIGRATION_ONLY | 12 |
| ELIGIBLE_FOR_REVIEW | NOT_APPLICABLE_REFERENCE | 9 |
| SHARED_REVIEW | ELIGIBLE_FOR_REVIEW | 5 |
| SPLIT_REVIEW_RETAINED_ONLY | SECURITY_MIGRATION_ONLY | 4 |
| CONDITIONAL_OPTIONAL_REVIEW | OPTIONAL_GATED_REVIEW | 4 |
| ELIGIBLE_FOR_REVIEW | SUPERSEDED_SUCCESSOR_CHECK | 3 |
| ELIGIBLE_FOR_REVIEW | PARTIAL_GAP_REVIEW | 3 |
| SECURITY_REVIEW_REQUIRED | REFERENCE_ONLY_COVERED | 1 |
| SPLIT_REVIEW_RETAINED_ONLY | SPLIT_REVIEW_SHARED_ONLY | 1 |
| SHARED_REVIEW | NOT_FOR_ADOPTION_OUT_OF_SCOPE | 1 |
| ELIGIBLE_FOR_REVIEW | SHARED_FOUNDATION_REVIEW | 1 |
| CONDITIONAL_PLANTUML_RESEARCH_ONLY | PLANTUML_LOCAL_RESEARCH_ONLY | 1 |
| SECURITY_MIGRATION_ONLY | SPLIT_REVIEW_SHARED_ONLY | 1 |
| SPLIT_REVIEW_RETAINED_ONLY | NOT_FOR_ADOPTION_TRIM | 1 |
| ELIGIBLE_FOR_REVIEW | OPTIONAL_GATED_REVIEW | 1 |
| SHARED_REVIEW | OPTIONAL_GATED_REVIEW | 1 |

核心变化：COVERED 从 `ELIGIBLE_FOR_REVIEW` 退出，进入 `REFERENCE_ONLY_COVERED`；OBSOLETE/SUPERSEDED/NOT_APPLICABLE 进入后继/参考检查；trim 记录按安全义务进入 migration/negative regression。

---

## 4. D1 — Baseline Provenance

- **不再**使用 `MERGED_UPSTREAM_NOT_BASELINE` 规则。
- 每个 PR 分离：
  - `upstream_merge_state`：MERGED / NOT_MERGED；
  - `baseline_ancestry`：`EXPECTED_ANCESTOR_VIA_UPSTREAM_BASELINE` / `NOT_APPLICABLE`；
  - `baseline_ancestry_verification`：`PER_PR_MERGE_COMMIT_NOT_VERIFIED`（merged）；
  - `baseline_artifact_provenance`：VERBATIM / PRESENT / PARTIAL / NO_ARTIFACT；
  - `g3_technical_coverage`：原 G3 状态；
  - `runtime_equivalence`：NOT_VERIFIED。
- `baseline_evidence` 逐条说明证据/限制。
- 5 个 verbatim artifact 观测：#10、#41、#61、#229、#438；其余 13 个 `present` 只记 artifact presence，不记行为等价。
- COVERED 只说明代码/版本在树内，不说明运行时等价；不得由 COVERED 推导 adoption。

---

## 5. D2 — Mixed Scope

Mixed 判断现在覆盖 primary、secondary、shared、incidental，并输出：

- `scope_relations`：`F-xx:DIRECT/SECONDARY/SHARED_DEPENDENCY/INCIDENTAL/REFERENCE`
- `mixed_scope_basis`
- `retained_subset_direct`
- `retained_subset_shared`
- `incidental_retain_features`

Basis 分布（PR）：SINGLE_SCOPE 477、NO_FEATURE 56、DIRECT_TRIM_ONLY 10、DIRECT_TRIM_WITH_INCIDENTAL_RETAINED 7、DIRECT_RETAINED_VS_DIRECT_TRIM 3、DIRECT_TRIM_WITH_SHARED_RETAINED 2、RETAINED_WITH_TRIM_ASSOCIATION 1、SHARED_OR_INCIDENTAL_MIX 1。

重点复核：

| PR | 关系 | 结果 |
|---|---|---|
| #229 | F-50 DIRECT remove；F-64/F-65 SHARED retained | `SPLIT_REVIEW_SHARED_ONLY`；只审共享媒体/灯箱子集 |
| #699 | F-50 DIRECT remove；F-11/F-14/F-29 INCIDENTAL | `SECURITY_MIGRATION_ONLY`；不 split，不因布局关联复用相册 |
| #114 | F-61/F-62 DIRECT remove；F-14/F-15 SECONDARY | `NOT_FOR_ADOPTION_TRIM` |
| #32 | F-21 DIRECT retained；F-61/F-62 DIRECT remove | `SPLIT_REVIEW_RETAINED_ONLY`；保留 TOC 子集 |
| #697 | F-63 DIRECT remove；F-11/F-29 SECONDARY | `SECURITY_MIGRATION_ONLY`；不 split |
| #725 | F-63 DIRECT remove；F-14/F-15 SECONDARY | `SECURITY_MIGRATION_ONLY`；不 split |
| #596 | F-48 DIRECT remove；F-42 SHARED | `SPLIT_REVIEW_SHARED_ONLY`；只审共享 Markdown 管线 |
| #679 | F-51 DIRECT retained；F-48/F-70 DIRECT remove；F-74 SHARED | `SPLIT_REVIEW_RETAINED_ONLY`；保留项目/构建子集 |
| #641 | F-23/F-25 DIRECT retained；F-48/F-60/F-70 DIRECT remove | `SPLIT_REVIEW_RETAINED_ONLY` |
| #2 | F-48/F-74 SHARED dependency | `SECURITY_MIGRATION_ONLY`；按依赖退役处理 |

真实 retained 子集才进入拆分审查；incidental KEEP 关联不会自动批准复用。

---

## 6. D3 — Technical Disposition 与 #4 消费

### 6.1 组合筛选规则

1. **Adoption review**：`applicability_primary` 为 RETAIN/OPTIONAL/SHARED，且 `technical_disposition` 为 `GAP_FIX_CANDIDATE` 或 `PARTIAL_MISSING_PART`，且 `adoption_screen=ELIGIBLE_FOR_REVIEW`/`PARTIAL_GAP_REVIEW`。
2. **Reference only**：`COVERED_REFERENCE_ONLY`、`SUPERSEDED_SUCCESSOR_CHECK`、`NOT_APPLICABLE_ARCHIVE`、OBSOLETE 后继检查；不得当作默认采纳。
3. **Fix candidate**：Issue `GAP_FIX_CANDIDATE` → `FIX_CANDIDATE`；`PARTIAL_MISSING_PART` → `PARTIAL_FIX_REVIEW`。
4. **Security migration**：`SECURITY_MIGRATION_ONLY` + `security_obligations`；只做删除/迁移/负向回归，不做功能采纳。
5. **Split**：`SPLIT_REVIEW_RETAINED_ONLY` / `SPLIT_REVIEW_SHARED_ONLY`；只审 `retained_subset_direct` / `retained_subset_shared`。
6. **PlantUML**：`PLANTUML_LOCAL_RESEARCH_ONLY`，非默认候选。
7. **OPTIONAL**：`OPTIONAL_GATED_REVIEW`，仅在选择启用时修复。

`scope relevant` 不等于 fix candidate，也不等于 adoption approval。

---

## 7. D4 — Security Traceability（P2 35 SEC 权威）

P3 不重复维护完整安全事实台账；`security-traceability.tsv` 逐行映射 P2 35 SEC，并保留 P2 的 evidence、disposition、scope effect、obligation、acceptance phase、status。

### 7.1 状态与确认

| 分类 | 数量 |
|---|---:|
| confirmed_open（SEC-R11-01/02/03/04/12/13/15） | 7 |
| confirmed_medium（SEC-R11-06） | 1 |
| tool_residual_open（SEC-R11-16） | 1 |
| p2_open_not_passed（其余） | 26 |
| **合计** | **35** |

状态：`OPEN_NOT_PASSED` 33、`SCOPE_REMOVED_NOT_PASSED` 2；无 CLOSED/FIXED/RESOLVED。P3 不重新裁定 SEC，只映射 scope。

### 7.2 SEC-R11-06 与 SEC-R11-07 修正

- **SEC-R11-06（Memos HTML injection）**：confirmed medium，`OPEN_NOT_PASSED`，关联 **F-48/F-70**；删除后仍需 removal + negative regression。**不映射 F-44 评论系统**；F-44 的旧矩阵 `SEC-06` 缩写不作为 SEC-R11-06。
- **SEC-R11-07（第三方 CDN 缺 SRI/pin）**：`OPEN_NOT_PASSED`，关联 **F-71/F-63**；删除 F-63 不关闭 F-71 的 SRI/pin 要求。不得写成“SEC-07 已关闭”。

### 7.3 证据分层（不是 confirmed defect 计数）

- `security_relevant=Y`：228 条记录（直接安全面/标题直接安全语义），这是**记录级直接安全面**，不是 228 个 confirmed 缺陷。
- `security_feature_exposure=Y`：288 条记录，来自 Feature 关联的暴露。
- `security_shared_exposure=Y`：269 条记录，来自共享依赖/工具链暴露。
- 三者可重叠；confirmed 缺陷数仍以 P2 35 SEC 台账为准。
- 每条记录可有多个 `security_obligations`（如 `SEC-R11-01:...;SEC-R11-03:...`），不因单值优先级丢风险。

---

## 8. D5 — PlantUML / OPTIONAL

- **F-40 PlantUML**：OPTIONAL，**只允许本地渲染研究**；外部 PlantUML 渲染服务 **FORBIDDEN**。PR #304 为 `PLANTUML_LOCAL_RESEARCH_ONLY`，仅研究输入，不是默认采纳候选。启用前需 local-only、supply-chain、bundle/security 审查。
- **OPTIONAL 激活登记**：`optional-activation-register.tsv` 共 15 项，按 `SITE_CONFIG` 9、`PAGE_CONFIG` 3、`CONTENT_DRIVEN` 2、`PROVIDER_CONFIG` 1 分类；逐项记录默认关闭、禁用行为、共享成本、外部服务、启用前安全门禁、禁用负向验证。
- 激活默认值仍为 **UNAPPROVED**；Owner 的 OPTIONAL 决策不等于批准具体默认/启用模式。

---

## 9. D6 — Delta Identity（P1）

以 Feature ID 为稳定键，采用 P1 `proposal-owner-delta.tsv@eb56a2b`：

| Delta | Feature | 变化 | 历史 P3 ID |
|---|---|---|---:|
| D-01 | F-22 | REMOVE→KEEP | D-01 |
| D-02 | F-23 | OPTIONAL→KEEP | D-08 |
| D-03 | F-34 | KEEP→REMOVE | D-19 |
| D-04 | F-39 | OPTIONAL→KEEP | D-09 |
| D-05 | F-40 | REMOVE→OPTIONAL | D-06 |
| D-06 | F-41 | OPTIONAL→KEEP | D-10 |
| D-07 | F-44 | OPTIONAL→KEEP | D-11 |
| D-08 | F-49 | OPTIONAL→KEEP | D-12 |
| D-09 | F-51 | OPTIONAL→KEEP | D-13 |
| D-10 | F-53 | REMOVE→KEEP | D-02 |
| D-11 | F-54 | REMOVE→KEEP | D-03 |
| D-12 | F-55 | REMOVE→OPTIONAL | D-07 |
| D-13 | F-56 | REMOVE→KEEP | D-04 |
| D-14 | F-57 | REMOVE→KEEP | D-05 |
| D-15 | F-60 | OPTIONAL→REMOVE | D-15 |
| D-16 | F-61 | OPTIONAL→REMOVE | D-16 |
| D-17 | F-62 | OPTIONAL→REMOVE | D-17 |
| D-18 | F-63 | OPTIONAL→REMOVE | D-18 |
| D-19 | F-65 | OPTIONAL→KEEP | D-14 |
| D-20 | F-82 | DEFER→KEEP | D-20 |

Issue/PR 的 `scope_delta_ids` 使用 P1 ID；`scope_delta_historical_ids` 保留旧 P3 ID。20 项 Owner 决策未改变。

---

## 10. D7 — 局部一致性修正

- **§6.2 计数**：184 - 10 = **174** 条非 NEEDS Issue；557 - 2 = **555** 条非 NEEDS PR（上一版误写 172）。
- **SD-05**：Fancybox 只保留文章图片；动态图片随 F-48/F-70 删除，不再描述为最终保留消费者。
- **SD-06**：Mermaid 为 **KEEP**；按需加载是实现选择，不是 OPTIONAL 分类。
- **SD-09**：PlantUML 改为 local-render only，外部服务 FORBIDDEN。
- **SD-11**：F-82 保留能力，当前 endpoint/interface 形态待 **ICR-OD-07**，不视为已批准接口。
- **TV-05 / SD-02**：`sanitize-html` 在 `9df2a1a` 仅由 `src/utils/feed-utils.ts:10` 导入；Memos adapter 使用 `marked`。不得把 sanitize-html 描述为当前 Memos 依赖；Memos 修复可用 sanitize-html，但这是 remediation，不是基线依赖事实。
- **SEC-R11-06 / F-44**：F-44 不携带 SEC-R11-06。F-44 的 `security_refs_raw` 保留旧矩阵 `SEC-06/11b` 作为原始证据，但 `security_surface_refs/open_refs/confirmed_refs` 按 P2 映射，不把 SEC-R11-06 归给评论系统。

---

## 11. 无法明确映射与剩余核验

### 11.1 NEEDS_VERIFICATION（10 Issues + 2 PRs）

| 记录 | 原状态/原因 | Technical |
|---|---|---|
| #654 | UNVERIFIED | COVERED_REFERENCE_ONLY |
| #649 | UNVERIFIED；F-63 REMOVE | COVERED_REFERENCE_ONLY |
| #615 | UNVERIFIED | UNKNOWN_TARGETED_VERIFY |
| #581 | UNVERIFIED | PARTIAL_MISSING_PART |
| #471 | UNKNOWN | UNKNOWN_TARGETED_VERIFY |
| #378 | UNKNOWN | UPSTREAM_ONLY_REFERENCE |
| #208 | UNKNOWN | UNKNOWN_TARGETED_VERIFY |
| #131 | UNKNOWN | UNKNOWN_TARGETED_VERIFY |
| #91 | UNKNOWN | COVERED_REFERENCE_ONLY |
| #77 | UNKNOWN | COVERED_REFERENCE_ONLY |
| PR #393 | UNKNOWN | UNKNOWN_TARGETED_VERIFY |
| PR #25 | UNKNOWN | UNKNOWN_TARGETED_VERIFY |

这 12 条保留 Feature 关联与 flags，待 #4 定向核验；其余 174 Issues / 555 PRs 均有明确适用性或 OUT_OF_SCOPE 理由。

### 11.2 OUT_OF_SCOPE

- Issue 7 条：#683、#601、#529、#525、#466、#104、#560。
- PR 64 条：instance-content/instance-config 空壳或个人内容、admin/后台、AI 摘要、devtools、star-history、新功能等；完整清单在 TSV。
- 无记录遗漏；所有 184/557 行均可追溯。

---

## 12. 验证与证据

### 12.1 机械校验

`validate-remapping.py`：**52 项检查，52 PASS，0 FAIL**；`validation.json.status = P3_REVIEW_READY`。包括：

- 184/184、557/557、唯一键、原始 title/state/G3/bucket 保留；
- 82 Feature、58/15/8/1、20 P1 Delta、历史别名；
- relation 分区 = `feature_ids_all`；
- D1 无 `MERGED_UPSTREAM_NOT_BASELINE`；baseline 字段完整；runtime 全 NOT_VERIFIED；
- D2 #229/#699/#114/#32/#697/#725/#596/#679/#641 断言；
- D3 technical disposition 覆盖、COVERED 不进入 ELIGIBLE；
- D4 35 SEC、SEC-R11-06 confirmed medium、SEC-R11-07 OPEN、F-44 不携带 SEC-R11-06；
- D5 15 OPTIONAL、F-40 外部服务 FORBIDDEN；
- D6 P1 Delta ID、D7 174/555 与 SD-02/05/06/09/11。

### 12.2 定向核验

TV-01…TV-24，详见 `targeted-verification-register.tsv` 与 `verification/commands.log`。关键：

- P1/P2/Matrix/Proposal SHA 回读；
- `9df2a1a` 产品源码固定点；`marked` 仅 Memos、`sanitize-html` 仅 feed、`l2d-widget` 仅 Live2D、`sharp` 保留；
- 35 SEC P2 台账导入；SEC-R11-06/07 修正；
- P1 Delta ID 映射；
- SHA256SUMS、git diff scope、remote readback。

### 12.3 未验证 / 限制

- 未执行运行时、浏览器、E2E 或行为等价验证；产品事实是 `9df2a1a` 静态读取。
- 未逐 PR 重验 merge commit ancestry；merged 归属为 `EXPECTED_ANCESTOR_VIA_UPSTREAM_BASELINE` + `PER_PR_MERGE_COMMIT_NOT_VERIFIED`。
- 未重新测试 35 SEC；P3 只映射 P2 状态，不宣称安全 PASS。
- 原 GAP/PARTIAL/UNKNOWN 未复现；12 条 NEEDS 保留。
- P1/P2 工作树未修改；P2 的 optional activation 文件为工作树文件，已复制并以 SHA256 记录在 `source-manifest.tsv`。
- 远端 SHA 在推送后回读。

---

## 13. 与 P1/P2 交叉核验

1. P1 Delta ID/Feature 映射逐项一致（D-01…D-20）。
2. F-34/F-50、F-48/F-70、F-53/54/55/56、F-61/62/63、F-40、F-71、F-82 的 scope/security 口径一致。
3. P2 35 SEC 的 ID、status、related features、obligation 未被 P3 改写；SEC-R11-06/07 修正已对齐。
4. 删除迁移：F-34/F-50 fail-closed；F-48/F-70 removal + negative regression；F-63 删除不关闭 F-71 的 SEC-R11-07。
5. P1 的 activation/default 决策仍为 UNAPPROVED；P3 不把它当作已批准实现。
6. P3 分类不得作为 #4 adoption 批准、#5 实现批准或安全关闭依据。
7. P1/P2 并行输出未读取/修改（本文件只引用固定 SHA 与复制件）。

---

## 14. #4 消费方式（最终）

- **Retained review**：`ELIGIBLE_FOR_REVIEW` / `PARTIAL_GAP_REVIEW` / `SPLIT_REVIEW_RETAINED_ONLY` / `SPLIT_REVIEW_SHARED_ONLY`。
- **Reference only**：`REFERENCE_ONLY_COVERED` / `SUPERSEDED_SUCCESSOR_CHECK` / `OBSOLETE_SUCCESSOR_CHECK` / `NOT_APPLICABLE_REFERENCE`，不作为默认采纳。
- **Security**：`SECURITY_MIGRATION_ONLY` / `SECURITY_REVIEW_REQUIRED` + `security_obligations`；不得以 merge/删除/上游已合并关闭 SEC。
- **Optional**：`OPTIONAL_GATED_REVIEW`；仅在启用时修复，禁用需负向验证。
- **PlantUML**：`PLANTUML_LOCAL_RESEARCH_ONLY`；非默认候选。
- **Shared**：`SHARED_FOUNDATION_REVIEW`；按依赖/构建/CI/配置/文档轨道处理，技术 disposition 另行判断后继。
- **Merged**：`MERGED_UPSTREAM` 不等于进入 Suntory 基线；`baseline_provenance` 逐条给出 ancestry/artifact/runtime 限制。
- **Delta**：`scope_delta_ids` 为 P1 ID；`scope_delta_historical_ids` 仅历史别名。

---

## 15. 结论

D1–D7 已完成 docs-only 修正：

- 184/184 Issues、557/557 PRs 全量保留；
- 82 Owner Feature、58/15/8/1、20 项 P1 Delta 完整；
- 原 G3 状态、bucket、证据、原始判定保留；
- Baseline provenance、Mixed Scope、Technical Disposition、Security Traceability、OPTIONAL activation 独立可消费；
- 52 项机械校验全部 PASS；
- 未执行 PR adoption、SEC/Issue 关闭、产品代码修改、merge 或 P4。

**状态：P3_REVIEW_READY。** STOP，等待独立复审与 P4 Combine。
