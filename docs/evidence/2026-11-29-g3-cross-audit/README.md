# G3 交叉审计证据包（2026-11-29）

固定点：产品 `Skyline-Gazer/Suntory@9df2a1a`（`main`，G1 冻结；上游 `CuteLeaf/Firefly@5de25c40cf3778451107dd2508e869536dac27ad` 的祖先，ahead 6 / behind 0）；文档站 `markd3ng/Firefly-Docs@f4559e6`（`main`）。全程只读：未构建、未联网、未修改任何产品文件。

## 内容

| 文件 | 行 | 作用 |
|---|---|---|
| `H-stream-a.csv` | 450 | 配置叶键全量重审（`config_path,key,default,domain_id,tier,doc_anchor,status,note,class`） |
| `A-stream-notes.md` | — | Stream A 方法、3 项真实缺口、对 G2「108 结构性不同」的纠正 |
| `B-issues.csv` | 184 | 上游 184 个 Issue 在当前树的现状（`number,title,cluster,state_issue,status,evidence,note`） |
| `B-issue-notes.md` | — | Stream B 分布、与旧审计的分歧、代表 GAP |
| `C-prs.csv` | 557 | 上游 557 个 PR 在当前树的现状（`number,title,cluster,state_pr,status,evidence,note`） |
| `C-pr-notes.md` | — | Stream C 分布、与旧审计的分歧、48 个 CANDIDATE |
| `I-reconciliation.md` | — | A×B×C×矩阵 对账、跨通道发现、复现命令 |
| `unknowns.csv` | 10 | 残余未知登记（G3-U1…G3-U10） |
| `D-doc-vs-code.csv` | 133 | 文档声明 × 代码入口的线索表 |
| `v2/E-feature-inventory.csv` | 82 | 功能域 × 文档 × 代码 逐行证据 |
| `v2/F-doc-drift.csv` | 35 | 默认值/路径/键存在性漂移明细 |
| `v2/G3-Matrix-v2.md` | — | **Matrix v2**：82 行 = 81 可判域（44 MATCH / 23 MISMATCH / 14 MISSING_FROM_DOCS / 0 MISSING_FROM_CODE）+ 1 DOC_ONLY |
| `ACCEPTANCE-matrix-v2.md` | — | 验收记录（含评审结论） |

## 结论

- 14 个域改判（v1 52/20/10 → v2 44/23/14；完整清单见 Matrix §15）：8 个默认值/键存在性漂移改判 `MISMATCH`（F-05 F-17 F-23 F-24 F-25 F-33 F-39 F-63）；4 个改记 `MISSING_FROM_DOCS`（F-65 正文灯箱、F-75 CI、F-76 测试、F-81 双仓同步）；F-72 回 `MATCH`（G2-02 为审计终端标识符替换造成的假阳性，已字节级复核）；F-73 移出四态为 `DOC_ONLY`。F-50 复核维持 `MATCH`（文档 240 = 代码 240，320 属 `siteConfig.postListLayout.grid.columnWidth`）；F-61/F-62 状态不变，仅修正锚点。
- 配置键口径纠正：G2 的 298/450（66.2%）与「108 键结构性不同」是后缀精确匹配的函数产物；按「所属配置页表行/路径 / 正文 / 示例」分级重审后 428/450 有文档（schema 键 378/381 = 99.2%），真实缺口 3 项（`showFloatingLyrics`、`foldArticle`、`licenseConfig.icon`）。
- 历史数据只作现状登记，不改四态：184 Issue（COVERED 112 / GAP 46 / PARTIAL 16 / UNKNOWN 4 / UPSTREAM_ONLY 4 / OBSOLETE 2）、557 PR（COVERED 374 / NOT_APPLICABLE 71 / OBSOLETE 58 / CANDIDATE 48 / PARTIAL 4 / UNKNOWN 2）。

## 边界

不宣称 PASS 的 10 项残余未知见 `unknowns.csv`；未执行构建与浏览器运行；`COVERED` 只证明代码/版本在树内，不等于行为等价；本包不包含产品裁剪、PR 采纳、内容分仓或 npm 打包决策。

## 复现

见 `I-reconciliation.md` §6。矩阵由 `/tmp/g3/gen_matrix_v2.py` 从 `v2/E-feature-inventory.csv` 生成；B/C 由 `gen_b.py`/`gen.py` 从 `raw/*.jsonl` 复算。