# E-alignment-notes — G2 双向对齐（基线产品 `9df2a1a` / 文档 `f4559e6`）

## 状态定义（四态）

| 状态 | 含义 |
|---|---|
| `MATCH` | 文档声明与代码实现一致（键名、默认值或行为三选一可逐条追溯） |
| `MISMATCH` | 文档与代码都存在，但键路径、默认值或声明的行为不一致 |
| `MISSING_FROM_DOCS` | 代码已实现且有用户可见入口，文档无对应说明 |
| `MISSING_FROM_CODE` | 文档描述的功能在代码中不存在（本轮 = 0） |

证据等级沿用 #3 定义：`VERIFIED_STATIC`（固定 SHA 的文件内容）、`VERIFIED_RUNTIME`（本轮仅 G1-D/G1-E 的构建与产物检查）、`INFERRED`（文档独有声明待运行时核验）、`NOT_VERIFIED`。

## 汇总

| 类别 | 特征数 | MATCH | MISMATCH | MISSING_FROM_DOCS | MISSING_FROM_CODE |
|---|---|---|---|---|---|
| C1 站点与全局配置 | 10 | 8 | 1 | 1 | 0 |
| C2 布局、导航与外观 | 19 | 15 | 2 | 2 | 0 |
| C3 内容、文章与 Markdown | 16 | 13 | 3 | 0 | 0 |
| C4 页面模块 | 14 | 6 | 4 | 4 | 0 |
| C5 媒体、特效与看板娘 | 7 | 2 | 4 | 1 | 0 |
| C6 输出、集成与工程 | 16 | 8 | 6 | 2 | 0 |
| **合计** | **82** | **52** | **20** | **10** | **0** |

逐行证据见 `E-feature-inventory.csv`：`code_entry` 为 `path:line`（整文件即功能单元时给 `path` 或文件内区间），`doc_line` 为 `ff-docs@f4559e6` 的 `zh/guide/<页>:行`（`en` 同页镜像，已知差异仅在 F-69 的 259 行），`evidence_grade` 逐行给出等级。全部引用可在固定 SHA 直接打开。

## 键级覆盖（配置叶键 → 文档）

- 代码配置叶键：**450**（`A-code-inventory.csv`）。
- 文档唯一配置键引用：**519**（`B-doc-inventory.csv`，zh 去重）；纯行为声明 70 行。
- 叶键被文档直接命中的原始比例：**298/450 = 66.2%**（后缀匹配，`VERIFIED_STATIC`，机械统计）。
- 该比例低估真实覆盖：`navBarConfig.ts`（62 键）在文档中以 `LinkPresets.Home` 形式书写、`sidebarConfig.ts`（47 键）以 `type: "profile"` 组件数组书写、`galleryConfig.ts`（5 键）以 `albums[]` 字段书写，命名结构不同导致 108 个键无法后缀匹配。扣除这三组后，未匹配约 44 个键，但其中仍混有真实缺口与写法差异，须在 G3 Stream A 逐行裁决；本轮不给出修正后的百分比。
- 文档键数最多的页：`site.md` 105 键（18.0%）、`pio.md` 46、`wallpaper.md` 35。

## 已确认缺陷（G2 发现，按影响排序）

