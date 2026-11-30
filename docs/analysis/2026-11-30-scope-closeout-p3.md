# P3 — Upstream Issue / PR Scope Remapping（Final Micro-Correction: D1/D3/D4/D5）

- **Status: P3_REVIEW_READY。** 仅交付范围筛选输入；不执行上游 PR adoption、不关闭 Issue/SEC、不提交上游 PR、不更新 GitHub Issue/Project、不修改产品代码、不 merge、不执行 P4。
- **Branch:** `research/scope-closeout-p3`
- **Base:** `422cf31e7aa0b4d5dda851062f13c31a34928b59`（固定 Product Trim Proposal，docs-only）
- **Reviewed prior HEAD:** `940c291578c5d085188b331fab82122e764f5072`
- **Correction scope:** 仅 D1/D3/D4/D5；D2/D6/D7 已通过独立复审，不再重开。
- **Inputs:** P1 delta `eb56a2b12a647d260bcd82f5ede553b93dc89da9`；P2 SEC ledger `5876ccad8df30a87a7cd206d1492d545ffc3a7cd`；P2 optional activation 为工作树复制件（实际 SHA256 见 §8）。
- **Exclusive paths:** `docs/analysis/2026-11-30-scope-closeout-p3.md`；`docs/evidence/2026-11-30-scope-closeout-p3/`
- **Remote readback:** `verification/remote-readback.txt`；最终 HEAD/远端 SHA 在交付回复中报告。

---

## 1. 修正摘要

| ID | 修正 |
|---|---|
| **D1** | 取消“merged_at 早于基线日期 ⇒ ancestry”推断；拆分 `VERIFIED_ANCESTOR`、`TIME_PLAUSIBLE_NOT_VERIFIED`、`NOT_APPLICABLE`；保留 merge target，尤其 #304 的 `plantuml` 分支；`none` artifact 改为 `NO_ARTIFACT_RECORD`，不表示代码不存在 |
| **D3** | `work_item()`/`screen()` 不再让 SHARED/OPTIONAL/SPLIT 绕过 technical disposition；shared 263 条按 technical 拆分为 128 successor / 83 covered / 43 obsolete / 6 not-applicable / 3 gap；新增 `downstream-filters.tsv` 与 `screening-cross-tab.tsv` |
| **D4** | 安全证据拆为 `DIRECT_DEFECT_EVIDENCE` / `DIRECT_FEATURE_SECURITY_EXPOSURE` / `FEATURE_ASSOCIATED_RISK` / `SHARED_DEPENDENCY_EXPOSURE`；按 SEC-record 关系记录，不再用 Feature 交集宣称直接缺陷；保留 35 SEC、多重 obligations 与原状态 |
| **D5** | 15 个 OPTIONAL 逐项生成具体禁用行为与负向验证断言；只验证功能独占增量，不删除 KEEP 共享资源；保留 F-40 local-only、F-55 两态与 SEC-R11-02 门禁；P2 optional 来源改为实际 SHA256，P2 accepted SHA 由 P4 绑定 |

D2/D6/D7 的结论、Delta ID、mixed-scope 关系与局部一致性修正保持不变。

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

### 2.3 PR screening（Scope × Technical）

| adoption_screen | 数量 |
|---|---:|
| SHARED_SUCCESSOR_CHECK | 128 |
| SHARED_REFERENCE_ONLY_COVERED | 83 |
| SHARED_OBSOLETE_SUCCESSOR_CHECK | 43 |
| SHARED_REFERENCE_ONLY_NOT_APPLICABLE | 6 |
| SHARED_GAP_REVIEW | 3 |
| REFERENCE_ONLY_COVERED | 134 |
| NOT_FOR_ADOPTION_OUT_OF_SCOPE | 64 |
| ADOPTION_REVIEW | 30 |
| SECURITY_REMEDIATION | 17 |
| SUCCESSOR_CHECK | 16 |
| NOT_APPLICABLE_REFERENCE | 14 |
| OPTIONAL_GATED_REFERENCE_ONLY | 6 |
| SPLIT_REVIEW_RETAINED_ONLY | 3 |
| PARTIAL_GAP_REVIEW | 3 |
| SPLIT_REVIEW_SHARED_ONLY | 2 |
| REMOVAL_VERIFICATION | 2 |
| DEFER_VERIFICATION | 2 |
| PLANTUML_LOCAL_RESEARCH_ONLY | 1 |

