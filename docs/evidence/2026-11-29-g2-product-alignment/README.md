# G2 — 产品对齐与 Matrix v1（证据包）

- 阶段：#3 §F G2（Baseline Manifest / Feature Inventory / 双向对齐 / 覆盖清单 / Matrix v1 / 独立复核 / 验收记录）
- 产品基线：`Skyline-Gazer/Suntory@9df2a1a`
- 文档基线：`markd3ng/Firefly-Docs@f4559e6`
- 上游基线：`CuteLeaf/Firefly@5de25c40cf3778451107dd2508e869536dac27ad`
- 记录时间：2026-11-29
- 状态：Matrix v1 已产出，待独立复核（verdict 见文末）

## 交付物

| 文件 | 内容 | 数据量 |
|---|---|---|
| `C-baseline-manifest.md` | 基线清单：ancestry 证明、6 个增量提交、文件级差异、上游开放项计数 | 94 个等级标签 |
| `A-code-inventory.csv` / `A-notes.md` | 代码侧功能清单：450 个配置叶键 + 22 条硬编码入口 | 472 行 |
| `B-doc-inventory.csv` / `B-notes.md` | 文档侧声明清单：zh 38 页 / en 37 页，键与行为声明，parity | 653 行 / 519 去重键 |
| `D-old-matrix.csv` / `D-notes.md` | 历史矩阵对照（只作参照，不复用旧判定） | — |
| `E-feature-inventory.csv` | 81 个功能域的四态对齐表（MATCH / MISMATCH / MISSING_FROM_DOCS / MISSING_FROM_CODE） | 81 行 |
| `E-alignment-notes.md` | 对齐方法、键级覆盖、12 项已确认缺陷、4 条覆盖通道、6 项残余未知 | — |
| `G2-Matrix-v1.md` | Matrix v1：六类汇总（总和 = 各类之和）、逐域明细、MISMATCH 归因、复现命令、文件哈希 | — |

## 结论摘要

- 81 个功能域：**60 MATCH / 11 MISMATCH / 10 MISSING_FROM_DOCS / 0 MISSING_FROM_CODE**。
- 六类功能数：C1 10、C2 19、C3 16、C4 14、C5 7、C6 15，合计 81。
- 文档不存在「描述了一个代码里没有的功能」的情况；缺口集中在文档侧（10 项无指南）与默认值/键路径漂移（11 项）。
- 最高影响缺陷：`siteConfig.analytics.*` 文档路径在代码中不存在（G2-01）、`en/guide/deploy.md` 的 GH Pages YAML 引用 4 个无效 action（G2-02）、出厂默认值内嵌作者个人标识（G2-03）、看板娘默认路径指向 G1-E 已删除资产（G2-07）。
- G1 交付在基线上保持成立：加密四类派生面遮蔽、sitemap 排除、资产台账与 `public/` 实际内容一致。

## #3 §F G2 验收条件对照

| 条件 | 结果 | 证据 |
|---|---|---|
| Baseline Manifest | 完成 | `C-baseline-manifest.md` |
| Feature Inventory（代码 + 文档） | 完成 | `A-*`、`B-*` |
| 双向对齐（四态） | 完成 | `E-feature-inventory.csv` |
| 覆盖清单（4 lanes + 残余未知） | 完成 | `E-alignment-notes.md` |
| Matrix v1，总和 = 六类之和 | 完成（81 = 10+19+16+14+7+15） | `G2-Matrix-v1.md` |
| 每行可回溯到固定 SHA | 完成（`code_entry` 含 `path:line`，文档引用带 `f4559e6`） | 两个 CSV |
| 未核实项不冒充实测 | 完成（6 项残余未知单列，未标 PASS） | `E-alignment-notes.md` |
| 独立复核 | 见下 | — |
| 验收记录 | 见 #3 评论 | — |

## 复现

```bash
git -C qv-suntory rev-parse 9df2a1a main            # 产品基线
git -C ff-docs rev-parse f4559e6                    # 文档基线
git -C qv-suntory merge-base --is-ancestor 5de25c40 9df2a1a && echo ancestor
sha256sum A-code-inventory.csv B-doc-inventory.csv E-feature-inventory.csv
python3 -c "import csv,collections;rows=list(csv.DictReader(open('E-feature-inventory.csv')));print(len(rows),collections.Counter(r['state'] for r in rows))"
```

## 独立复核 verdict

（待补：复核者、固定 SHA、逐项结论、是否放行 G3。）