## G3 交叉审计 — 验收记录（Matrix v2）

固定点：产品 `Skyline-Gazer/Suntory@9df2a1a`（`main`，G1 冻结）、文档站 `markd3ng/Firefly-Docs@f4559e6`（`main`）、上游 `CuteLeaf/Firefly@5de25c40cf3778451107dd2508e869536dac27ad`（`9df2a1a` 祖先，ahead 6 / behind 0）。全程只读：未构建除既有证据外的产物、未联网、未修改产品文件。

审计文档位于 `markd3ng/Suntory@audit-and-analysis` 的 `docs/evidence/2026-11-29-g3-cross-audit/`。

### 1. 三条通道与口径

| 通道 | 输入 | 方法 | 输出 |
|---|---|---|---|
| A 配置叶键 | `A-code-inventory.csv` 中 450 条 `area=config` | 锚点分级：锚点页必须声明 `` `src/config/<file>.ts` ``；完整键 > 父键与同页共现 > 仅末段词；权重 `DOC_PATH` 0.9 / `DOC_FIELD` 0.6 / `DOC_EXAMPLE` 0.3；`class` 区分 schema 键与实例数据 | 450 行 |
| B 历史 Issue | 上游 184（24 open / 160 closed） | 判据为「该 Issue 描述的事实在 `9df2a1a` 是否存在」，逐条 grep 代码；不继承旧 triage | 184 行 |
| C 上游 PR | 上游 557（30 open / 527 closed） | 提交图建立 PR→commit 映射 + 该 PR 新增行在当前树的存活率；依赖按 `pnpm-lock.yaml` 实际版本比对；锚点必须属于该 PR 自己改过的文件；`merged_at=null` 不记 `COVERED` | 557 行 |

三个通道的行数、唯一编号、状态和均闭合（450 / 184 / 557），无丢失无重复。A 通道 450 行 = 381 个 schema 键 + 69 条实例数据；schema 键 378 有文档（360 `DOC_PATH` + 18 `DOC_FIELD`），3 个无文档（见 §5）；实例数据 50 条有文档、19 条无。

### 2. 结果

**Matrix v2：82 行 = 81 个可判功能域 + 1 行 `DOC_ONLY`（F-73，文档有代码无）。四态：44 `MATCH` / 23 `MISMATCH` / 14 `MISSING_FROM_DOCS` / 0 `MISSING_FROM_CODE`。**

| # | 类别 | 域 | MATCH | MISMATCH | MFD | MFC |
|---|---|---|---|---|---|---|
| C1 | 站点与全局配置 | 10 | 7 | 2 | 1 | 0 |
| C2 | 布局、导航与外观 | 19 | 11 | 6 | 2 | 0 |
| C3 | 内容、文章与 Markdown | 16 | 11 | 5 | 0 | 0 |
| C4 | 页面模块 | 14 | 6 | 4 | 4 | 0 |
| C5 | 媒体、特效与看板娘 | 7 | 1 | 4 | 2 | 0 |
| C6 | 输出、集成与工程 | 15 | 8 | 2 | 5 | 0 |
| **合计** | | **81** | **44** | **23** | **14** | **0** |

（C6 另有 `DOC_ONLY` 1 行，见 `F-73`；82 = 81 + 1。）

历史数据只作现状登记，**不改四态**：

- Issue：`COVERED` 112 / `GAP` 46 / `PARTIAL` 16 / `UNKNOWN` 4 / `UPSTREAM_ONLY` 4 / `OBSOLETE` 2 = 184
- PR：`COVERED` 374 / `NOT_APPLICABLE` 71 / `OBSOLETE` 58 / `CANDIDATE` 48 / `PARTIAL` 4 / `UNKNOWN` 2 = 557

`GAP`/`CANDIDATE` 是「产品没有此能力」，四态只判「文档 vs 代码」，因此不折算成 `MISSING_FROM_CODE`——否则会把上游未实现的需求伪装成文档缺陷。

### 3. v1.1 → v2 改判（完整清单见 Matrix §15）

