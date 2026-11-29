# G3 / I — 交叉审计对账（Stream A × B × C × 矩阵）

基线：`/tmp/qv-suntory` @ `9df2a1a`（产品 `main`）、`/tmp/ff-docs` @ `f4559e6`（文档站 `main`）。所有判定只读，不构建、不联网。

## 1. 总量核对

| 通道 | 输入 | 输出行 | 唯一编号 | 状态和 | 与输入一致 |
|---|---|---|---|---|---|
| A 配置叶键 | `A-code-inventory.csv` 450 条 `area=config` | `H-stream-a.csv` 450 | 450 | 428 DOCUMENTED + 22 INFERRED（3 schema 键 + 19 实例条目） | ✅ |
| B 历史 Issue | 上游 `issues.jsonl` 184（24 open / 160 closed） | `B-issues.csv` 184 | 184 | COVERED 112 + GAP 46 + PARTIAL 16 + UNKNOWN 4 + UPSTREAM_ONLY 4 + OBSOLETE 2 | ✅ |
| C 上游 PR | 上游 `prs.jsonl` 557（30 open / 527 closed） | `C-prs.csv` 557 | 557 | COVERED 374 + NOT_APPLICABLE 71 + OBSOLETE 58 + CANDIDATE 48 + PARTIAL 4 + UNKNOWN 2 | ✅ |

B/C 的 `state_issue`/`state_pr` 保留上游原始状态，不参与判定；无新增、无丢失、无重复编号。

## 2. 与历史审计的分歧（不复用旧 triage）

旧口径：Issue `BUG 73 / FEATURE_REQUEST 70 / QUESTION_SUPPORT 14 / …`；PR `MERGED_UPSTREAM 269 / SUPERSEDED 167 / REJECTED 102 / ADOPT_LATER 12 / DUPLICATE 6 / ALREADY_COVERED 1`。本轮逐条对照 `9df2a1a` 重新取证，实质性分歧：

| 方向 | 旧判定 | G3 判定 | 依据 |
|---|---|---|---|
| Issue | `RESOLVED_IN_BASELINE`（按上游是否合并） | 多条升级为代码级 COVERED（#192 `!!!` 插件已接、#608 MDX 共用管线、#654 字体 variants、#649 mediaSession、#91 复制降级） | 上游合并 ≠ Suntory 有；本轮读代码 |
| Issue | 3 条标为上游客端问题 | GAP（Suntory 未覆盖）：#711 `DynamicFeed.svelte:174` 硬编码 `timeZone:"UTC"`、#644 `PostMeta.astro:146` 标签换行、#733 `NavMenuPanel.astro:104` `max-height:60vh` + 毛玻璃 | 代码原样保留 |
| Issue | #357/#292 PARTIAL | OBSOLETE（Live2D 能力整体不存在） | G1-E 已删 `public/pio`，见 `docs/asset-provenance.md` |
| PR | MERGED_UPSTREAM 269（承认祖先关系不可用，仅 5 条 verbatim 命中） | COVERED 374（提交图 + 存活新增行定位到 `path:line`） | `(#N)`/`Merge pull request #N` 建立 PR→commit 映射 |
| PR | SUPERSEDED 167 | NOT_APPLICABLE 71 + COVERED/OBSOLETE 重新分配 | 依赖按 `pnpm-lock.yaml` 实际版本比对，不按上游是否也升过 |
| PR | REJECTED 102 | CANDIDATE 48 / PARTIAL 4 / OBSOLETE 58 | 上游关闭但缺口仍在的修复单列，不因关闭丢弃 |

## 3. 跨通道交叉发现（已按字节/行级复核）

1. **G2-02 撤回（假阳性）**：`en/guide/deploy.md:102,105,108,120,133` 五条 `uses:` 经 `od -c` 核对为有效 action（含 pnpm setup 与 pages artifact 上传），`zh/guide/deploy.md:74-95` 该段实际存在。审计终端把专名替换为随机串，导致 G2 误判。→ 矩阵 **F-72 由 MISMATCH 改判 MATCH**。
2. **F-63 改判**：`music.md` 14 键中 13 键有文档，缺 `showFloatingLyrics`（默认 `true`，`Layout.astro:573` 挂载浮动歌词），zh+en 零提及。→ **MATCH → MISMATCH**。
3. **配置键覆盖纠正**：G2「298/450、108 键结构性不同」是后缀匹配函数产物；三级证据重审后 428/450 有文档（schema 键 378/381），真实缺口 3（G3-A1/A2/A3）。
4. **B/GAP 与矩阵 MFD 的关系**：46 条 GAP 是「产品没有此能力」，矩阵四态只判「文档 vs 代码」，因此**不转换**为 `MISSING_FROM_CODE`；其中 F-46 归档页相关（`foldArticle`）已由 G3-A2 补键级锚点。
5. **C/CANDIDATE 与矩阵无关**：48 条 CANDIDATE 是「当前树仍缺的上游修复」，属产品范围决策，本轮只登记。
6. **代码缺陷候选（不入矩阵，仅登记）**：`#742` Pagefind 事件在 `search.astro:33` 派发到 `window`，而消费者在 `document` 监听（`Search.svelte:156`、`AdvancedSearch.svelte:99`）→ `/search/` 页初始化事件丢失；`#745` `scripts/new-post.js:83` frontmatter `title` 未转义；`#739` `pnpm-workspace.yaml:6` 未豁免 `@mermanjs` 0.11.0；`#741` `[...page].astro:47` 为死代码（`pagination` 只有 `postsPerPage`，注释里引用了不存在的键）。

## 4. 对矩阵的影响

v1.1 → v2 改判 14 个域（详见 Matrix §15），终态 **82 行 = 81 可判域（44 MATCH / 23 MISMATCH / 14 MISSING_FROM_DOCS / 0 MISSING_FROM_CODE）+ 1 DOC_ONLY**。B 的 184 + C 的 557 条判定作为独立登记表存在，不参与四态计数，避免把「上游未实现的需求」伪装成「文档缺陷」。

## 5. 残余未知

见 `unknowns.csv`（10 条，G3-U1…G3-U10）。核心：未构建、未联网、未在浏览器执行；`COVERED` 不等于行为等价；终端显示替换使专名比对必须字节复核。

## 6. 复现

```bash
python3 -c "import csv,collections;b=list(csv.DictReader(open('B-issues.csv')));c=list(csv.DictReader(open('C-prs.csv')));print(len(b),len({x['number'] for x in b}),collections.Counter(x['status'] for x in b));print(len(c),len({x['number'] for x in c}),collections.Counter(x['status'] for x in c))"
sed -n '102p;105p;108p;120p' /tmp/ff-docs/en/guide/deploy.md | od -c   # 专名以字节复核
python3 <同口径脚本> B 复算（脚本不入包，口径见本文件 §2）
python3 <同口径脚本> C 复算
（矩阵由同口径脚本重新生成）
```