`SHARED_*` 263 条合计：128 + 83 + 43 + 6 + 3 = 263。`ADOPTION_REVIEW`/`SHARED_GAP_REVIEW`/`PARTIAL_GAP_REVIEW` 与拆分 retained 子集共 **38** 条 `adoption_candidate=Y`，全部通过 technical gate（GAP/PARTIAL），无 COVERED/SUPERSEDED/OBSOLETE/NOT_APPLICABLE/UNKNOWN 进入默认 adoption。

### 2.4 Technical Disposition

| technical | Issues | PRs |
|---|---:|---:|
| COVERED_REFERENCE_ONLY | 112 | 242 |
| GAP_FIX_CANDIDATE | 46 | 48 |
| PARTIAL_MISSING_PART | 16 | 4 |
| OBSOLETE_SUCCESSOR_CHECK | 2 | 58 |
| NOT_APPLICABLE_ARCHIVE | 0 | 71 |
| UNKNOWN_TARGETED_VERIFY | 4 | 2 |
| UPSTREAM_ONLY_REFERENCE | 4 | 0 |
| SUPERSEDED_SUCCESSOR_CHECK | 0 | 132 |

### 2.5 Baseline Provenance（D1）

| 字段 | 分布 |
|---|---|
| upstream_merge_state | MERGED 269 / NOT_MERGED 288 |
| merge_target | master 5 / plantuml 1 / UNKNOWN 551 |
| baseline_ancestry | VERIFIED_ANCESTOR 6 / TIME_PLAUSIBLE_NOT_VERIFIED 263 / NOT_APPLICABLE 288 |
| baseline_ancestry_verification | GITHUB_COMPARE_BEHIND 6 / NOT_VERIFIED 263 / NOT_APPLICABLE 288 |
| baseline_artifact_provenance | VERBATIM 5 / PRESENT 13 / PARTIAL 92 / NO_ARTIFACT_RECORD 447 |
| runtime_equivalence | NOT_VERIFIED 557 |

`NO_ARTIFACT_RECORD` 只表示原始 artifact 字段为 `none`，**不是**代码不存在的证据。`TIME_PLAUSIBLE_NOT_VERIFIED` 只表示 merged_at 不晚于上游基线观测，**不是**已确认 ancestry。

---

## 3. D1 — Baseline Provenance

### 3.1 不再使用时间推断

- 取消 `EXPECTED_ANCESTOR_VIA_UPSTREAM_BASELINE` 与 `MERGED_UPSTREAM_NOT_BASELINE`。
- 所有 merged PR 默认 `TIME_PLAUSIBLE_NOT_VERIFIED`，除非有逐 PR 的 ancestry 证据。
- 未 merged：`NOT_APPLICABLE`。
- 逐 PR 验证只做最小定向样本，不重跑 269 个 PR。

### 3.2 已验证样本与 merge target

GitHub API 只读核验 6 个 PR（`pulls/<n>` + `compare/5de25c40...<merge_sha>`）：

| PR | merge target | merge commit | compare | ancestry |
|---|---|---|---|---|
| #304 | **plantuml** | `67945fd4…` | behind | VERIFIED_ANCESTOR |
| #10 | master | `4cdcaad4…` | behind | VERIFIED_ANCESTOR |
| #41 | master | `f01e84c1…` | behind | VERIFIED_ANCESTOR |
| #61 | master | `bec66fc9…` | behind | VERIFIED_ANCESTOR |
| #229 | master | `db2b1d7f…` | behind | VERIFIED_ANCESTOR |
| #438 | master | `a53fa040…` | behind | VERIFIED_ANCESTOR |

**#304 保留 `merge_target=plantuml`**；虽然 compare 显示其后进入基线 ancestry，非 master merge target 的事实不被抹去。其余 263 个 merged PR 未逐 PR 查询，保持 `TIME_PLAUSIBLE_NOT_VERIFIED`。