| ID | 缺陷 | 证据 | 等级 |
|---|---|---|---|
| G2-01 | `siteConfig.analytics.*` 的文档路径不存在：代码把分析配置独立为 `src/config/analyticsConfig.ts`，`siteConfig` 无 `analytics` 键；照文档改 `siteConfig.ts` 会静默失效 | `ff-docs@f4559e6:zh/guide/site.md:325-380`；`9df2a1a:src/config/analyticsConfig.ts`；`grep analytics src/config/siteConfig.ts` 无结果 | `VERIFIED_STATIC` |
| G2-02 | `en/guide/deploy.md` 的 GitHub Pages workflow 引用 4 个不存在的 action：`actions/checkout@v4`、`pnpm/action-setup@v4`、`actions/setup-node@v4`、`actions/upload-pages-artifact@v3`；`zh` 页缺该 YAML。照抄必失败 | `ff-docs@f4559e6:en/guide/deploy.md:102,105,108,120`（`grep -c` 对四条各命中 1） | `VERIFIED_STATIC` |
| G2-03 | 出厂默认值内嵌作者个人标识：`vndb.userId`、`mal.username`、`mal.clientId`（且字面量含前导制表符）、`bangumi.userId`；文档默认列均为空 | `9df2a1a:src/config/siteConfig.ts:271,295,315,317`；`zh/guide/site.md:300,315`；`zh/guide/myanimelist.md:58-59` | `VERIFIED_STATIC` |
| G2-04 | Bangumi 默认 API 域名漂移：代码 `https://api.bangumi.pro`，文档 `https://api.bangumi.one`（`subjectBaseUrl` 同） | `9df2a1a:src/config/siteConfig.ts:277,279`；`zh/guide/site.md:300-302` | `VERIFIED_STATIC` |
| G2-05 | 默认值漂移（10 项）：`card.border` false/true、`navbar.title` "Firefly Blog"/"Firefly"、`navbar.navbarMode` dynamic/fixed、`postListLayout.tagsPosition` bottom/meta、`meta.tagCount` 3/1、`meta.showWords` 与 `showReadingTime` false/true、`post.generateOgImages` true/false、`pluginLanguageBadge.enable` true/false、`imageOptimization.noReferrerDomains` 4 域名/[] | 见 `E-feature-inventory.csv` 对应行；逐键比对脚本输出 20 条精确键命中中的 10 条真实漂移（其余为「见下方」「默认官方 API」等非字面默认） | `VERIFIED_STATIC` |
| G2-06 | NSFW 策略漂移（3 项）：`bangumi.nsfw` hide/off、`vndb.nsfw` hide/blur、`mal.nsfw` hide/off | `siteConfig.ts:289,309,325`；`site.md:305,321`；`myanimelist.md:63` | `VERIFIED_STATIC` |
| G2-07 | 看板娘默认路径指向已删除资产：`spineModelConfig.model.path=/pio/models/spine/firefly/1310.json`、`live2dWidgetConfig.model[0].path=/pio/models/live2d/snow_miku/model.json`；`public/pio/` 已在 G1-E 移除，文档示例仍用同一路径 | `pioConfig.ts:11,93`；`zh/guide/pio.md:23,82,163,194`；G1-E 资产台账 | `VERIFIED_STATIC` |
| G2-08 | G1-E 清空广告位与收款码后文档未同步：`ad.md` 仍写「配置图片与链接」，`sponsor.md` 仍写收款码路径 | `sidebarConfig.ts:189`、`sponsorConfig.ts` vs `zh/guide/ad.md`、`zh/guide/sponsor.md` | `VERIFIED_STATIC` |
| G2-09 | `pages.bangumi` 默认值文档自相矛盾（site.md `true` / bangumi.md `false`）；代码为 `false` | `zh/guide/site.md`#页面开关、`zh/guide/bangumi.md`#配置参考、`siteConfig.ts:31` | `VERIFIED_STATIC` |
| G2-10 | 代码独有功能缺文档（10 项）：404、归档、分类/标签/系列聚合、留言板、关于页、设置持久化/主题色注入、Swup 过渡、入场动画、`/api/allPostMeta.json`、仓库许可与上游署名 | `E-feature-inventory.csv` 中 `MISSING_FROM_DOCS` 行 | `VERIFIED_STATIC` |
| G2-11 | 文档站品牌仍为上游：99 处 `Firefly`、0 处 `Suntory`；`.vitepress/config.ts` 元信息/页脚/edit 链接/统计 ID 全为上游；截图与示例外链为上游站点 | `B-notes.md` §d.2 S-1…S-9 | `VERIFIED_STATIC` |
| G2-12 | 文档缺工程入口说明：Playwright 仅 `testMatch` 两项、`check:links`/`test:links` 脚本、CI job 拓扑、离线图标表 `icons-data.json` 均无指南页说明 | `playwright.config.ts:7-9`、`package.json` scripts、`src/constants/icons-data.json` | `VERIFIED_STATIC` |

## 已核销（G1 交付保持成立）

- 加密文章的四条派生面（列表卡片、RSS/Atom、OG、llms.txt/API）均已遮蔽，`site.md`/`password.md` 与代码一致 → F-34/F-36/F-67 `MATCH`。
- sitemap 排除加密页与受保护相册：`password.md:51` 的声明与 `hideEncryptedFromSitemap()` 一致；`robots.txt` 存在但无文档 → F-68 `MATCH`（文档仅覆盖 sitemap 一半）。
- 资产移除后 `docs/asset-provenance.md` 台账与 `public/` 实际内容一致；文档侧 `pio.md:5` 已声明不再内置模型。

## 覆盖通道（4 lanes）

| Lane | 范围 | 覆盖 | 方法 | 残余未知 |
|---|---|---|---|---|
| L1 代码配置 | 24 个 `.ts`、25 个导出对象、450 叶键 | 450/450 枚举 | 静态解析 + 字面量默认值 | 函数/变量拼装的派生默认值；Zod 运行时拒绝路径 |
| L2 代码硬编码功能 | 路由 25 页 + 7 端点 + 加密/遮蔽/CI/测试/图标/持久化 | 22 行 | 目录枚举 + 入口文件核对 | 组件内部运行时分支（如 Fancybox 在正文中的挂载点）未逐页验证 |
| L3 文档声明 | zh 38 页 / en 37 页、653 行、519 去重键、70 行为声明 | 全量抽取，锚点 0 失效 | 表格与正文解析 | 文档独有声明（`INFERRED`）需运行时确认；en 与 zh 的差异仅在 4 处 |
| L4 历史对照 | 旧矩阵行数（`D-old-matrix.csv`）、上游 24 open Issue / 30 open PR | 仅作参照 | 固定 SHA 对照 | 历史 issue/PR 全量语义归因留待 G3 Streams B/C |