| 域 | v1.1 | v2 | 证据 |
|---|---|---|---|
| F-05 | `MATCH` | `MISMATCH` | `display-settings.md:53` `wallpaperModeSwitchable` 文档 `false`，代码 `true` |
| F-39 | `MATCH` | `MISMATCH` | `mermaid.md:11-12` 主题文档 `editor-light`/`editor-dark`，代码均为 `editor`（`mermaidConfig.ts:16,22`） |
| F-23 | `MATCH` | `MISMATCH` | `wallpaper.md:71` `playerEnable` 文档 `false`，代码 `true` |
| F-24 | `MATCH` | `MISMATCH` | `wallpaper.md:170` `carousel.transitionEffect` 文档 `fade`，代码 `zoom` |
| F-25 | `MATCH` | `MISMATCH` | `wallpaper.md:117` `homeText.titleSize` 3.8rem→4.5rem；`:218` 渐变高度、`:245`/`:280` 导航栏 blur、`:315` 卡片透明度同类漂移 |
| F-33 | `MATCH` | `MISMATCH` | `cover-image.md:14` `enableInPostOverlay` 文档 `true`、代码 `false`；`:18` 的 `randomCoverImage.fallback` 在代码中不存在 |
| F-50 | `MATCH` | `MATCH`（维持；评审 2 轮撤回拟改判） | `gallery.md:94` 240 = `galleryConfig.ts:41` 240；320 属 `siteConfig.postListLayout.grid.columnWidth`，非同一对象 |
| F-63 | `MATCH` | `MISMATCH` | `music.md` 14 键中 13 键有文档，缺默认开启的 `showFloatingLyrics`；`mode`/`showLyrics` 默认值漂移 |
| F-73 | `MATCH` | `DOC_ONLY` | 升级与迁移指引只有文档，无代码轴；不计入四态 |
| F-75 / F-76 / F-81 | `MISMATCH` | `MISSING_FROM_DOCS` | 文档根本没写 CI / 测试 / 双仓同步，属覆盖缺失而非事实冲突；严重度低 |
| F-22 / F-59 | `MISMATCH` | `MISMATCH`（证据重写） | 真实缺陷是示例资产不在仓库（`ad.md:53` `assets/images/cover.avif`）+ G1-E 后字段留空；F-22 不再称 `padding.*`/`expireDate` 缺失（类型层与组件层均已实现） |
| F-61 / F-62 | `MISMATCH` | `MISMATCH`（锚点修正） | F-61 锚 `pio.md:113`（`primaryColor` 文档 rgba vs 代码 CSS 变量）；F-62 锚 `pio.md:160`（`/pio/models/spine/…` 随 `public/pio` 删除） |
| F-65 | `MISMATCH` | `MISSING_FROM_DOCS` | 证据是「`writing.md` 没写正文灯箱」，按 §1 规则 2 归覆盖缺失 |

### 4. 勘误：撤回 G2-02（本审计自身假阳性）

G2 记录 G2-02「`en/guide/deploy.md` 引用 4 个无效 action 名，且 zh 缺该段」，据此把 F-72 判为 `MISMATCH`。G3 用 `od -c` 对字节级内容复核：

- 该段 5 条 `uses:` 中 4 条是公开 action（第三方页面部署、pnpm 安装、Node 安装、Pages 产物上传），SHA/版本注释齐全；屏幕上的异常短名来自**审计终端对标识符的显示替换**，仓库内容本身无误。
- `zh/guide/deploy.md` 对应段落存在：标题 + 3 条步骤式说明，未给 YAML 示例——与 en 的 YAML 形态不同，但不构成「缺失」。

结论：G2-02 撤回，F-72 改判 `MATCH`，并在 Matrix 中记为「en 5 条 `uses:`（4 条公开 action）/ zh 标题加 3 步说明无 YAML」。这条是我们自己的误判，按「勘误优先于静默修正」记录在此，不修改 G2 的历史记录。此后所有涉及专名（action、域名、包名）的比对一律以字节或 SHA 复核。

### 5. 配置键口径纠正

G2 记录的「298/450（66.2%）有文档、108 键结构性不同」是**后缀精确匹配函数**的产物：`postListLayout.meta.tagCount` 这类带前缀的文档写法被前导 `.` 排除。改用分级锚点（锚点页必须声明 `` `src/config/<file>.ts` ``）重审后：**schema 键 378/381（99.2%）有文档，真实缺口 3 项**：

- `musicConfig.showFloatingLyrics`（默认 `true`，`Layout.astro` 按此挂载浮动歌词）→ 已体现为 F-63 改判（13/14 键有文档）。
- `siteConfig.foldArticle`（默认 `true`，`ArchivePanel.astro` 使用）→ 归档页整体无文档（F-46 为 `MISSING_FROM_DOCS`），本次补键级锚点，不改变状态。
- `licenseConfig.icon`（默认 `""`，许可证徽标图标）→ `license.md` 表只列 `name`/`url`；原匹配命中的 `announcement.md:15` 是 `announcementConfig.icon`，属同名词误命中，已剔除。

分档（450 行合计）：401 `DOC_PATH`（所属配置页的表行/路径，含 69 条实例中的 41 条）/ 18 `DOC_FIELD`（键名只出现在别的配置页——全部 18 条是 `analyticsConfig.ts` 键写进了 `site.md` 的 `siteConfig` 页，归属错页记 F-71）/ 9 `DOC_EXAMPLE` / 22 `NONE`。schema 层 378 = 360 表行 + 18 正文。

69 条实例数据（`albums[...]`、`menus.items[...]` 等）单列统计：50 条有文档（父字段或示例覆盖），19 条无（含 4 条动态侧栏组件条目）。

### 6. 跨通道发现的代码缺陷候选（登记，不修）