### 3.3 Artifact 字段

- `VERBATIM_ARTIFACT_RECORD` 5；`ARTIFACT_PRESENT_RECORD` 13；`ARTIFACT_PARTIAL_RECORD` 92；`NO_ARTIFACT_RECORD` 447。
- `suntory_artifact=none` 只记录“无 artifact 记录”；`baseline_evidence` 明确写入“absence of an artifact record is not evidence of code absence”。
- G3 `COVERED` 只表示静态代码/版本在树内；不等于运行时等价，也不等于 adoption。

---

## 4. D3 — Technical Screening

### 4.1 Shared 263 条拆分

| technical | 新 screen | 数量 |
|---|---|---:|
| SUPERSEDED_SUCCESSOR_CHECK | SHARED_SUCCESSOR_CHECK | 128 |
| COVERED_REFERENCE_ONLY | SHARED_REFERENCE_ONLY_COVERED | 83 |
| OBSOLETE_SUCCESSOR_CHECK | SHARED_OBSOLETE_SUCCESSOR_CHECK | 43 |
| NOT_APPLICABLE_ARCHIVE | SHARED_REFERENCE_ONLY_NOT_APPLICABLE | 6 |
| GAP_FIX_CANDIDATE | SHARED_GAP_REVIEW | 3 |

Scope 分类仍为 SHARED_FOUNDATION；technical disposition 不再被 scope 分支吞掉。

### 4.2 工作项分离

每条记录新增：

- `adoption_candidate`
- `work_adoption`
- `work_security_remediation`
- `work_removal_verification`
- `work_successor_check`
- `work_reference_only`
- `work_optional_gated`
- `work_plantuml_local_research`
- `work_targeted_verification`
- `work_shared_foundation`
- `downstream_filters`
- `technical_gate`
- `retained_subset_technical_disposition` / `retained_subset_adoption_candidate`（split）

`downstream-filters.tsv` 11 条规则（计数）：

| Filter | Issues | PRs |
|---|---:|---:|
| ADOPTION_CANDIDATE | 0 | 38 |
| FIX_CANDIDATE | 49 | 0 |
| SECURITY_REMEDIATION | 31 | 32 |
| REMOVAL_VERIFICATION | 20 | 22 |
| SUCCESSOR_CHECK | 2 | 189 |
| REFERENCE_ONLY | 115 | 261 |
| OPTIONAL_GATED | 4 | 6 |
| PLANTUML_LOCAL_RESEARCH | 1 | 1 |
| TARGETED_VERIFICATION | 10 | 2 |
| SHARED_FOUNDATION | 22 | 263 |
| NO_PRODUCT_ACTION | 7 | 64 |

`screening-cross-tab.tsv` 33 行，按 Scope × technical × screen × adoption_candidate × work_primary 汇总。

### 4.3 #4 组合筛选

```text
ADOPTION_CANDIDATE  = scope IN (RETAIN, OPTIONAL, SHARED)
                      AND adoption_candidate = Y
                      AND technical IN (GAP_FIX_CANDIDATE, PARTIAL_MISSING_PART)

SECURITY_REMEDIATION = work_security_remediation = Y
REMOVAL_VERIFICATION = work_removal_verification = Y
SUCCESSOR_CHECK      = work_successor_check = Y
REFERENCE_ONLY       = work_reference_only = Y
OPTIONAL_GATED       = work_optional_gated = Y
PLANTUML_LOCAL       = work_plantuml_local_research = Y
TARGETED_VERIFY      = work_targeted_verification = Y
SHARED_FOUNDATION    = work_shared_foundation = Y
```

Security remediation、removal verification、successor check 与 adoption 是并列工作项，不再由单一 screen 优先级吞并。

---

## 5. D2 — Mixed Scope（保持不变）

D2 已通过复审，不再重开。关系字段、mixed basis、retained subset 与 incidental 判定保持：

