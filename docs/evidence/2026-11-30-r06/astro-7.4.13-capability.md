# R6 Evidence — Astro 7.4.13 Native Capability（增量构建 / 缓存 / `--force`）

研究对象：冻结产品基线 `Skyline-Gazer/Suntory@9df2a1a`（产品研究基线）与其上游 Firefly `CuteLeaf/Firefly@5de25c40`；Astro 目标版本 7.4.13（npm `latest`）。
采集日期：2026-11-30。证据标注：VERIFIED_STATIC（读官方文档/源码/npm registry）、VERIFIED_RUNTIME（本仓隔离实验）、INFERRED、NOT_VERIFIED。

## 1. 版本事实（VERIFIED_STATIC，npm registry，2026-11-30）

| 项 | 值 |
|---|---|
| `astro` dist-tag `latest` | **7.4.13**（发布 2026-11-18T17:35:55Z） |
| 7.4.13 engines | `node >=22.23.4`，`npm >=9.6.5`，`pnpm >=7.1.0` |
| 捆绑 Vite | `vite ^8.3.8`（Vite 8 / Rolldown，`rolldown ~1.3.2`）；npm 上最新 vite 为 8.4.0 |
| `@astrojs/sitemap` 3.7.6 / `@astrojs/rss` 4.0.19 / `@astrojs/mdx` 8.1.6（基线 pin）/ `@astrojs/svelte` 9.1.6 / `@astrojs/cloudflare` 14.4.9 / `@astrojs/vercel` 11.0.22 / `@astrojs/node` 11.1.14 | 均与 astro ^7 兼容（peer 声明） |
| GitHub Pages 官方 adapter | **不存在**（`@astrojs/github-pages` 404）；官方方案 = 静态输出 + `actions/upload-pages-artifact` + `actions/deploy-pages` |
| 相关 dist-tag | `incremental-graph-hashing: 0.0.0-…-20260807`（上游增量图哈希方向的 PR 预览 tag，2026-08-07） |

基线仓 pin：`9df2a1a` `package.json` `"astro": "7.4.13"`；上游 Firefly `5de25c40` 同为 7.4.13（VERIFIED_STATIC，git show）。

## 2. `experimental.incrementalBuild`（7.2.0 引入，7.4.13 仍 experimental，default false）

来源：docs.astro.build `reference/experimental-flags/incremental-build/`（整页读取）+ astro@7.4.13 源码 tag `49d7ab65`（`packages/astro/src/core/build/{incremental.ts,plugin-incremental.ts,generate.ts,config-hash/*,lockfile/*}`）。VERIFIED_STATIC。

机制要点：

1. **仅 `getStaticPaths()` 且返回 `cacheKey` 的路径可复用**；静态路由（无 getStaticPaths）与未带 `cacheKey` 的路径每次渲染。`canSkip()` 全部条件：cacheKey 存在、路由在清单中、`dependencyHash`（模块图哈希）一致、路径在清单中、`cacheKey` 一致、`contentHashes`（该页实际 `render()` 过的 content entry 哈希）逐项一致、server-island `keyDigest` 一致。
2. **缓存位置**：`cacheDir`（默认 `node_modules/.astro/`）——清单 `incremental-build.json` + 页面副本 `dist/` 子目录；content data store 同在 `cacheDir/data-store.json`（dev 在 `.astro/`）。`dist/` 每次构建前清空，跳过页从 cacheDir 恢复。
3. **整缓存失效**：CACHE_VERSION、`configHash`（仅输出相关配置子集的 SHA-256，allowlist 含 site/base/trailingSlash/build.{format,assets,assetsPrefix,inlineStylesheets,redirects}/redirects/i18n/image/markdown 等；**`build.concurrency` 不在 allowlist**）、`lockfileHash`（pnpm-lock.yaml 等原始字节 SHA-256）任一变化。
4. **删除路径清理**：`findOrphanedFiles()` 修剪清单中不再出现的缓存副本；`dist/` 本身每build清空保证产物无旧页。
5. **7.3.0 起支持 `build.concurrency > 1`**（PR #17795 移除并发禁用守卫）；**docs 页仍保留旧的「concurrency>1 禁用缓存」limitation，已过时**（源码 tag 无该守卫）。
6. **中间件变更不失效**（middleware 不在页面模块图内）→ 需 `--force`。
7. 上游 7.2.0→7.4.13 修复序列（缓存正确性 bug 密集期）：7.2.1 多资源哈希顺序、7.2.2 三项（Cloudflare 编译期图片/Fonts API 随机端口/大依赖图性能）、7.2.5 样式表改名后旧 CSS、7.3.3 preprocessor partial 旧 CSS+原图丢失、7.3.4 bundled assets 反复重渲、7.4.1 恢复产物的 last-modified 保留。

## 3. `astro build --force` 精确语义（VERIFIED_STATIC，源码 `core/build/index.ts`、`core/sync/index.ts`、`cli/`）

`--force` 同时做两件事，**均不等于「清空 cacheDir」**：

1. `clearContentLayerCache()`：删除 content data store（`cacheDir/data-store.json` 或 chunked 目录），日志 `data store cleared (force)`；下次 sync 全量重建 content。
2. `IncrementalBuildCache.load(force)`：`force ? null : readManifest(...)` —— **忽略**增量清单但**不删除** `incremental-build.json`/`dist/` 缓存副本；强制构建仍会写新缓存（docs: "Astro still writes a fresh cache for the next build"）。

## 4. Content Collections 缓存（VERIFIED_STATIC，`content/`）

- glob loader 每次 sync 读文件 → xxhash64 `generateDigest(contents)`；与既有 entry digest 相同则跳过解析/渲染（**内容哈希判定，非 mtime**）。
- `astro build` 每次都跑完整 sync（无跳过门），仅按 digest 跳过逐 entry 的解析/渲染；`--force` 先清 store 再全量。
- content config / astro config（非 vite 部分）/ ASTRO_VERSION 变化 → 整 store 清空重同步（`content-layer.ts`）。
- glob loader 在「目录存在但匹配为空」时 **7.3.2 存在提前 return 跳过旧记录清理的缺陷**（Firefly PR #679 依据，glob.ts:272-277/330-331 @astro@7.3.2）；7.4.13 该路径的行为以本仓实验复现为准（见 runtime 结果）。

## 5. 当前 experimental flags 全表（7.4.13，VERIFIED_STATIC）

`clientPrerender`(4.2.0)、`contentIntellisense`(4.14.0)、`chromeDevToolsWorkspace`(5.13.0)、`svgOptimizer`(5.16.0)、`collectionStorage`(7.1.0)、`incrementalBuild`(7.2.0)、`parallelPrerender`(7.4.0)、`redirectPage`(7.4.0) —— 全部仍 experimental；7.x 已转正：`logger`、`queuedRendering`、`rustCompiler`、`advancedRouting`、`cache`/`routeRules`。

## 6. 与基线链路的排他关系（VERIFIED_STATIC + VERIFIED_RUNTIME）

基线 `pnpm build` 八步链（`9df2a1a:package.json:13`）第 4 步为 `astro build --force` ⇒ **每链构建都清 content store 并忽略增量清单**；`experimental.incrementalBuild` 在该链路下永不生效。二者互斥，必须拆链（证据：run.sh `build:r6` 对照链，见 benchmarks）。