这些不属于「文档 vs 代码」四态，只在 `I-reconciliation.md` 与 `C-prs.csv` 登记，是否修属产品范围决策：

- `/search/` 页 Pagefind 初始化事件丢失：`src/pages/search.astro:33` 派发到 `window`，消费者 `Search.svelte:156`、`AdvancedSearch.svelte:99` 监听 `document`。
- `scripts/new-post.js:83`：frontmatter `title` 未加引号转义，标题含 `:`/`"` 时生成损坏的 frontmatter。
- `pnpm-workspace.yaml:6`：`minimumReleaseAgeExclude` 未列入 `@mermanjs`（`package.json:51-52` 为 0.11.0）。
- `src/pages/[...page].astro:47`：`responsive` 是死代码（`pagination` 只有 `postsPerPage`，注释引用了不存在的键）。
- 移动端导航抽屉 `NavMenuPanel.astro:104` 的 `max-height:60vh` 布局动画 + 毛玻璃层未改（#733）。
- `DynamicFeed.svelte:174` 硬编码 `timeZone:"UTC"`，与侧栏时间不一致（#711）。

### 7. 残余未知（不宣称 PASS）

10 条登记于 `unknowns.csv`：未构建或未联网（Pagefind 索引、加密相册浏览器解密、分析脚本注入、#739 安装拦截）；历史判定全为静态结论（46 条 `GAP`、16 条 Issue `PARTIAL` 未复现；#615/#471/#208/#131 与 #25/#393 共 6 条 `UNKNOWN`）；PR `COVERED` 374 条只证明代码/版本在树内，不等于行为等价；实例数据 19 条无文档；另有审计终端显示替换这一方法论风险。

### 8. 独立复核

独立评审共 4 轮，每轮都在冻结快照上按 §1 口径重算，缺陷全部闭环：

| 轮次 | 结论 | 缺陷 | 处置 |
|---|---|---|---|
| 1 | FAIL | D1–D13 | 锚点重扫、F-63 键数、F-73 出表、MFD 证据等级统一等；见 Matrix §15.2 |
| 2 | FAIL | R2-D1–R2-D12 | F-50 撤回、F-65 改 MFD、F-22/F-61/F-62 锚点重写等；见 Matrix §15.3 |
| 3 | FAIL | 8 中 3 低（F-31 锚到空行、320 归属键错、F-67 默认值错、F-54 漂移未入表、§15 算式、R2-D6 计数、CANDIDATE 47、#733「可复现」、uses 4→5、§17 路径、验收文件缺位） | 全部修正：F-31→`site.md:245`；320→`postListLayout.grid.columnWidth`；F-67→`full`（`siteConfig.ts:357`）；漂移表 32→35；§15 三行写出增减算式；R2-D6 改 41；CANDIDATE 48；#733 改「本次未复现」；uses 5 条；§17/§14 加包根相对路径；验收记录入包；见 Matrix §15.4 |
| 4 | **PASS** | 0 高 / 0 中 / 7 低（D1–D7） | 11 项全部 ADDRESSED；D1 代码行段、D3「逐条」措辞、D5 4 行 `docs_page`、D6 复现脚本路径、D7 调试残留已修；D2 即本轮结论回填；D4（`pages.vndb`/`pages.mal` 默认值漂移未入 F 表）作为已知残余保留，状态不受影响 |

第 4 轮评审在冻结包上重算：`检查项 72`，82 行状态 44/23/14/0（+1 `DOC_ONLY`）、漂移 35 行、哈希 §14 8/8 与 §17 11/11 全部复算一致、82 个文档锚点与全部代码路径均在界内、B 184/C 557 分项闭合。评审独立复算的代码字面量包括 `site.md:245,253,277,278,283,302,303,305,321`、`bangumi.md:44,45,47,48`、`siteConfig.ts:31,33,35,84,211,221,277,279,295,315,317,357`、`mermaidConfig.ts:16,22`、`galleryConfig.ts:41`。遗留 7 条均为低（不改变任何一行状态或计数）：D1 `displaySettingsConfig.ts` 行段越界→改 `24-71`；D2 本轮表格占位→已回填；D3 §10「逐条见 §15.1」高估覆盖（17 个漂移域中 13 个在 §15.1，F-03/F-11/F-55/F-56 在 E 表与 `D-doc-vs-code.csv`）→已改写；D4 `pages.vndb`/`pages.mal` 文档 `true` vs 代码 `false` 未登记为默认值漂移→登记为已知残余（F-54…56 行内已含同名冲突，状态已判 MISMATCH）；D5 F-09/F-11/F-15/F-78 `docs_page` 与锚点页不一致→已对齐；D6 §13 复现块路径未带 `v2/`→已修正；D7 `B-issue-notes.md` 首行调试残留→已删除。

### 9. 非目标（本轮不做）

产品裁剪、上游 PR 采纳、内容分仓、npm 打包、加密范围变更（不删除加密、不采纳上游 #738）。Matrix v2 是本轮交付终点。