- #229：F-50 DIRECT remove；F-64/F-65 SHARED → `SPLIT_REVIEW_SHARED_ONLY`
- #699：F-50 DIRECT remove；F-11/F-14/F-29 INCIDENTAL → `SECURITY_REMEDIATION`（不 split）
- #114：F-61/F-62 DIRECT remove；F-14/F-15 SECONDARY → `REMOVAL_VERIFICATION`
- #32：F-21 DIRECT retained；F-61/F-62 DIRECT remove → `SPLIT_REVIEW_RETAINED_ONLY`
- #697/#725：F-63 DIRECT remove；a11y/sidebar SECONDARY → `SECURITY_REMEDIATION`（不 split）
- #596：F-48 DIRECT remove；F-42 SHARED → `SPLIT_REVIEW_SHARED_ONLY`
- #679：F-51 DIRECT retained；F-48/F-70 DIRECT remove；F-74 SHARED → `SPLIT_REVIEW_RETAINED_ONLY`
- #641：F-23/F-25 DIRECT retained；F-48/F-60/F-70 DIRECT remove → `SPLIT_REVIEW_RETAINED_ONLY`
- #2：F-48/F-74 SHARED dependency → `SECURITY_REMEDIATION`

仅 retained subset 进入拆分审查；incidental KEEP 不复用。

---

## 6. D4 — Security Evidence

### 6.1 四种证据类别

| 类别 | 含义 |
|---|---|
| `DIRECT_DEFECT_EVIDENCE` | 记录标题/证据直接命中该 SEC 的缺陷面（如 Memos innerHTML、加密、VNDB id、protected album） |
| `DIRECT_FEATURE_SECURITY_EXPOSURE` | 记录直接修改该 SEC 关联的 Feature，但未提供该缺陷的直接记录证据 |
| `FEATURE_ASSOCIATED_RISK` | 通过 secondary/incidental Feature 关联 |
| `SHARED_DEPENDENCY_EXPOSURE` | F-72/F-74/F-81 等共享依赖/工具链暴露 |

记录级分布（184+557=741）：

| 类别 | 记录数 |
|---|---:|
| DIRECT_DEFECT_EVIDENCE | 70 |
| DIRECT_FEATURE_SECURITY_EXPOSURE | 164 |
| FEATURE_ASSOCIATED_RISK | 18 |
| SHARED_DEPENDENCY_EXPOSURE | 264 |
| NOT_SECURITY | 225 |

**70 条是“带直接缺陷证据的记录”，不是 70 个 confirmed 缺陷。** confirmed 事实仍以 P2 35 SEC 为准。

### 6.2 35 SEC 状态

| 分类 | 数量 |
|---|---:|
| confirmed_open（01/02/03/04/12/13/15） | 7 |
| confirmed_medium（SEC-R11-06） | 1 |
| tool_residual_open（SEC-R11-16） | 1 |
| p2_open_not_passed（其余） | 26 |
| **合计** | **35** |

状态：`OPEN_NOT_PASSED` 33、`SCOPE_REMOVED_NOT_PASSED` 2；无 CLOSED/FIXED/RESOLVED。

- **SEC-R11-06**：confirmed medium，`OPEN_NOT_PASSED`，F-48/F-70；关系摘要 `DIRECT_DEFECT=6;DIRECT_FEATURE=8;FEATURE_ASSOCIATED=3`；删除后仍需 removal + negative regression；**不映射 F-44**。
- **SEC-R11-07**：`OPEN_NOT_PASSED`，F-71/F-63；关系摘要 `DIRECT_DEFECT=10;DIRECT_FEATURE=18`；删除 F-63 不关闭 F-71 的 SRI/pin。
- 每条记录可带多个 `security_obligations`；`security_direct_defect_refs` 是 `security_open_refs` 的子集。
- P3 不重新审计安全；只映射 P2 状态。

---

## 7. D6 — Delta Identity（保持不变）

P1 `proposal-owner-delta.tsv@eb56a2b` 的 D-01…D-20 已用于全部 TSV：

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

`scope_delta_ids` 使用 P1 ID；`scope_delta_historical_ids` 保留旧 P3 ID。20 项 Owner 决策未改变。

---

## 8. D5 — OPTIONAL Verification

`optional-activation-register.tsv` 15 行，逐项包含：

