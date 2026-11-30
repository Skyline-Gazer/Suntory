# R6 Evidence — Full Build / Cache Reset / Recovery 语义分级（D3）

基线 9df2a1a + Astro 7.4.13。目的：把「全量」「清缓存」「恢复」在文档与报告中可能被混用的五个概念显式分级。证据标注同主报告。

## 1. 五状态定义与实测证据

| # | 状态 | 精确含义 | 机制证据 | 运行时证据 |
|---|---|---|---|---|
| 1 | **跳过增量恢复、全量渲染** | `--force` 对增量清单的作用：`IncrementalBuildCache.load(force)=null` ⇒ 本次构建不恢复任何页面副本，全部路径重新渲染，**但照常写入新缓存** | VERIFIED_STATIC：astro 源码 `core/build/incremental.ts`（`load(force)` 分支）+ docs（"Astro still writes a fresh cache for the next build"） | VERIFIED_RUNTIME：`restored=0, forceDs=true`（timeline s5-edit-fullforce 等多行） |
| 2 | **删除 content data store** | `--force` 的另一作用：`clearContentLayerCache()` 删 `cacheDir/data-store.json`（或 chunked 目录），日志 `data store cleared (force)` ⇒ 下次 sync 全量重解析内容 | VERIFIED_STATIC：`core/sync/index.ts`、`cli/` | VERIFIED_RUNTIME：日志 `data store cleared (force)`（logs/s5-edit-fullforce.log 等） |
| 3 | **删除 incremental manifest 与缓存页面副本** | 删除 `cacheDir/incremental-build.json` + `cacheDir` 内 `dist/` 页面副本。**`--force` 不做这件事**（只忽略、不删除） | VERIFIED_STATIC：源码语义（`--force` 无任何删除清单路径的调用） | VERIFIED_RUNTIME（间接）：force 后紧接普通构建出现 restored=12（s2 链）——副本仍在 ⇒ 未被删除 |
| 4 | **缓存损坏后的自动恢复** | manifest 截断/JSON 损坏、副本文件缺失、CACHE_VERSION 不符时的行为 | 部分 VERIFIED_STATIC：CACHE_VERSION/configHash/lockfileHash 不符 ⇒ 整缓存失效重渲染（源码 + docs）；manifest 缺失 ⇒ `load()` 返回 null 冷渲染（源码分支） | **NOT_VERIFIED：无损坏注入实验**（未构造截断 manifest / 缺失副本 / 版本回退场景）。现有「未见损坏」观察仅来自双进程并发单样本（benchmarks §4），不构成损坏恢复证明 ⇒ 列入 Shared PoC 待办 |
| 5 | **下一次普通构建的缓存恢复行为** | `--force`/清 store 之后的普通构建能否命中增量缓存与内容缓存 | VERIFIED_STATIC：`--force` 不删清单/副本 ⇒ 普通构建可恢复；内容缓存需重新 sync 后按 digest 命中 | VERIFIED_RUNTIME：s2 链 force 构建后的普通构建 restored=12（timeline s2-*、benchmarks 行）；content store 重建后 api/dynamic.json 恢复 4 条（pr679 组实验） |

## 2. 术语使用规则（对本报告与后续文档）

- **Full build** = 状态 1（本次不恢复、全渲染）。它**不是** Cache Reset。
- **Cache Reset** = 状态 3（`rm -rf node_modules/.astro` 或等价删除清单+副本），可再叠加状态 2（content store）。
- **`--force`** = 状态 1 + 状态 2（且写入新缓存）；**禁止描述为完整 Cache Reset**。
- **Recovery（自动）** = 状态 4 + 状态 5：缓存缺失 ⇒ 冷构建（缺失分支 VERIFIED_STATIC + 实验中冷构建即此态，VERIFIED_RUNTIME）；缓存**损坏**（存在但非法）⇒ NOT_VERIFIED。

## 3. 对 Contract 草案（主报告 §5.6/5.8）的修正

- 原「缓存缺失/损坏/版本不符自动冷构建（三态验证）」措辞收窄为：「缓存**缺失**与**版本/config/lockfile 不符**⇒ 冷构建（VERIFIED_STATIC + 缺失态 VERIFIED_RUNTIME）；缓存**损坏**（截断/半写/并发交错）⇒ NOT_VERIFIED，注入实验（截断 manifest、删除单个副本、并发中断后重建）列入 Shared PoC 验收，未通过前 Contract 的 CI 缓存条目应保留『成功构建才保存缓存』的保守键策略。」
- 「Full-build fallback（§5.8）」语义改为：`--force` 提供状态 1+2（跳恢复 + 全量内容重同步）；需要状态 3 时运维动作是删除 `cacheDir`（或 `rm -rf node_modules/.astro`），二者在 runbook 中分开列出。