## 残余未知（本轮不宣称 PASS）

1. 外部数据源在无凭证时的失败形态（Bilibili / Bangumi / VNDB / MAL / Meting / 5 种评论系统）——未发起真实请求。
2. Pagefind 搜索索引产物与 `/search/` 的运行时行为——未运行构建后的浏览器验证。
3. 加密相册在浏览器中的解密与灯箱组合——G1-D 只验证了产物层遮蔽。
4. `analyticsConfig` 四家脚本在启用后的实际注入顺序与 Swup 重跑行为。
5. 文档独有声明中无法由静态代码判定的部分（构建耗时、平台限制、UI 截图）——保持 `INFERRED`。
6. 上游 24 个 open Issue 与 30 个 open PR 是否已被 Suntory 现状覆盖——G3 处理。
## 复核后修订（v1.1，2026-11-29）

独立复核（固定 SHA 重推）发现下列问题，已逐项修订并重算：

| # | 复核发现 | 修订 |
|---|---|---|
| R-01 | 16 行 `code_entry` 指向 `siteConfig.ts` 无关行段（F-01/02/03/04/07/09/11/30/31/32/36/37/53/54/55/56） | 按 `9df2a1a` 实际行段重写（navbar 103-132、themeColor 68-74、pageWidth/card 76-87、siteStartDate 134-139、postListLayout 160-217、pagination 219-223、post 226-260、bilibili 262-266、bangumi 268-290、vndb 292-310、mal 312-326、imageOptimization 328-350、lang 361） |
| R-02 | `default` 列与代码真值矛盾：F-02 写 `hue 10/auto`（实为 165/system），F-53…F-56 写「空」（实为非空演示值） | 按代码字面量重填，并把内嵌作者标识在 F-54/55/56 显式标为 G2-03 |
| R-03 | F-69 `llms.txt` 判 `MISSING_FROM_DOCS` 不成立 | `site.md:266`（en `:259`）已说明生成内容 → 改判 `MATCH` |
| R-04 | F-70 整域判缺文档过宽 | 拆分为 F-70 `/api/dynamic.json`（`MATCH`，`dynamic.md:53,69,105-106`）与 F-82 `/api/allPostMeta.json`（`MISSING_FROM_DOCS`） |
| R-05 | F-75/F-81 引用不存在的 `.github/workflows/ci.yml` | 改为实际存在的 `build.yml`/`biome.yml`/`deploy.yml` |
| R-06 | F-68 `code_entry` 非 `path:line` | 改为 `astro.config.mjs:78-131,354` |
| R-07 | F-73 无代码锚点却判 `MATCH` | 保留 `MATCH` 但等级降为 `INFERRED`，并在 `evidence` 说明「仅基于文档自洽」 |
| R-08 | 与自身缺陷冲突的 `MATCH`：F-03（card.border）、F-11（navbar.title/navbarMode）、F-30（tagsPosition/tagCount/showWords/showReadingTime）、F-36（generateOgImages）、F-38（pluginLanguageBadge）、F-54/55/56（G2-03/04/06/09）、F-64（noReferrerDomains） | 全部改判 `MISMATCH`，逐行写入对应缺陷编号 |
| R-09 | F-80「许可证与上游署名」把文章许可证文档当仓库许可证证据 | 改判 `MISSING_FROM_DOCS`（用户指南 `license.md` 讲的是 `licenseConfig`，即 F-43） |
| R-10 | 38 个 `MATCH` 行 `evidence` 只有文件名 | 新增 `doc_line` 与 `evidence_grade` 两列，全量补行号锚点；无文档行仅有代码的 11 行显式留空并在 `evidence` 说明 |
| R-11 | 残余未知 #2/#3 覆盖的 F-13/F-50 仍判 `MATCH` | `evidence_grade` 注明「配置层 `VERIFIED_STATIC`；运行时 `NOT_VERIFIED`」，`MATCH` 仅限配置与文档一致 |
| R-12 | F-22/F-61/F-62 归因写成「文档-代码不一致」偏弱 | 归因改为默认值未同步（F-22）与资产已删（F-61/F-62）：文档与代码的路径字面量一致，冲突对象是仓库文件系统 |

修订后计数：**82 个功能域，52 MATCH / 20 MISMATCH / 10 MISSING_FROM_DOCS / 0 MISSING_FROM_CODE**；`10+19+16+14+7+16 = 82`。MISMATCH 按类型分：默认值漂移 **9**（F-03/11/30/36/38/54/55/56/64）、G1-E 资产清理未同步 **4**（F-22/59/61/62）、文档键路径错误 **1**（F-71）、文档站内容缺陷 **1**（F-72）、文档覆盖不足 **5**（F-65/75/76/78/81），合计 20。
