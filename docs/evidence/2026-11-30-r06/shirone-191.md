# R6 Evidence — Shirone #191 与本产品的关系（2026-11-30 实读）

## 1. Issue 实况（VERIFIED_STATIC，GitHub API 2026-11-30）

`LyraVoid/Shirone#191`（closed）：「希望文章输入与展示结果不变时复用 HTML；按文件上传平台复用相同文件」。维护者实验 `#issuecomment-7234137886`（yCENzh）：

- 开启 `experimental.incrementalBuild` + 两个文章路由 `cacheKey: entry.digest`，Astro 7.4.5、Node 26.13.1、2G 小机。
- 数据：20 篇站渲染阶段 3.75s→2.45s（整构建 25s→17s）；321 篇站渲染阶段 31.1s→8.1s（整构建 56s→25s）≈ **每篇省 ~75ms**。
- 冷启动大头是图片优化（87s 中 53s），与增量无关。
- digest 单键产生两类错误：全站总字数旧值（25088 vs 25119）、日历数据旧标题、上一篇/下一篇与推荐卡片陈旧——「侧栏统计与日历被渲染进每篇文章」。
- 把 key 补全到结果正确 ⇒ 几乎任何改动全站重渲，**增量等于没开**；要真正受益须把全站统计/日历移出文章 HTML。
- 非确定性：`Tooltip.svelte:42`、`ProgressIndicator.svelte:135` 的 `Math.random()` 使 27 个非文章页逐构建字节不同（屏蔽后除加密页随机盐外一致）。

## 2. 上游实现状态（VERIFIED_STATIC，2026-11-30 实读）

`LyraVoid/Shirone` main `97d62800`：build 为四步链、无 `--force`、**全仓 grep 无 `incrementalBuild`/`cacheKey` 接线** → #191 关闭 ≠ 实现，结论以本仓实验替代验证。

## 3. 对 Suntory 基线（9df2a1a）的适用性（VERIFIED_STATIC + VERIFIED_RUNTIME 引用）

1. 相同三类跨文章渲染输入在基线存在：`getRelatedPosts`/`getSeriesPosts`（render 期读全站集合）+ SiteStats widget（showOnPostPage:true，SSR 总字数）。digest 单键的失效模式可迁移。
2. 差异：基线日历/动态 widget 为客户端 fetch JSON API，不内联进 HTML → 日历陈旧问题在基线架构下不存在（比上游 ab978f12 结构安全）。
3. 基线八步链内嵌 `astro build --force` → 增量清单被忽略：**上游 #191 的方案在基线链路中不生效**，必须先拆 `--force`（见 force-and-pipeline.md §6）。
4. 本仓 runtime 实验按 #191 的场景矩阵重演（digest/stats/full 三档 cacheKey + 删除/改名/草稿/配置/主题代码变更），结果见 benchmarks.md / invalidation-matrix.md。

## 4. Matrix v2 Feature ID 映射（R6 相关）

| F-ID | 内容 | R6 关系 |
|---|---|---|
| F-67 | RSS/Atom 输出与加密处理 | 派生表面一致性；全量重建面 |
| F-68 | sitemap 与 robots.txt | 派生表面一致性；astro:build:done 后处理 |
| F-69 | llms.txt 输出（固定最近 20 篇） | 派生表面一致性 |
| F-70 | /api/dynamic.json | 客户端 fetch 数据面；PR #679 复现对象 |
| F-74 | 构建工具链与脚本（八步链） | --force 所在链路本体 |
| F-75 | CI 工作流 | 无缓存步骤；增量 CI 缓存契约对象 |
| F-82 | /api/allPostMeta.json | Calendar 客户端数据面 |
| F-64 | 图片优化 | 冷构建大头（上游实测 53s/87s） |
| F-78 | 图标系统 | 图标数据烘焙，依赖图哈希覆盖 |
| F-08 | 字体配置 | subset-fonts 后处理与跨构建字体引用 |