- `disabled_behavior_concrete`
- `negative_verification_assertion`
- `exclusive_incremental_cost`
- `shared_resource_preserved`
- `enable_precondition`
- `two_state_evidence`（F-40/F-55/F-71）
- `disabled_negative_assertion_id`（`NEG-OPT-F-xx`）

激活分类：SITE_CONFIG 9、PAGE_CONFIG 3、CONTENT_DRIVEN 2、PROVIDER_CONFIG 1。

重点：

| Feature | 禁用行为 / 负向断言 | 前置 |
|---|---|---|
| F-40 PlantUML | 无构建依赖/路由/网络；外部服务 FORBIDDEN；Mermaid/KaTeX/code block 保留 | local-only renderer + supply-chain review |
| F-55 VNDB | 禁用无 fetch/write/route/covers；启用态仅 SEC-R11-02 containment 修复后验证 | SEC-R11-02 |
| F-71 Analytics | 禁用无第三方脚本/请求/DOM/localStorage | 按 provider 隐私审核 |

来源修正：

- `source_ref = P2 optional-activation-register.tsv sha256:232e816b3f35b5def73257a4d6893ef75c0c2132415b9ae928eb1f823c5262ce`
- `source_note` 明确该文件在 P2 `5876ccad` 尚不存在，是工作树复制件；`p2_accepted_sha=PENDING_P4_BINDING`，最终由 P4 绑定。
- 不删除 KEEP 所需共享资源（主题 token、feed、评论、Mermaid/KaTeX、图片管线等）。

---

## 9. D7 — 局部一致性（保持不变）

- 174 条非 NEEDS Issue、555 条非 NEEDS PR。
- SD-02 sanitize-html 仅 feed；SD-05 灯箱仅文章图片；SD-06 Mermaid KEEP；SD-09 local-only；SD-11 接口待 ICR-OD-07。
- SEC-R11-06 不映射 F-44；F-44 的旧矩阵 `SEC-06` 缩写不作为 SEC-R11-06。

---

## 10. 剩余 NEEDS 与 OUT_OF_SCOPE

### NEEDS_VERIFICATION（10 Issues + 2 PRs）

#654、#649、#615、#581、#471、#378、#208、#131、#91、#77；PR #393、#25。  
原 `UNKNOWN`/`UNVERIFIED`；Feature 与 flags 保留，待 #4 定向核验。

### OUT_OF_SCOPE

Issue 7 条：#683、#601、#529、#525、#466、#104、#560。  
PR 64 条：instance-content/instance-config 空壳、个人内容、admin/后台、AI 摘要、devtools、star-history、新功能等。完整清单在 TSV。

---

## 11. 验证

- `validate-remapping.py`：**63 项检查，63 PASS，0 FAIL**；`validation.json.status = P3_REVIEW_READY`。
- 检查覆盖：184/557、唯一键、原始 G3/bucket/title/state、82 Feature、20 P1 Delta、35 SEC、D1 ancestry/merge target/artifact caveat、D3 technical gate/shared 263 拆分/filters、D4 四类证据、D5 15 项断言与来源 SHA。
- `SHA256SUMS`：提交后回读；`remote-readback.txt` 记录最终远端 SHA。
- `git diff --name-only 422cf31..HEAD`：仅独占路径。

### 未验证声明

- 未执行运行时/浏览器/E2E/行为等价验证；产品事实为 `9df2a1a` 静态读取。
- 未逐 PR 重验 269 个 merged PR；仅 6 个定向样本有 ancestry 证据，其余为 `TIME_PLAUSIBLE_NOT_VERIFIED`。
- 未重新测试 35 SEC；P3 只映射 P2 状态。
- 原 GAP/PARTIAL/UNKNOWN 未复现；12 条 NEEDS 保留。
- P1/P2 工作树未修改；P2 optional activation 的实际 SHA256 见 §8，最终 accepted SHA 由 P4 绑定。

---

## 12. 最终状态

**P3_REVIEW_READY。** 未执行 adoption、SEC/Issue 关闭、产品代码修改、merge 或 P4。STOP，等待独立复审与 P4 Combine。
