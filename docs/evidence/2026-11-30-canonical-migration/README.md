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
- 迁移 diff：**52 个变更文件 = 51 新增（A）+ 1 修改（M：`docs/specs/2026-11-27-unified-content-architecture-spec.md`）**，10025 insertions(+), 104 deletions(-)。
- 目标 `docs/` 全量清单（迁移完成后）：**347 个文件 = 296 个迁移前已存在 + 51 个本次迁移新增**。下表为该 347 文件的目标态分布，不是迁移 diff 本身。

## 目标 `docs/` 清单分布（347 个文件）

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
| G2 盘点行数 | 同上 | A-code-inventory 472 行 = **450 条配置叶条目**（`config_path` 落在 `src/config/` 下）+ 22 条其他行；450 条叶条目 = **381 个 schema 键 + 69 个实例条目**。文档覆盖 428/450（schema 378/381 + 实例 50/69），推断补充 22（schema 3 + 实例 19），真实缺口 3（G3-A1/A2/A3）。其余：B-doc-inventory 653 行；B-issues 184；C-prs 557；F-doc-drift 35；unknowns 10（G3-U1…U10） |

## 源仓库处置（B8，C3 修正：归档就绪评估）

markd3ng/Suntory 为历史仓库，**归档就绪（archive-ready），等待 Owner 逐项验证本修正轮后自行归档**；本轮不改归档状态。依据：

- 全部实质性研究/证据内容已迁移且逐文件 SHA-256 复核一致；冻结基线以 Skyline-Gazer/Suntory `audit-and-analysis` @ `ed769139` 为唯一权威，后续引用一律使用规范仓 SHA。
- 残余依赖已量化：`github.com/markd3ng` 出现 **16,107 次 / 73 个文件**，其中绝大多数位于冻结的 gate-*.log 命令日志（当时执行环境的出处记录）。这些是**引文而非活依赖**——日志内容已随文件迁移，不再依赖对旧仓库的实时抓取；GitHub 对归档仓库仍保留只读浏览，链接继续可访问。
- 非 log 的 `Firefly-Docs` / `markd3ng` 引用为审计叙事中的出处引用（如 issues 审计基线），同样按「历史出处链接」对待，待规范替换物核实后再统一更新（见 `docs/analysis/2026-11-30-matrix-v2-closeout-errata.md` 治理条款）。
- 归档动作由 Owner 执行；本轮、后续修正轮与下游 issue 均不得归档或删除任何仓库。

## 规则与后续

- 遵循 `rules/project-rules.md` §13：工程工作文档仅存在于 `audit-and-analysis` 分支；产品分支不含本文档。
- Matrix v2 验收（STOP GATE A）前，下游 #15 研究不得开始；errata 分类与修复积压见 `docs/analysis/2026-11-30-matrix-v2-closeout-errata.md`。
