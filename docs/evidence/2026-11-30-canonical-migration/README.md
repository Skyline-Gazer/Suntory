# 2026-11-30 Canonical Migration — markd3ng/Suntory → Skyline-Gazer/Suntory

迁移：Matrix v1（`ab98585808da4c2bdb0f6609ef40ab9da76a72a2`）、Matrix v2 冻结（`ed769139d4cd8145c45d95013df5711a51dae592`）及其中间全部证据，从 markd3ng/Suntory `audit-and-analysis` 迁移至 Skyline-Gazer/Suntory `audit-and-analysis`。

## 迁移方式

两仓库共享 Git 历史；Skyline-Gazer/Suntory `audit-and-analysis` 的 `ab985858` 是 markd3ng/Suntory `audit-and-analysis` HEAD `ed769139` 的祖先。因此迁移 = **纯 fast-forward +10 commits**（`ab985858..ed769139`），未改写、未重放、未挑拣，源 SHA 即迁移后 SHA。

```bash
git push https://github.com/Skyline-Gazer/Suntory ed769139d4cd8145c45d95013df5711a51dae592:refs/heads/audit-and-analysis
# 输出：ab985858..ed769139  ed769139... -> audit-and-analysis（非强制，fast-forward）
```

## 冻结基线（迁移后不变）

- 基线分支：Skyline-Gazer/Suntory `audit-and-analysis` @ `ed769139d4cd8145c45d95013df5711a51dae592`（2026-11-29 Matrix v2 冻结点）
- 关联产品基线：Skyline-Gazer/Suntory `main` @ `9df2a1a1`（G3 审计的记录基线）
- 迁移 diff：52 files changed, 10025 insertions(+), 104 deletions(-)

## 迁移内容清单（52 个文件，10 个提交）

| 目录 | 文件数 | 内容分类 |
|---|---|---|
| docs/analysis | 12 | Firefly 主题分析、缺陷分类、上游跟踪 |
| docs/audits | 3 | 基线质量、功能对齐审计报告 |
| docs/evidence | 327 | 各轮审计/对账/修复的可复现证据包（含命令日志、指标、矩阵 CSV） |
| docs/plans | 1 | 统一内容契约计划（2026-11-27） |
| docs/reports | 3 | 文档治理、项目对齐、统一规划最终报告 |
| docs/specs | 1 | 统一内容架构 SPEC（2026-11-27） |

## 完整性验证（迁移前后）

| 校验 | 方法 | 结果 |
|---|---|---|
| FF 关系 | `git merge-base --is-ancestor ab985858 ed769139` | 通过（true） |
| 源→目标逐文件 SHA-256 | `git show <sha>:<file> \| sha256sum` 对全部 52 文件 | 52/52 一致（推送后从目标分支 ref 重新读出再算，mismatches=0） |
| 源仓库 HEAD | `gh api repos/markd3ng/Suntory/commits/main` | 未改动，源仓库原样保留 |
| 秘密扫描 | 迁移 diff 正则（ghp_/gho_/github_pat_/AKIA/PRIVATE KEY/sk-） | 无命中 |
| 矩阵 v2 终态计数 | Python csv.DictReader 重算 | 82 行；F-01…F-82 连续完备；MATCH 44 / MISMATCH 23 / MISSING_FROM_DOCS 14 / MISSING_FROM_CODE 0 / DOC_ONLY 1 |
| G2 盘点行数 | 同上 | A-code-inventory 472 行（450 schema 键 + 22 实例）；B-doc-inventory 653 行；B-issues 184；C-prs 557；F-doc-drift 35；unknowns 10（G3-U1…U10） |

## 源仓库处置（B8）

markd3ng/Suntory 为历史仓库，保留只读、**不归档**：其 `main` 仍为历史产品 HEAD，部分外部链接可能指向它。冻结基线以 Skyline-Gazer/Suntory `audit-and-analysis` @ `ed769139` 为唯一权威；后续引用一律使用规范仓 SHA。

## 规则与后续

- 遵循 `rules/project-rules.md` §13：工程工作文档仅存在于 `audit-and-analysis` 分支；产品分支不含本文档。
- Matrix v2 验收（STOP GATE A）前，下游 #15 研究不得开始；errata 分类与修复积压见 `docs/analysis/2026-11-30-matrix-v2-closeout-errata.md`。
