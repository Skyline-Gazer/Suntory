# R6 Evidence — 平台部署机制与上传去重（2026-11-30）

**证据分级（D2）**：DOCUMENTED = 平台官方文档明确陈述（未运行验证）；VERIFIED_STATIC = 读平台文档/源码/基线仓静态核对；VERIFIED_RUNTIME = 本仓隔离实验直接观察；NOT_VERIFIED = 无证据——**无证据 ≠ 不支持**，仅表示本轮未验证。

三层模型：(a) 框架级增量渲染（复用已渲染 HTML）＝ Astro `experimental.incrementalBuild`，持久化全靠 `cacheDir`；(b) CI 构建缓存（恢复 node_modules/包管理器 store/`cacheDir`）；(c) 平台上传去重（只传平台缺失文件）。三者正交。

## 增量生效的必要条件链（适用所有平台）

`(a)` 增量渲染 = ①Astro `experimental.incrementalBuild: true`（flag）→ ②路由 `getStaticPaths()` 返回非空 `cacheKey` → ③`cacheDir`（默认 `node_modules/.astro/`）在两次构建间被平台持久化且未损坏 → ④构建命令不含 `--force`。缺任一条 ⇒ 增量不发生（1–3 源码级 VERIFIED_STATIC；3 的平台存活行为见下表逐平台标注；4 VERIFIED_RUNTIME）。CI 层 (b) 与上传层 (c) 独立于 ①–④，可在无 (a) 时单独启用。

| 平台 | (a) 增量渲染 | (b) CI 构建缓存 | (c) 上传去重 | 删除传播 |
|---|---|---|---|---|
| GitHub Pages（Actions） | 需自行 `actions/cache` 恢复 `node_modules/.astro`（键不可变、restore-keys 前缀匹配、分支作用域、10GB/7天闲置驱逐）。**机制 VERIFIED_STATIC（官方 Action 文档），真实 runner 行为 VERIFIED_RUNTIME 未做 ⇒ 缓存恢复后增量命中 NOT_VERIFIED** | 同左（actions/cache，DOCUMENTED） | **无**：`actions/upload-pages-artifact` 每次整站 gzip tar artifact（≤1GB 建议/10GB 硬限），`actions/deploy-pages` 仅按 artifact_id 部署，无哈希清单（DOCUMENTED） | 部署即整 artifact 快照替换；「产物未变则跳过部署」只能 workflow 自行 diff 实现（无原生机制，DOCUMENTED） |
| Cloudflare Pages | 官方文档明确列出缓存 `node_modules/.astro` ＝ Astro `cacheDir`（**DOCUMENTED**）；开启 Build cache + flag + cacheKey 后即生效——**此为文档推论，端到端缓存恢复后的增量命中 VERIFIED_RUNTIME 未做**。**不是**「零接线已验证」：接线动作 = 开 Build cache 开关（默认关闭）+ flag + cacheKey | 项目级共享缓存（pnpm store 等），10GB、7天 LRU（DOCUMENTED） | **有**（DOCUMENTED，逐文件 hash → `check-missing` → 只传缺失；`--skip-caching` 可关）；真实部署端到端 NOT_VERIFIED（本轮未部署） | 新 manifest 不含的路径即下线（不可变部署+回滚快照，DOCUMENTED） |
| Netlify | `.astro` 目录在默认依赖缓存中的存活 **NOT_VERIFIED**（通用依赖缓存存在，DOCUMENTED；任意目录需 cache plugin——插件生态 DOCUMENTED，具体插件与版本未评估） | 有（`$NETLIFY_CACHE_DIR`，DOCUMENTED） | **有**：SHA1 digest → `required` 列表 → 只传缺失；同 SHA1 跨部署复用（DOCUMENTED）；**实际缓存恢复行为 NOT_VERIFIED** | 部署为完整原子文件集：digest 缺席即删除（DOCUMENTED） |
| Vercel | Astro 核心 flag；`node_modules/.astro` 进构建缓存 **NOT_VERIFIED** → 文档化替代方案 `cacheDir: '.vercel/cache/…'`（`.vercel/cache` 持久化，DOCUMENTED；`@vercel/static` builder 不贡献缓存，DOCUMENTED）——该路径端到端 NOT_VERIFIED | 有（node_modules、.yarn/cache、.vercel/cache；5GB/1月；键=团队+项目+preset+分支…，DOCUMENTED） | **有**：SHA1 → `missing_files` → `POST /v2/files`；小部署（≤10 文件/≤5MB）inline；服务端部署级去重（`forceNew=1` 绕过）（DOCUMENTED）；**实际缓存恢复行为 NOT_VERIFIED** | 部署即该 files 集快照；缺席即删（DOCUMENTED） |
| EdgeOne Pages | `cacheDir` 持久化 **NOT_VERIFIED**（无公开文档）⇒ 视为无效是**保守假设**而非实测结论 | 构建缓存 **NOT_VERIFIED**（无公开文档） | **无逐文件 hash 通道**：`CreateDeployment` 收整目录/ZIP 至临时桶（DOCUMENTED） | 整 artifact 替换（DOCUMENTED） |

## 分级汇总

- **VERIFIED_RUNTIME（本仓实测）**：Astro flag/cacheKey/cacheDir 机制本身、`--force` 与增量的互斥、双进程同 cacheDir 行为（单样本）。
- **DOCUMENTED（官方文档明确，未实测）**：GitHub Actions cache 语义、CF Build cache 指向 `.astro`、CF/Netlify/Vercel 上传去重协议、Vercel `.vercel/cache`、GH Pages 整包 artifact、EdgeOne 整包上传。
- **NOT_VERIFIED**：CF/Netlify/Vercel 缓存恢复后的端到端增量命中；Netlify `.astro` 存活；Vercel `node_modules/.astro` 存活；EdgeOne 全部缓存行为；GH runner 真实缓存恢复。

## 与基线的对应

- 基线 `vercel.json`（framework astro, pnpm build, dist, `/_astro/*` immutable）→ Vercel 路径下增量需把 Astro `cacheDir` 指到 `.vercel/cache/`（DOCUMENTED 方案，未实测）。
- 基线 deploy.yml（GH Pages artifact 流）→ (c) 无去重：增量构建只省构建时间，不省上传/部署字节；跳过部署需 workflow 自行对比产物清单。
- Cloudflare Pages 是 (a)+(c) 组合成本最低的平台（Build cache 开关 + flag + cacheKey 三步），但「低成本」是接线评估，**非已验证的生产收益**——收益兑现依赖 NOT_VERIFIED 的端到端项。

## 结论（供 Contract）

框架增量（复用渲染）与平台增量（上传去重）是两层独立能力：内容不变时 (a) 省渲染、(c) 省上传；平台 Git 集成构建（CF/GitHub 的 Pages CI）跨构建命中取决于其保留的缓存目录。**产物级「无变化不上传/不部署」在任何平台都需发布记录（上次成功部署的清单+SHA）自行实现**——这是 #191 第三部分（独立发布记录）的核心，也是 Contract 候选条目。平台选择与接线决策在端到端 PoC（Shared PoC 承接）前应视为未决。
