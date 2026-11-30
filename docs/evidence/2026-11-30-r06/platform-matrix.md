# R6 Evidence — 平台部署机制与上传去重（2026-11-30 官方文档/源码实读）

三层模型：(a) 框架级增量渲染（复用已渲染 HTML）＝ Astro `experimental.incrementalBuild`，持久化全靠 `cacheDir`；(b) CI 构建缓存（恢复 node_modules/包管理器 store/`cacheDir`）；(c) 平台上传去重（只传平台缺失文件）。三者正交。

| 平台 | (a) 增量渲染 | (b) CI 构建缓存 | (c) 上传去重 | 删除传播 |
|---|---|---|---|---|
| GitHub Pages（Actions） | 需自行 `actions/cache` 恢复 `node_modules/.astro`（键不可变、restore-keys 前缀匹配、分支作用域、10GB/7天闲置驱逐） | 同左（actions/cache） | **无**：`actions/upload-pages-artifact` 每次整站 gzip tar artifact（≤1GB 建议/10GB 硬限），`actions/deploy-pages` 仅按 artifact_id 部署，无哈希清单 | 部署即整 artifact 快照替换；「产物未变则跳过部署」只能 workflow 自行 diff 实现（无原生机制） |
| Cloudflare Pages | **零接线支持**：构建缓存表明确缓存框架目录 `node_modules/.astro` ＝ Astro `cacheDir`；开 Build cache + flag + cacheKey 即生效 | 项目级共享缓存（pnpm store 等），10GB、7天 LRU | **有**：wrangler 逐文件 hash → `POST /pages/assets/check-missing` → 只传缺失；`upsert-hashes` 后按 manifest `{path: hash}` 建部署；`--skip-caching` 可关 | 新 manifest 不含的路径即下线（不可变部署+回滚快照） |
| Netlify | `.astro` 存活 NOT_VERIFIED（通用依赖缓存存在，任意目录需 cache plugin） | 有（`$NETLIFY_CACHE_DIR`） | **有**：SHA1 digest → `required` 列表 → 只传缺失；同 SHA1 跨部署复用 | 部署为完整原子文件集：digest 缺席即删除 |
| Vercel | Astro 核心 flag；`node_modules/.astro` 进构建缓存 NOT_VERIFIED → 文档化方案 `cacheDir: '.vercel/cache/…'`（`.vercel/cache` 持久化；`@vercel/static` builder 不贡献缓存） | 有（node_modules、.yarn/cache、.vercel/cache；5GB/1月；键=团队+项目+preset+分支…） | **有**：SHA1 → `missing_files` → `POST /v2/files`；小部署（≤10 文件/≤5MB）inline；服务端部署级去重（`forceNew=1` 绕过） | 部署即该 files 集快照；缺席即删 |
| EdgeOne Pages | 无 cacheDir 持久化文档 → 视为无效 | 构建缓存 NOT_VERIFIED（无文档） | **无**：`CreateDeployment` 收整目录/ZIP 至临时桶，无逐文件 hash 通道 | 整 artifact 替换 |

## 与基线的对应

- 基线 `vercel.json`（framework astro, pnpm build, dist, `/_astro/*` immutable）→ Vercel 路径下增量需把 Astro `cacheDir` 指到 `.vercel/cache/`。
- 基线 deploy.yml（GH Pages artifact 流）→ (c) 无去重：增量构建只省构建时间，不省上传/部署字节；跳过部署需 workflow 自行对比产物清单。
- Cloudflare Pages 是唯一 (a)+(c) 同时低成本可得的平台；基线 `run-pagefind.ts` 已为 CF `dist/client` 布局做过 site-root 校正（脚本头注释），`prune-pio-assets`/`subset-fonts`/`minify-inline-scripts` 同样按 `resolveSiteRoot()` 兼容 CF 布局。

## 结论（供 Contract）

框架增量（复用渲染）与平台增量（上传去重）是两层独立能力：内容不变时 (a) 省渲染、(c) 省上传；平台 Git 集成构建（CF/GitHub 的 Pages CI）跨构建命中取决于其保留的缓存目录。**产物级「无变化不上传/不部署」在任何平台都需发布记录（上次成功部署的清单+SHA）自行实现**——这是 #191 第三部分（独立发布记录）的核心，也是 Contract 候选条目。
