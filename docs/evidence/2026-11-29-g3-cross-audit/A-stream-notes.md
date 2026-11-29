# G3 Stream A — 配置叶键覆盖重审（450 键全量）

固定点：产品 `9df2a1a`、文档 `f4559e6`。输入：`A-code-inventory.csv` 中 450 条 `area=config` 行；文档侧取 zh 38 页 + en 37 页全文。

## 方法

1. 先确定「配置文件 → 文档页」归属：某页出现在 `src/config/<file>.ts` 的代码路径中，才算该配置文件的文档页（如 `site.md` 声明 `siteConfig.ts`，`navbar.md` 声明 `navbarConfig.ts`）。
2. 对每个叶键做四级证据判定：
   - `DOC_PATH`：**声明该配置文件的页**里出现该键的完整路径或该键所在表行（`pagination.postsPerPage`、`meta.tagCount`、侧栏组件枚举表行均可）。
   - `DOC_FIELD`：键名只出现在**别的配置页**（读者能查到键名，但查不到该配置文件的页）；本轮仅 18 条 `analyticsConfig.ts` 键属此类，即 F-71 的 LOCATION 缺陷。
   - `DOC_EXAMPLE`：仅以配置示例或表格形状出现（`desktop:`, `pageKey`, `collapseThreshold`, `specificConfig` 子项），未单列键名，但读者可仿写。
   - `NONE`：zh+en 全文无该键、也无同义说明。
3. 对 `DOC_FIELD`/`DOC_EXAMPLE` 中通用词（`name`/`title`/`description`/`icon`/`selected`/`lightTheme`/`darkTheme`）逐条核对所在页面的配置对象，排除跨页同名词误命中——已据此剔除 `licenseConfig.icon`（原锚 `announcement.md:15` 是 `announcementConfig.icon`）与 `bangumi.md:43` 的 “dynamic” 字样（实为 `bangumiConfig.mode`）。

## 结果

`450 = 428 DOCUMENTED（401 路径 + 18 字段 + 9 示例）+ 22 INFERRED（3 schema 键 + 19 实例条目）`。逐行见 `H-stream-a.csv`。

按归属拆开：schema 键 378/381 有锚点（99.2%），实例数据 50/69 有文档（19 条是用户自填的 `albums[...]`、`menus.items[...]` 条目，父字段已文档化）。逐行见 `H-stream-a.csv`。

### 3 项真实缺口（schema 层）

| # | 键 | 默认 | 用户可见性 | 归属域 | 依据 |
|---|---|---|---|---|---|
| G3-A1 | `musicConfig.showFloatingLyrics` | `true` | 全局浮动歌词组件（`Layout.astro:573` 按此开关挂载 `FloatingLyrics`）；`music.md` 基础配置表列 6 键，无此键 | F-63 | `9df2a1a:src/config/musicConfig.ts:24`；`src/types/musicConfig.ts:16`；`src/layouts/Layout.astro:573`；`grep -rn showFloatingLyrics zh en` = 0 |
| G3-A2 | `siteConfig.foldArticle` | `true` | 归档页年份折叠规则（>1 年时除首年外折叠）；归档页整体无文档 | F-46（已 `MISSING_FROM_DOCS`） | `9df2a1a:src/config/siteConfig.ts:158`；`src/components/controls/ArchivePanel.astro:47-49`；`grep foldArticle zh en` = 0 |
| G3-A3 | `licenseConfig.icon` | `""` | 许可证徽标图标（`license.md` 只列 `name`/`url`）；留空时回退默认图标 | F-43 | `9df2a1a:src/config/licenseConfig.ts`（`icon` 默认 `""`）；`license.md` 表格仅 `name`/`url` |

对矩阵的影响：G3-A1 使 **F-63 由 `MATCH` 改判 `MISMATCH`**（14 键中 13 键有文档，缺失项默认开启；另有 `mode`/`showLyrics` 两处默认值漂移）；G3-A2 不改变 F-46 状态（已 `MISSING_FROM_DOCS`），仅补键级锚点；G3-A3 不改 F-43（`name`/`url` 文档与代码一致，域级无冲突），只记键级缺口。

## 对 G2「108 个结构性不同键」的纠正

G2 记录的 298/450（66.2%）来自「叶键后缀精确匹配」这一条规则：`postListLayout.meta.tagCount` 这类文档写法在匹配时被前导 `.` 排除，因此被计入未匹配。本轮流改用「路径/字段/示例」三级证据后，同一批键全部命中。结论：**108 是匹配函数产物，不是文档缺口**；真实键级缺口为 3（上表）。该纠正写入 Matrix v2 的 v1.1→v2 差异。

## 局限（不宣称 PASS）

- `DOC_EXAMPLE` 只证明「结构有示例」，不证明示例覆盖该分支的每个取值；例如 `overlay.*` 的联动语义仍需运行时确认（并入残余未知）。
- 叶键词法匹配无法排除同义词改写（文档用中文描述而不出现键名）；本轮已通过 9 条示例与 `DOC_FIELD` 页面语义核对降低漏判，但未做逐句人工通读。
- 18 条 `analyticsConfig.ts` 键只在 `site.md` 的 `siteConfig` 页出现（`site.md:329-346`），未指向 analytics 配置页：键名有据、归属错页，已记 `DOC_FIELD` 并在 F-71 记录 LOCATION 缺陷。