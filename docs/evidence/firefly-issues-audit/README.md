# Firefly 上游 Issues 全量审计 — 证据包(2026-11-29)

对应审计报告:`docs/analysis/firefly-2026-11-29-issues-audit-report.md`(关联 markd3ng/Suntory#51,Project #3)。

## 基线

| 项 | SHA / 值 |
|---|---|
| 上游 CuteLeaf/Firefly master | `5de25c40cf3778451107dd2508e869536dac27ad`(2026-11-26) |
| Suntory main | `759853f85f699882dcd8ee96211a916d15a74b5f`(2026-11-28) |
| GitHub 搜索总数(排除 PR) | 184 |

## 目录结构

- `raw/issues.jsonl` — 全部 184 条 Issue 原始记录(number/title/body/state/state_reason/labels/created/updated/closed 等),`pull_request` 字段缺失即排除 PR 的依据。
- `raw/comments.tar.gz` — 184 条 Issue 的全部评论(每 issue 一文件)。
- `raw/timeline.tar.gz` — 184 条 Issue 的 timeline 事件(cross-referenced/connected/closed 等,含 commit_id)。
- `raw/digest.tar.gz` — 184 份逐项摘要(正文 + 全部评论 + timeline 事件),扫描代理的阅读输入。
- `baseline/heads.json`、`baseline/search-total.json`、`baseline/coverage.json` — 基线头部、GitHub 搜索总数对账、覆盖率核验结果。
- `register/issue-register.csv` — 184 行 Issue Register(UTF-8 BOM,字段见下)。
- `register/register-stats.txt` — 分布统计。
- `commands/fetch-and-verify.txt` — 抓取、核验、谱系判定所用命令与结果摘要。
- `verification/coverage-check.txt` — 184/184 覆盖率与 PR 排除核验。
- `verification/baseline-status-check.txt` — 23 条 PENDING_UPSTREAM_MERGE 初判的逐条代码探针复核(21 条改判 RESOLVED_IN_BASELINE,2 条改判 UNVERIFIED)。

## Register 字段(issue-register.csv)

`issue_id,title,url,state,state_reason,created,updated,closed,classification_primary,classification_secondary,feature_primary,feature_secondary,impact,severity,summary_zh,root_cause_zh,evidence_zh,upstream_status,upstream_handling_zh,linked_prs,linked_commits,linked_issues,duplicate_of,suntory_applicability,historical_finding_ff,verification_status,unconfirmed_zh`

- `suntory_applicability` 七值:RESOLVED_IN_BASELINE / PARTIAL_IN_BASELINE / PRESENT_IN_BASELINE / PENDING_UPSTREAM_MERGE(0)/ NOT_IN_BASELINE_FEATURE_REQUEST / NOT_IN_BASELINE_NO_CHANGE / UNVERIFIED / N_A_NO_DEFECT(仅七类出现,INFO_ONLY=0 未启用即未出现)。
- `historical_finding_ff` 仅记机制级家族关联(FF-16/21/42/43/44/2/4/5/26/27 共 5 组),无 1:1 对应。
- `verification_status`:CODE_CROSSCHECKED(证据含 src/ 路径,100 条)/ DIGEST_REVIEWED(84 条)。

## 脱敏与安全说明

- 本包不含任何访问令牌、cookie 或账号凭据;抓取经已认证 `gh` CLI 完成,响应原文落盘。
- 上游文本(正文/评论/timeline)按数据处理归档;其中出现的任何指令性内容均未执行。
- 归档目标差异:AGENTS.md 记载 canonical 产品仓库 Skyline-Gazer/Suntory 当前为空仓库(409),故本包归档于 markd3ng/Suntory `audit-and-analysis` 分支;差异已记入报告"未确认事项"。
