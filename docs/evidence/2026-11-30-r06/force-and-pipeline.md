# R6 Evidence — Firefly/Suntory `--force` 沿革与产物管线（基线 9df2a1a）

## 1. `--force` 的来源与动机（VERIFIED_STATIC）

- 引入提交：`dcd4e5df`（同内容 `dcb77626`）"fix/force-content-refresh (#679)"，位于 Firefly 血统（`git log firefly/master -S 'astro build --force'`）。
- 上游 PR：CuteLeaf/Firefly **#679** "fix: 防止清空内容目录后构建仍保留旧动态和项目"（merged 2026-10-29T09:48Z，作者 josemims31）。
- PR 陈述的根因：锁定的 Astro 7.3.2 glob loader 在「内容目录存在但无匹配文件」时提前 return（`glob.ts:272-277`），跳过旧记录清理（`glob.ts:330-331`）→ 清空集合后普通构建仍从缓存生成已删除内容（`dist/api/dynamic.json` 非空、旧项目详情页仍产出）。
- PR 的修复选择：build 脚本 `astro build` → `astro build --force`，明确写下代价："每次构建都会重新同步内容，减少内容缓存带来的加速收益"。
- 传播路径：CuteLeaf/Firefly@5de25c40 → markd3ng/Suntory Stage 2 `1585aabf` → Matrix v2 冻结产品基线 `9df2a1a`。三者 `package.json` 均为八步链 + `astro build --force` + astro 7.4.13（VERIFIED_STATIC，git show 逐仓核对）。

## 2. 基线八步链（9df2a1a package.json:13，VERIFIED_STATIC）

```
generate-github-card-data.ts → generate-lqips.ts → generate-vndb-covers.ts
→ astro build --force
→ prune-pio-assets.ts → subset-fonts.ts → minify-inline-scripts.ts → run-pagefind.ts
```

| 步骤 | 读 | 写 | 缓存 |
|---|---|---|---|
| github-card-data | src/config、GitHub API/仓内数据 | 站点数据文件 | 每次重算 |
| lqips | 内容图片 | LQIP 数据 | 每次重算 |
| vndb-covers | vndbConfig、VNDB API | 封面缓存 | 每次重算 |
| astro build --force | content + 全链 | `dist/` + `node_modules/.astro/`（data-store 已清） | **store 每次清空；增量清单被忽略** |
| prune-pio-assets | 配置开关 | 删 dist/pio 未用模型 | 幂等 |
| subset-fonts | dist 全部 HTML 字符集 | dist/_astro/fonts/*.woff2 | 每次全量重扫 |
| minify-inline-scripts | dist HTML 内联 script | 同文件（esbuild 压缩） | 每次全量、需幂等 |
| run-pagefind | dist/（真实站点根） | dist/pagefind/ | 每次全量重索引 |

派生表面（全量重建面，非增量面）：`sitemap-*.xml`（+ 加密条目后处理剔除 hook）、`rss.xml`、`atom.xml`、`llms.txt`（固定最近 20 篇，`RECENT_POSTS_COUNT=20`）、`api/allPostMeta.json`、`api/dynamic.json`、`robots.txt`、Pagefind 索引、OG 图（pages/og/，takumi 渲染）、字体子集。

## 3. CI / 部署现状（9df2a1a，VERIFIED_STATIC）

- `.github/workflows/build.yml`：Node 22/24 矩阵，`pnpm install --frozen-lockfile` + `astro build`；**无任何 actions/cache 步骤**（无 pnpm store 缓存、无 `node_modules/.astro` 持久化）。另含 `check:links`（对应 Matrix v2 F-81 争议，E8 勘误确认 build.yml 实际调用）。
- `.github/workflows/deploy.yml`：push master + `github.repository == 'CuteLeaf/Firefly'` 门（上游 bootstrap 隔离）；`actions/upload-pages-artifact@v5`（整站 tar.gz artifact）+ `actions/deploy-pages@v5`（无逐文件去重）。
- `vercel.json`：framework astro、`pnpm build`、`dist`、`/_astro/*` 一年 immutable 头。
- 上游 LyraVoid/Shirone main（`97d62800`，2026-11-30 实读）：四步链 `content:sync → astro build（无 --force）→ pagefind --site dist → fonts:check`；**全仓无 incrementalBuild/cacheKey 接线**——Shirone #191 未在上游实现（"issue closed ≠ implemented" 证实）。

## 4. 渲染输入扇出（基线 [..slug].astro，VERIFIED_STATIC）

文章详情页渲染输入：`entry`（digest 覆盖正文+frontmatter）、`entry.render()`（增量 contentHashes 覆盖）、**`getRelatedPosts(entry,5)`（读全站文章集合）**、**`getSeriesPosts(entry)`（读同系列全部文章）**、**右栏 SiteStats widget（`showOnPostPage: true`，SSR 烘焙全站总字数/文章数/最近活动）**、布局与配置模块（依赖图哈希覆盖）。

即：`entry.digest` 单键必然漏三项跨文章输入（与 Shirone #191 维护者实验结论一致）；Calendar/Dynamic widget 为客户端 fetch `/api/allPostMeta.json`、`/api/dynamic.json`，不进 HTML（比上游 ab978f12 的 HTML 内联日历安全）。

## 5. 确定性热点（VERIFIED_STATIC，待 runtime 复核）

- `SiteStats.astro` `formatNumber` 用 `toLocaleString()` **无 locale 参数** → 千分位随构建机 locale 漂移（对照：新血统 923da07e 已固定 `en-US`）。
- OG/takumi 字体族缺失告警（Helvetica Neue/Arial/Segoe UI/Roboto）→ 依构建机字体可用性。
- 加密文章随机盐：encrypted 输出逐构建可能不同（矩阵 v2 已有政策）。
- `Math.random()` UI id：基线 grep 未命中（923da07e 也无）——runtime 字节对比最终裁决。
