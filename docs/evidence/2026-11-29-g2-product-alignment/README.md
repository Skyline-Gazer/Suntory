# G2 — 产品对齐与 Matrix v1（证据包，v1.1）

- 阶段：#3 §F G2（Baseline Manifest / Feature Inventory / 双向对齐 / 覆盖清单 / Matrix v1 / 独立复核 / 验收记录）
- 产品基线：`Skyline-Gazer/Suntory@9df2a1a`
- 文档基线：`markd3ng/Firefly-Docs@f4559e6`
- 上游基线：`CuteLeaf/Firefly@5de25c40cf3778451107dd2508e869536dac27ad`
- 记录时间：2026-11-29
- 状态：Matrix v1.1 已按独立复核意见修订，待复核者确认（verdict 见文末）

## 交付物

| 文件 | 内容 | 数据量 |
|---|---|---|
| `C-baseline-manifest.md` | 基线清单：ancestry 证明、6 个增量提交、文件级差异、上游开放项计数 | 94 个等级标签 |
| `A-code-inventory.csv` / `A-notes.md` | 代码侧功能清单：450 个配置叶键（25 导出组）+ 22 条硬编码入口 | 472 数据行 |
| `B-doc-inventory.csv` / `B-notes.md` | 文档侧声明清单：zh 38 页 / en 37 页、键与行为声明、parity 差异 | 653 数据行 / 519 去重键 |
| `D-old-matrix.csv` / `D-notes.md` | 历史矩阵对照（只作参照，不复用旧判定） | — |
| `E-feature-inventory.csv` | 82 个功能域的四态对齐表，含 `code_entry` / `doc_line` / `evidence_grade` 三列引用 | 82 数据行 |
| `E-alignment-notes.md` | 方法、12 项已确认缺陷、4 条覆盖通道、6 项残余未知、复核修订记录 R-01…R-12 | — |
| `G2-Matrix-v1.md` | Matrix v1.1：六类汇总、逐域明细、v1→v1.1 差异、MISMATCH 归因、复现命令、哈希表 | 217 行 |

## 结论摘要

- 82 个功能域：**52 MATCH / 20 MISMATCH / 10 MISSING_FROM_DOCS / 0 MISSING_FROM_CODE**。
- 六类功能数：C1 10、C2 19、C3 16、C4 14、C5 7、C6 16，合计 82；行内计数与逐域明细逐条对账。
- 文档不存在「描述了一个代码里没有的功能」的情况；缺口集中在文档侧（10 项无指南）与默认值/键路径漂移（20 项 MISMATCH）。
- 最高影响：`siteConfig.analytics.*` 文档路径在代码中不存在（G2-01）、`en/guide/deploy.md` 的 GH Pages YAML 引用 4 个无效 action（G2-02）、出厂默认值内嵌作者个人标识（G2-03）、看板娘默认路径指向 G1-E 已删除资产（G2-07）。
- G1 交付在基线上保持成立：加密派生面遮蔽、sitemap 排除、资产台账与 `public/` 实际内容一致。

## #3 §F G2 验收条件对照

| 条件 | 结果 | 证据 |
|---|---|---|
| Baseline Manifest | 完成 | `C-baseline-manifest.md` |
| Feature Inventory（代码 + 文档） | 完成 | `A-*`、`B-*` |
| 双向对齐（四态） | 完成 | `E-feature-inventory.csv` |
| 覆盖清单（4 lanes + 残余未知） | 完成 | `E-alignment-notes.md` |
| Matrix v1，总和 = 六类之和 | 完成（82 = 10+19+16+14+7+16） | `G2-Matrix-v1.md` |
| 每行可回溯到固定 SHA | 完成（`code_entry` 可打开，`doc_line` 为 `f4559e6` 行号） | 两个 CSV |
| 未核实项不冒充实测 | 完成（`evidence_grade` 逐行标注；6 项残余未知单列） | `E-feature-inventory.csv`、`E-alignment-notes.md` |
| 独立复核 | 见 §独立复核 | — |
| 验收记录 | 见 #3 评论 | — |

## 复核修订摘要（v1 → v1.1）

独立复核在第一版上指出 12 类问题，全部修订：16 行 `siteConfig.ts` 行段错误、`default` 列与代码矛盾、F-69/F-70 误判缺文档、F-75/F-81 引用不存在的 `ci.yml`、F-73 无代码锚点却判 MATCH、9 行与自身缺陷冲突的 MATCH、F-80 证据错位、38 个 MATCH 行缺文档行号、F-13/F-50 运行时面未标注、F-22/F-61/F-62 归因偏弱。逐条见 `E-alignment-notes.md`「复核后修订（v1.1）」。

## 复现

```bash
git -C qv-suntory rev-parse 9df2a1a main            # 产品基线
git -C ff-docs rev-parse f4559e6                    # 文档基线
git -C qv-suntory merge-base --is-ancestor 5de25c40cf3778451107dd2508e869536dac27ad 9df2a1a && echo ancestor
sha256sum A-code-inventory.csv B-doc-inventory.csv E-feature-inventory.csv
python3 -c "import csv,collections;rows=list(csv.DictReader(open('E-feature-inventory.csv')));print(len(rows),collections.Counter(r['state'] for r in rows))"
```

## 独立复核 verdict

- 复核者：独立复核 agent `G2ReReview`（只读，输入仅限证据包与被审 SHA；与被审实现无共享上下文）。
- 被审对象：`audit-and-analysis` 提交 `7ce35e54`（上溯 `06872900`、`624a802c`），产品 `9df2a1a`、文档 `f4559e6`。
- 第一轮：FAIL，D-01…D-11 共 11 条缺陷（行号、`default`、F-69/70、`ci.yml`、F-73、38 行缺锚点、F-13/50 运行时未标注、归因偏弱等）。
- 第二轮（`06872900` 后）：11 条全部 ADDRESSED；新增 2 条 Minor（F-70 名称过宽、章节 §7/§8 重复编号）、1 条口径张力（F-29/F-66 属 MFD 却填 `doc_line`）。
- 第三轮（`7ce35e54` 后）：上述 3 条全部 ADDRESSED，`verdict = PASS`，`round_verdict = all_addressed`，未发现计数/状态/引用矛盾（82 = 52+20+10+0；§9 差异表 60+2−9−1 = 52）。
- 复核者提示的两处未展开锚点已由实现方定点确认：`scripts/check-doc-links.mjs`（4.9K，`package.json:26-27` 注册 `check:links`/`test:links`）；`ff-docs/zh/guide/pio.md:194` = `path: "/pio/models/live2d/snow_miku/model.json"`。
- 放行结论：允许进入 G3；G2 残余风险为 6 项运行时面未验证（不宣称 PASS），以及 108 个结构性不同的文档键延后到 G3 Stream A 裁定。