# P4-E GitHub 同步建议（只读准备，本轮未执行）

- 生成时间：2026-11-30
- 依据：P4-D 统一索引与 Issue/Project 实读快照
- 状态：**PROPOSAL_ONLY — 本轮 GitHub 只读；以下任何写操作均未执行**
- 执行者：P4-E（在 P4-D 验收后）
- 证据：`issue-handoff-register.tsv`、`project-state-snapshot.tsv`、`integration-errata-register.tsv`、`github/project19-suntory.json`

## 1. Project #19 状态建议

快照来自 GraphQL `organization(login:"Skyline-Gazer").projectV2(number:19)`，共 11 个 item；本轮不改。

| 对象 | 当前 Status | 建议 | 理由 |
|---|---|---|---|
| #3 | In Review | **保持 In Review** | P4-D 只增加残余移交输入；Trim SPEC/实施与验收未完成，#3 不得关闭 |
| #4 | Todo | **保持 Todo** | 12 个定向核验未执行，38 个候选未采纳 |
| #5 | Todo | **保持 Todo** | #15 契约、#3 scope、授权均未就绪 |
| #6 | In Progress | 保持 In Progress | 资产许可/历史暴露未完成 |
| #7 | In Progress | 保持 In Progress | 49 条多归属 residual 与 19 条 SEC 的验收入口 |
| #8 | Todo | 保持 Todo | release 门未满足 |
| #9 | In Progress | 保持 In Progress；**补充 Firefly-Docs 同步范围** | 8 项 docs 义务仍未执行 |
| #15 | In Progress | 保持 In Progress | 25 个 OD 未裁决，Shared PoC/SPEC/Gate B 未批准 |
| #16–#24 | **不在 Project #19** | **ADD → Todo**（9 项） | R9 派生 Issue 已存在但未纳入 Project；优先级由 Owner 设定，P4-D 不猜 |
| #1 | In Progress | 保持 | 父路线图 |
| #2 | Done | 保持 | 已关闭 |
| 草稿 item「Research: Suntory × Firefly product feature audit & alignment (2026-11-29)」 | Todo | **Owner 决定**：保留为历史或归档 | 与 #3/#15 职责重叠；P4-E 不擅自删除 |

建议净变化：**新增 9 个 Project item（全部 Todo），0 个既有状态变更，1 个草稿 item 待 Owner 决定**。

## 2. Issue comment 建议

建议数量：7 条（#3、#4、#5、#7、#8、#9、#15）。#16–#24 先入 Project，不逐条刷评论；其责任通过 #5/#7/#22/#24 的交接说明。

### 2.1 #3（P4-D 残余移交）

```text
## P4-D residual handoff — review input (2026-11-30)

Fixed inputs read: P1 a4d32fbb, P2 b9f1d003, P3 6185a544; P4-A 07c263a9 / P4-B d95bd070 / P4-C d9bb681d.
Unified index: 112 original residuals (34 RH incl. RH-33.5, 35 SEC, 8 C, 8 OD, 9 E, 8 B, 10 G3-U) + 16 E1/E2 + 25 product ODs (8 already in residuals + 17 ICR-OD) + 39 P4 errata rows (36 unique; E-P4A-07/08/09 alias P4-E-P3-01/02/03).
Status: 106 residuals OPEN (98 OPEN_NOT_VERIFIED + 8 OPEN_SCOPE_REMOVED_NOT_VERIFIED); 6 historical text closures preserved (E1-E6, no runtime evidence); 35 SEC all OPEN; 25 OD all UNAPPROVED; 39 errata PENDING_P4_RECONCILIATION.
Still OPEN: TRIM-TODO-01..07; 10 CuteLeaf/Firefly issues + 2 PRs NOT_VERIFIED; #4 unchanged; no Project mutation.
One owner realignment proposed: SEC-R11-07 -> #7 + #22 (CDN SRI/pin is acceptance as well as packaging boundary); P4-E decides.
Report/evidence at <final SHA>. STOP at P4_D_REVIEW_READY. No GitHub write executed.
```

### 2.2 #15（架构/安全与 OD）

```text
## P4-D binding analysis — review input (2026-11-30)

P4-D indexes P2's 112 residuals and 16 E1/E2 without closure: SEC 35 OPEN, 25 OD UNAPPROVED, 8 derived records not product ODs. A/B/C binding errata (P4-E-P3-01..03, E-P4A-01..10, P4B-T01..15 + MC-01..03, P4-C-F1) stay PENDING_P4_RECONCILIATION until P4-E accepts the frozen evidence.
F-55: site-config and content-driven both remain unapproved candidates; default off, two-state acceptance and SEC-R11-02 pre-enable gate retained.
P4-E also carries 7 integration errata from the A/B/C freeze comments (E-INT-01..07), including 46 decision-gate pairs vs the older 29/27 wording.
No decision approved; no PoC/SPEC/Gate B authorization. #15 remains OPEN.
```

### 2.3 #4（上游重映射）

```text
## P4-D targeted-verification handoff (2026-11-30)

10 CuteLeaf/Firefly issues (#654/#649/#615/#581/#471/#378/#208/#131/#91/#77) and PRs #393/#25 remain NOT_VERIFIED; upstream state is not evidence of product behavior. 38 review candidates (34 GAP + 4 PARTIAL) stay provisional; adoption is not authorized.
P4-C's 1 retained direct-defect edge (#86/SEC-R11-08e) and 106 downgrades are recorded; all 35 SEC obligations unchanged. #4 remains OPEN.
```

### 2.4 #5（打包/内容契约）

```text
## P4-D residual ownership (2026-11-30)

#5 owns 29 residual references (7 SEC) and 26 OD/ICR-OD/derived records, including content/config/asset separation, diagnostics, base path, npm/pnpm parity, upgrade/rollback, migration and starter. All remain OPEN/UNAPPROVED. Consume the P4-D index; do not treat candidate contracts as approved.
```

### 2.5 #7（工程验收）

```text
## P4-D residual ownership (2026-11-30)

#7 is the acceptance owner for 49 residual references and 19 SEC records. Required: fix or removal + negative regression; absence tests are not a security PASS. No SEC is closed by scope. No PoC/browser/CWV/scanner evidence exists yet.
```

### 2.6 #8（发布）

```text
## P4-D release blockers (2026-11-30)

Release remains blocked by 10 residual references (SEC-R11-12, RH-07/11/17 and related), #6 licensing, #9 docs parity, and separate Owner approval. No tarball/publish/deploy evidence exists.
```

### 2.7 #9（Firefly-Docs 同步义务）

```text
## P4-D Firefly-Docs sync scope (2026-11-30)

#9 is the sole owner of the docs obligation. Scope indexed in firefly-docs-sync-scope.tsv:
DOCS-01 per-batch paired docs PR; DOCS-02 all supported languages; DOCS-03 R7 LLM export; DOCS-04 R8 sitemap/feed/SEO/GEO; DOCS-05 R9-R11 author/consumer/security; DOCS-06 migration/upgrade; DOCS-07 #7/#8 parity; DOCS-08 baseline drift evidence.
The docs repository was NOT modified in P4-D. Paired PRs only after the corresponding product batch is approved.
```

## 3. 不执行的写操作

以下操作在 P4-D 明确不做，留待 P4-E 取得 Owner 授权后执行：

- 创建/编辑/关闭任何 Issue 或 comment；
- 变更 Project #19 item、Status、Priority 或归档草稿 item；
- 修改 Firefly-Docs；
- 批准任何 OD/ICR-OD、AUTH、SPEC、Gate B、PoC、采纳或发布。
