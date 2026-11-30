# P3 — Upstream Issue / PR Scope Remapping（2026-11-30）

- **Status: P3_REVIEW_READY。** 仅交付范围筛选输入；不执行上游 PR adoption、不关闭 Issue、不提交上游 PR、不更新 GitHub Issue/Project、不合并、不发布、不实施产品功能。
- **Branch:** `research/scope-closeout-p3`
- **Base:** `422cf31e7aa0b4d5dda851062f13c31a34928b59`（固定 Product Trim Proposal，docs-only）
- **Worktree:** `~/.omp/wt/research-scope-closeout-p3-Suntory`
- **Exclusive paths:**
  - `docs/analysis/2026-11-30-scope-closeout-p3.md`
  - `docs/evidence/2026-11-30-scope-closeout-p3/`
- **Canonical remote:** `https://github.com/Skyline-Gazer/Suntory`
- **Remote readback:** 推送后记录于 `docs/evidence/2026-11-30-scope-closeout-p3/verification/remote-readback.txt`；最终分支 HEAD 与远端 SHA 在交付回复中同时报告。

---

## 1. 输入、回读与边界

### 1.1 固定输入（实际回读）

| 输入 | 固定 SHA / 引用 | 用途 |
|---|---|---|
| Matrix v2 | `ed769139d4cd8145c45d95013df5711a51dae592` | 82 个 Feature ID（81 可判 + F-73 DOC_ONLY） |
| Research Brief | `a1732e98a7297c2903807ccafd874421dc34fd04` | R1–R11 约束与治理 |
| Integrated Cross-Review（ICR） | `40b52ec33e75250cd5418921227ac16cc5849ec1` | RH/SEC/OD/Shared PoC 门禁、FAIL/FREEZE 状态 |
| Product Trim Proposal | `422cf31e7aa0b4d5dda851062f13c31a34928b59` | 原始推荐、影响矩阵、共享 PoC 映射 |
| Owner Decision | [issue #3 comment 7273847004](https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7273847004) | 最终 58 KEEP + 15 OPTIONAL + 8 REMOVE + F-73 DOC_ONLY |
| Owner Scope Delta | [issue #15 comment 7273858313](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7273858313) | 下游 reconciliation 约束，F-34/F-50 加密删除 |
| ICR Freeze | [issue #15 comment 7272847730](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7272847730) | 研究冻结，非最终架构/安全/发布批准 |

Owner lists 经脚本核对：KEEP 58 + OPTIONAL 15 + REMOVE 8 + DOC_ONLY 1 = 82；无重复、无缺项、无 UNDECIDED/DEFER。相对 Proposal 的变化恰为 20 项（见 §5）。

### 1.2 冻结数据复用

本任务不重新抓取上游、不重新审阅全部 diff、不新建审计：

- 184 Issues：`docs/evidence/2026-11-29-g3-cross-audit/B-issues.csv`、`docs/evidence/firefly-issues-audit/register/issue-register.csv`
- 557 PRs：`docs/evidence/2026-11-29-g3-cross-audit/C-prs.csv`、`docs/evidence/2026-11-29-firefly-prs/all-prs.tsv`
- Feature 影响面：`feature-decision-matrix.tsv`、`trim-impact-matrix.tsv`、`upstream-scope-mapping.tsv`
- 安全/残余：ICR `security-gate-mapping.tsv`、`residual-traceability.tsv`、R11 报告

原始唯一键、上游状态、原判定、证据、Feature 关联全部保留；新增字段仅表达最终 Owner Scope 适用性。

### 1.3 允许的定向只读核验

仅对 Scope 变化直接相关且证据不足的关联做定向核验（TV-01…TV-17，见 §10）。产品源码基线固定为 `9df2a1a`；`422cf31` 是 docs-only 分支，不包含 `src/`，因此所有代码检查均回读 `9df2a1a`，未修改产品代码。

---

## 2. 方法

### 2.1 适用性分类（可正交）

每条 Issue/PR 新增一个 `applicability_primary`，并保留可重叠的 `applicability_flags`：

| 值 | 含义 |
|---|---|
| `RETAIN_RELEVANT` | 主要关联 KEEP Feature；进入 #4/#5 修复/验收轨道 |
| `OPTIONAL_RELEVANT` | 仅主要关联 OPTIONAL Feature；仅在选择启用时修复/验收 |
| `TRIM_RELATED` | 主要关联 REMOVE Feature；进入 #7 迁移/负向回归，不等同“PR 无价值” |
| `SHARED_FOUNDATION` | 依赖、构建、CI、部署、配置、文档等共享基础；不因单 Feature 归属而丢弃 |
| `SECURITY_RELEVANT` | 记录级 confirmed SEC 或主要关联高安全敏感面；保持 OPEN，不得自动关闭 |
| `NEEDS_VERIFICATION` | 原始状态 UNKNOWN/UNVERIFIED 或关联证据不足；明确待定向核验 |
| `OUT_OF_SCOPE` | 不属于 82 Feature 产品范围（后台/AI 摘要/个人内容/空壳等） |

`applicability_flags` 可同时包含 `RETAIN_RELEVANT`、`OPTIONAL_RELEVANT`、`TRIM_RELATED`、`SHARED_FOUNDATION`、`SECURITY_RELEVANT`、`DOC_ONLY`、`MIXED_SCOPE`、`PLANTUML_CONDITIONAL`、`ALLPOSTMETA_KEEP`、`NEW_FEATURE_OUT_OF_SCOPE`、`NO_PRODUCT_FEATURE`、`ORIGINAL_UNVERIFIED`。因此安全、共享依赖与主分类正交，不因强制单分类丢失关联。

### 2.2 多对多 Feature 归属

每条记录输出：

- `feature_ids_primary`：主 Feature（Issue 的 cluster + feature_primary；PR 的 domain + cluster；噪声 domain/cluster 以标题明确 Feature 优先）
- `feature_ids_secondary`：原始 `feature_related`、标题/直接引用补充
- `feature_ids_shared`：与共享基础 Feature 的交集
- `feature_ids_all`：三者并集
- `owner_scope_mix`：`KEEP / OPTIONAL / REMOVE / DOC_ONLY` 的组合

原始 `feature_primary` / `feature_related`（Issue）与 `domain` / `cluster`（PR）均原样保留，便于回溯。

### 2.3 不改变原技术判定

`original_applicability`、`g3_status`、`upstream_bucket`、`original_domain`、`original_cluster`、`original_reason` 等字段全部保留。新的 Owner Scope 适用性单独记录，不覆盖 Matrix v2 四态、G3 Issue/PR 状态或上游 bucket。除定向核验外，未改判原技术适用性。

---

## 3. 完整范围统计

### 3.1 184 Issues

| applicability_primary | 数量 |
|---|---:|
| RETAIN_RELEVANT | 115 |
| OPTIONAL_RELEVANT | 7 |
| TRIM_RELATED | 12 |
| SHARED_FOUNDATION | 22 |
| SECURITY_RELEVANT | 11 |
| NEEDS_VERIFICATION | 10 |
| OUT_OF_SCOPE | 7 |
| **合计** | **184** |

正交 flags（可重叠）：RETAIN 159、TRIM 25、OPTIONAL 31、SHARED 33、SECURITY 41、DOC_ONLY 5、MIXED_SCOPE 1、PLANTUML_CONDITIONAL 1、ORIGINAL_UNVERIFIED 10、NEW_FEATURE_OUT_OF_SCOPE 6、NO_PRODUCT_FEATURE 1。

### 3.2 557 PRs

| applicability_primary | 数量 |
|---|---:|
| RETAIN_RELEVANT | 173 |
| OPTIONAL_RELEVANT | 4 |
| TRIM_RELATED | 21 |
| SHARED_FOUNDATION | 290 |
| SECURITY_RELEVANT | 4 |
| NEEDS_VERIFICATION | 2 |
| OUT_OF_SCOPE | 63 |
| **合计** | **557** |

正交 flags：RETAIN 485、TRIM 24、OPTIONAL 28、SHARED 322、SECURITY 79、DOC_ONLY 11、MIXED_SCOPE 9、PLANTUML_CONDITIONAL 1、ORIGINAL_UNVERIFIED 2、NEW_FEATURE_OUT_OF_SCOPE 8、NO_PRODUCT_FEATURE 55。

原始 bucket 分布保持不变：`MERGED_UPSTREAM` 269 / `SUPERSEDED` 167 / `REJECTED` 102 / `ADOPT_LATER` 12 / `DUPLICATE` 6 / `ALREADY_COVERED` 1。

### 3.3 PR adoption screening（仅供 #4，不构成 adoption）

| adoption_screen | 数量 | 含义 |
|---|---:|---|
| ELIGIBLE_FOR_REVIEW | 172 | retained 主关联，可进入 #4 审查 |
| SHARED_REVIEW | 290 | 依赖/构建/CI/部署/配置等共享轨道 |
| SPLIT_REVIEW_RETAINED_ONLY | 9 | 混合 Scope；只审 retained 子集 |
| SECURITY_REVIEW_REQUIRED | 2 | 保留面安全审查 |
| SECURITY_MIGRATION_ONLY | 1 | 加密/相册删除迁移，不做功能采纳 |
| CONDITIONAL_OPTIONAL_REVIEW | 4 | 仅当 Owner/实现选择启用时 |
| CONDITIONAL_PLANTUML_RESEARCH_ONLY | 1 | PlantUML 外部渲染，非默认候选 |
| DEFER_VERIFICATION | 2 | 原始 UNKNOWN，待定向核验 |
| NOT_FOR_ADOPTION_TRIM | 13 | 仅 REMOVE 关联 |
| NOT_FOR_ADOPTION_OUT_OF_SCOPE | 63 | 非产品范围 |

### 3.4 Bucket × applicability（PR）

| bucket | RETAIN | OPTIONAL | TRIM | SHARED | SECURITY | NEEDS | OUT |
|---|---:|---:|---:|---:|---:|---:|---:|
| MERGED_UPSTREAM (269) | 126 | 2 | 14 | 119 | 3 | 1 | 4 |
| SUPERSEDED (167) | 7 | 0 | 1 | 156 | 0 | 0 | 3 |
| REJECTED (102) | 30 | 2 | 3 | 15 | 0 | 1 | 51 |
| ADOPT_LATER (12) | 7 | 0 | 3 | 0 | 1 | 0 | 1 |
| DUPLICATE (6) | 2 | 0 | 0 | 0 | 0 | 0 | 4 |
| ALREADY_COVERED (1) | 1 | 0 | 0 | 0 | 0 | 0 | 0 |

`MERGED_UPSTREAM` 只证明上游历史，不证明 Suntory 基线；所有 PR 的 `baseline_status` 均不声称已进入产品基线。

---

## 4. 最终 Owner Scope 与 Proposal 的差异

最终范围：**58 KEEP + 15 OPTIONAL + 8 REMOVE + 1 DOC_ONLY = 82**。

REMOVE：F-34 文章加密、F-48 动态/Memos、F-50 独立/加密相册、F-60 樱花、F-61 Live2D、F-62 Spine、F-63 音乐播放器、F-70 动态 JSON API。

OPTIONAL：F-05、06、17、19、20、24、25、26、37、40、52、55、59、66、71。

F-73 为 DOC_ONLY；F-82 由 DEFER 改为 KEEP；F-35 share/poster、F-47 series 均保持 KEEP。

20 项变化的逐项影响见 `upstream-scope-delta.tsv`；下表计数是“含任一 Feature 关联的记录数”，包含 secondary/incidental 关联，不等于 adoption 候选数。

| Delta | Feature | 变化 | Issues | PRs | 关键效果 |
|---|---|---|---:|---:|---|
| D-01 | F-22 广告 | REMOVE→KEEP | 0 | 1 | #76 retained |
| D-02 | F-53 Bilibili | REMOVE→KEEP | 0 | 2 | #438/#403 retained |
| D-03 | F-54 Bangumi | REMOVE→KEEP | 7 | 10 | 番组缺陷/PR 恢复 retained |
| D-04 | F-56 MAL | REMOVE→KEEP | 2 | 0 | #566/#589 关联保留 |
| D-05 | F-57 留言板 | REMOVE→KEEP | 0 | 3 | #67/#66/#65 retained |
| D-06 | F-40 PlantUML | REMOVE→OPTIONAL | 1 | 1 | #301/#304 条件研究，非默认采纳 |
| D-07 | F-55 VNDB | REMOVE→OPTIONAL | 2 | 1 | 保留但 SEC-R11-02 必修 |
| D-08 | F-23 壁纸 | OPTIONAL→KEEP | 12 | 12 | retained；含 #77 NEEDS |
| D-09 | F-39 Mermaid | OPTIONAL→KEEP | 5 | 10 | retained；按需加载仍适用 |
| D-10 | F-41 KaTeX | OPTIONAL→KEEP | 1 | 2 | retained |
| D-11 | F-44 评论 | OPTIONAL→KEEP | 7 | 17 | retained；SEC-06/11b 面 |
| D-12 | F-49 友链 | OPTIONAL→KEEP | 4 | 7 | retained；4 个后台 PR 仍 OUT |
| D-13 | F-51 项目页 | OPTIONAL→KEEP | 0 | 1 | #548 retained |
| D-14 | F-65 灯箱 | OPTIONAL→KEEP | 2 | 17 | retained；与 F-50 拆分 |
| D-15 | F-60 樱花 | OPTIONAL→REMOVE | 0 | 2 | #641/#503 TRIM |
| D-16 | F-61 Live2D | OPTIONAL→REMOVE | 3 | 2 | TRIM；l2d-widget 退役 |
| D-17 | F-62 Spine | OPTIONAL→REMOVE | 2 | 2 | TRIM |
| D-18 | F-63 音乐 | OPTIONAL→REMOVE | 6 | 10 | TRIM；侧栏/a11y 子集拆分 |
| D-19 | F-34 加密 | KEEP→REMOVE | 5 | 0 | SECURITY 主分类；fail-closed 迁移 |
| D-20 | F-82 allPostMeta | DEFER→KEEP | 0 | 0 | 无直接上游记录；保留端点/消费面 |

---

## 5. 重点专项处理

### 5.1 广告、PlantUML、外部内容集成、留言板

- **F-22 广告（KEEP）**：仅 PR #76（移动端广告组件外边距）关联；分类 RETAIN。无上游 Issue。
- **F-40 PlantUML（OPTIONAL）**：Issue #301、PR #304；外部服务/网络是安全面（SEC-08）。PR #304 固定为 `CONDITIONAL_PLANTUML_RESEARCH_ONLY`，**不是默认采纳候选**；需本地渲染、安全、构建成本与 bundle 决策后再定。
- **F-53 Bilibili（KEEP）**：PR #438/#403；保留，外部网络超时/失败需验收。
- **F-54 Bangumi（KEEP）**：7 Issues / 10 PRs；保留，外部 API/CSS/封面缺陷进入 #4/#5；SEC-08 网络面不关闭。
- **F-56 MAL（KEEP）**：Issue #566/#589 关联；保留。
- **F-55 VNDB（OPTIONAL）**：Issue #540/#566、PR #542；保留能力但 **SEC-R11-02 路径穿越必须修复**，不能因 OPTIONAL 而静默排除。
- **F-57 留言板（KEEP）**：PR #67/#66/#65；保留，与 F-44 评论共享组件。

### 5.2 Mermaid、KaTeX、图片灯箱、allPostMeta

- **F-39 Mermaid（KEEP）**：5 Issues / 10 PRs；保留，按需加载与构建成本仍需验收。
- **F-41 KaTeX（KEEP）**：Issue #633、PR #344/#718；保留；#718 是依赖覆盖输入，不是采纳结论。
- **F-65 图片灯箱（KEEP）**：Issue #439/#468、17 PRs；保留；与 F-50 相册删除拆分，`SPLIT_REVIEW_RETAINED_ONLY` 记录只审灯箱/文章图片子集。
- **F-82 allPostMeta（KEEP）**：无直接上游 Issue/PR；`9df2a1a` 端点存在，消费面为 RecommendedPost、Calendar、EncryptedSurfaces 测试。保留端点与共享索引语义；不是新功能采纳。

### 5.3 文章加密、相册、音乐、动态、看板娘、樱花

| Feature | 最终 | 上游关联 | P3 处置 |
|---|---|---|---|
| F-34 文章加密 | REMOVE | 5 Issues（#230/#426/#504/#606/#623） | SECURITY 主分类；legacy protected content **fail-closed migration/quarantine**；不得自动解密/发布明文；SEC-R11-01/03/13/15/16 保持 OPEN |
| F-50 独立/加密相册 | REMOVE | 5 Issues / 2 PRs | 相册路由删除；灯箱/文章图片保留；SEC-R11-13/15 删除负向回归；#699/#229 混合拆分 |
| F-48 动态/Memos | REMOVE | 8 Issues / 9 PRs | 删除；`marked` 随 Memos 退役；`sanitize-html` 因 feed 保留；SEC-06 负向回归 |
| F-70 动态 JSON API | REMOVE | 8 Issues / 7 PRs | 与 F-48 同步删除；负向回归 |
| F-63 音乐播放器 | REMOVE | 6 Issues / 10 PRs | 删除；侧栏/无障碍子集可拆；SEC-08 网络面随删除做负向回归 |
| F-61 Live2D | REMOVE | 3 Issues / 2 PRs | 删除；`l2d-widget` 退役；SEC-07 CDN 面关闭 |
| F-62 Spine | REMOVE | 2 Issues / 2 PRs | 删除 |
| F-60 樱花 | REMOVE | 2 PRs | 删除；Worker 化技术可作为共享经验，但不作为该 PR 的采纳理由 |

REMOVE 不自动否定 PR 的可复用部分：混合记录以 `MIXED_SCOPE` 标记，`adoption_screen=SPLIT_REVIEW_RETAINED_ONLY` 只允许 retained 子集进入 #4。已合并 PR 不等于进入 Suntory 基线。

---

## 6. 无法明确映射与 NEEDS_VERIFICATION

### 6.1 Issue（10）

| Issue | 标题（截断） | 原因 |
|---|---|---|
| #654 | 本地导入不支持添加多种字重 | 原 `UNVERIFIED` |
| #649 | 系统媒体键暂停后音乐/视频 UI 不同步 | 原 `UNVERIFIED`；F-63 REMOVE |
| #615 | 软路由进入页面字体偶发朦胧 | 原 `UNVERIFIED` |
| #581 | 侧边栏组件加载逻辑 | 原 `UNVERIFIED` |
| #471 | pnpm build 丢失 CSS | 原 `UNKNOWN` |
| #378 | Cloudflare 部署优化图像错误 | 原 `UNKNOWN` |
| #208 | 侧边栏文章导航抖动 | 原 `UNKNOWN` |
| #131 | 空标题配置问题 | 原 `UNKNOWN` |
| #91 | RSS 复制链接按钮无效 | 原 `UNKNOWN` |
| #77 | 横幅壁纸缩放显示错误 | 原 `UNKNOWN` |

### 6.2 PR（2）

| PR | 标题 | 原因 |
|---|---|---|
| #25 | fix: vercel build | 原 `UNKNOWN` |
| #393 | Update siteConfig.ts（sponsor） | 原 `UNKNOWN` |

这 12 条仍保留 Feature 关联与 flags，不因 NEEDS 而丢弃；待 #4 定向核验后再定。其余 172 Issues / 555 PRs 均有明确适用性或不属产品范围。

### 6.3 OUT_OF_SCOPE 概要

- Issue 7 条：#683（Shirone 风格页面）、#601（后台）、#529（CNB 仓库卡片）、#525（Chess embed）、#466（Decap CMS）、#104（新 widget 类型）、#560（Timeline 页面）。
- PR 63 条：主要为 instance-content/instance-config 空壳或个人内容、admin/后台、AI 摘要、devtools、star-history、新功能（Timeline/Chess/Repo card）等。完整清单在 `upstream-pr-scope-remapping.tsv` 的 `applicability_primary=OUT_OF_SCOPE` 行，无遗漏。

---

## 7. 安全与共享依赖登记

### 7.1 Confirmed SEC（全部保持 OPEN，无自动关闭）

| SEC | 关联 Feature | P3 disposition |
|---|---|---|
| SEC-R11-01 | F-34/F-36 | OPEN；protected card description 回退正文禁止，fail-closed |
| SEC-R11-02 | F-55 | OPEN；VNDB retained optional，id 白名单 + containment 必修 |
| SEC-R11-03 | F-34 | OPEN；确定性 IV/keystream 复用；随删除做 fail-closed 迁移 |
| SEC-R11-04 | F-74 | OPEN；new-post argv 路径穿越修复 |
| SEC-R11-12 | F-72/F-74 | OPEN；打包 files allowlist / 误发布防护 |
| SEC-R11-13 | F-50 | OPEN；protected album noindex，删除负向回归 |
| SEC-R11-15 | F-50 | OPEN；album urls/封面/资源明文，删除/sealed assets |
| SEC-R11-16 | F-81 | OPEN；scanner 假 PASS 工具残余，不得作为验收 PASS |

记录级 `confirmed_sec_open_refs` 出现在 11 个 Issues 与 4 个 PRs；所有相关记录带 `security_disposition`，未出现 CLOSED/FIXED/RESOLVED。

### 7.2 共享依赖（SD-01…SD-13）

| ID | 共享项 | 处置 |
|---|---|---|
| SD-01 | `marked`（仅 Memos adapter） | 随 F-48 退役；确认无 retained import |
| SD-02 | `sanitize-html`（feed + Memos） | **保留**；不得随 Memos 删除 |
| SD-03 | `sharp`（文章图片管线） | **保留**；相册删除不得移除 |
| SD-04 | `l2d-widget` | 随 F-61/62 退役 |
| SD-05 | Fancybox 灯箱 | **保留**；与 F-50 相册拆分 |
| SD-06 | Mermaid / @mermanjs | **保留**；按需/安全/成本验收 |
| SD-07 | KaTeX | **保留** |
| SD-08 | Pagefind | **保留**；#742 事件目标缺陷 retained |
| SD-09 | PlantUML 外部服务 | OPTIONAL gated；非默认采纳 |
| SD-10 | AES-GCM 加密原语 | 随 F-34 trim；fail-closed 迁移 |
| SD-11 | allPostMeta API | **保留**；F-20/F-32/F-36 消费 |
| SD-12 | Feed sanitize/render 管线 | **保留** |
| SD-13 | 依赖/构建/部署工具链 | **保留**；SEC-R11-04/12/16 保持 OPEN |

完整受影响 Issue/PR 列表见 `shared-security-dependency-register.tsv`。

---

## 8. 后续 #4 的消费方式与限制

### 8.1 输入

- `upstream-issue-scope-remapping.tsv`：184 行，一 Issue 一行。
- `upstream-pr-scope-remapping.tsv`：557 行，一 PR 一行。
- `upstream-scope-delta.tsv`：20 行，D-01…D-20。
- `shared-security-dependency-register.tsv`：共享依赖/安全面 26 行。
- `targeted-verification-register.tsv`：17 条定向核验。
- `validation.json`：机械校验结果。

### 8.2 推荐筛选

1. **Retained 候选**：`adoption_screen IN ('ELIGIBLE_FOR_REVIEW','SPLIT_REVIEW_RETAINED_ONLY','SHARED_REVIEW','SECURITY_REVIEW_REQUIRED','CONDITIONAL_OPTIONAL_REVIEW')`。
2. **排除**：`NOT_FOR_ADOPTION_TRIM`、`NOT_FOR_ADOPTION_OUT_OF_SCOPE`；但先读 `feature_ids_secondary`，确认是否有 retained 子集需要拆分。
3. **混合记录**：先按 `feature_ids_primary` 与 `feature_ids_secondary` 拆分；`SPLIT_REVIEW_RETAINED_ONLY` 只审 retained 子集。
4. **安全**：`confirmed_sec_open_refs` 非空或 `security_disposition` 非 `NOT_SECURITY` 的记录，不得以“PR merge/上游已合并/功能删除”为由关闭 SEC；`SECURITY_MIGRATION_ONLY` 只做迁移/负向回归。
5. **PlantUML**：`CONDITIONAL_PLANTUML_RESEARCH_ONLY` 不是默认候选；需本地渲染/安全/bundle 结论。
6. **OPTIONAL**：`CONDITIONAL_OPTIONAL_REVIEW` 仅在启用时修复；禁用必须零路由/零资源/零网络/零客户端代码。
7. **Merged**：`upstream_bucket=MERGED_UPSTREAM` 与 `baseline_status=MERGED_UPSTREAM_NOT_BASELINE` 同时出现时，不得声称已进入产品基线。
8. **Delta 计数**：`issue_count`/`pr_count` 是含任一关联的记录数，不是 adoption 数，也不是“必须修复”数。

### 8.3 明确限制

- 本交付**不是** adoption 决策、不是 SPEC/PLAN、不是实现授权。
- 未验证运行时/浏览器/行为等价；PR `COVERED` 只证明代码/版本在树内。
- 原 `GAP`/`PARTIAL`/`UNKNOWN` 未复现；原判定保留。
- 10 Issues + 2 PRs 仍需定向核验。
- Confirmed SEC 未重新测试；全部保持 OPEN。
- P1/P2 并行输出未读取、未修改；交叉核验事项见 §9。

---

## 9. 与 P1/P2 需要交叉核验的事项

1. Owner lists 与本文件 58/15/8/1 及 D-01…D-20 是否逐项一致。
2. Feature 边界：F-53/54/56 分离、F-40/55 的 OPTIONAL 条件、F-34/F-50 删除、F-82 KEEP。
3. 共享安全行：SEC-R11-01/02/03/04/12/13/15/16 的 ID、affected features 与 OPEN 状态。
4. 删除迁移口径：F-34/F-50 fail-closed/quarantine，不得明文发布/解密。
5. PR screening 计数：Retained 172 / Shared 290 / Split 9 / Security 3 / Optional 4 / PlantUML 1 / Trim-only 13 / Out 63 / Needs 2。
6. F-35 poster、F-47 series、F-82 allPostMeta 的 KEEP 语义与共享成本。
7. OPTIONAL 的启用模式、禁用零负担与共享依赖成本。
8. 不得把 P3 的分类结论当作 #4 adoption 批准或 #5 实现批准。

---

## 10. 验证命令、证据与未验证项

### 10.1 已执行

| ID | 检查 | 结果 |
|---|---|---|
| TV-01 | 固定 Matrix v2 / Brief / ICR / Proposal SHA 回读 | PASS；四个 commit 均可解析 |
| TV-02 | Owner Decision / Scope Delta / ICR Freeze GitHub API 只读回读 | PASS；58/15/8/1、20 变化、0 UNDECIDED |
| TV-03 | 422cf31 docs-only，产品源码基线 9df2a1a | PASS |
| TV-04 | 8 个 REMOVE feature 在 9df2a1a 存在 | PASS |
| TV-05 | marked / sanitize-html / l2d-widget / sharp 消费面 | PASS；marked 仅 Memos，sanitize-html 仅 feed，l2d 仅 Live2D，sharp 保留 |
| TV-06 | allPostMeta 端点与消费面 | PASS |
| TV-07 | Bilibili/Bangumi/MAL/VNDB/guestbook 存在 | PASS |
| TV-08 | 广告与 PlantUML 存在 | PASS |
| TV-09 | 加密/受保护内容公共面 | PASS |
| TV-10 | 184/184、557/557、唯一键 | PASS |
| TV-11 | 82 Feature、58/15/8/1、20 Delta | PASS |
| TV-12 | 原始键/状态/判定/Feature 关联保留 | PASS |
| TV-13 | PlantUML 非默认采纳 | PASS |
| TV-14 | Confirmed SEC 全部登记且未关闭 | PASS |
| TV-15 | SHA256SUMS | PASS（见 `verification/sha256-check.log`） |
| TV-16 | Git diff 仅独占路径 | PASS（提交后回读） |
| TV-17 | 远端 SHA 回读 | 交付时记录于 `verification/remote-readback.txt` |

机械校验：`validate-remapping.py` 共 **28 项检查，28 PASS，0 FAIL**；`validation.json.status = P3_REVIEW_READY`。

### 10.2 未验证 / 限制

- 未执行运行时、浏览器、E2E 或行为等价验证；所有产品事实为静态 `9df2a1a` 读取。
- 未重新抓取上游全量 Issue/PR；复用冻结数据。
- 未重新测试 confirmed SEC；只登记 OPEN 与处置。
- 原 `GAP`/`PARTIAL`/`UNKNOWN` 未复现；`NEEDS_VERIFICATION` 明确保留。
- 远端 SHA 在推送后回读；本文件生成时尚未推送。
- P1/P2 并行工作树未读取/修改；交叉核验事项见 §9。

### 10.3 证据文件

| 文件 | 内容 |
|---|---|
| `upstream-issue-scope-remapping.tsv` | 184 Issues 全量 remap |
| `upstream-pr-scope-remapping.tsv` | 557 PRs 全量 remap + adoption screen |
| `upstream-scope-delta.tsv` | D-01…D-20 影响检查 |
| `shared-security-dependency-register.tsv` | 共享依赖/安全面 26 行 |
| `targeted-verification-register.tsv` | TV-01…TV-17 |
| `validation.json` | 28 项机械校验 |
| `SHA256SUMS` | 证据目录校验和 |
| `verification/` | Owner 评论回读、命令日志、SHA 校验、远端回读 |

---

## 11. 结论

P3 在最终 Owner Scope 下完成 184/184 Issues 与 557/557 PRs 的适用性重新映射：

- 58 KEEP / 15 OPTIONAL / 8 REMOVE / 1 DOC_ONLY 全部落地；
- 20 项 Proposal→Owner 变化均有逐项影响检查与记录；
- 多对多 Feature 关系、原判定、证据与唯一键保留；
- 安全与共享依赖无静默排除，confirmed SEC 全部 OPEN；
- PlantUML 非默认采纳，REMOVE 不自动否定 PR 价值，OPTIONAL 不自动关闭 Issue，merged PR 不自动进入基线；
- 10 Issues + 2 PRs 明确 `NEEDS_VERIFICATION`，其余均有明确适用性或 OUT_OF_SCOPE 理由。

**状态：P3_REVIEW_READY。** STOP，等待独立复审及 P4 Combine。未执行上游 PR adoption、Issue 关闭、上游 PR 提交、GitHub Issue/Project 更新、产品功能实现、merge 或 force push。
