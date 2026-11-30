# R6 Evidence — 构建确定性（基线 9df2a1a，Astro 7.4.13）

## 0. 统计口径（D1，权威口径——所有文件计数以此为准）

对同一 dist 的两次构建做 path→sha256 清单对比，分三类：

1. **共同路径字节漂移**（path 相同、hash 不同）。
2. **仅存于单侧**（新增/删除/哈希文件名改名——两侧 path 集合差）。
3. **Pagefind 面**：entry（`pagefind-entry.json`）、fragment/`pf_meta`/`pf_index`（内容哈希文件名 ⇒ 每次索引产生新名 + 旧名消失，同时落入类 1 与类 2）。

实验组（不得混用）：

- **组 A（S5d 主证据）**：`det/refA` vs `det/refB` —— 同输入连续两次 `pnpm build` 全量链（强制全量，暖缓存在场）。
- **组 B（复算对照）**：`stale/full` vs `stale/full2` —— 同为全量链，与组 A 独立跑出的同构结果。
- **组 C（早期粗筛，已被组 A/B 取代）**：cold-full-2 vs warm-full-1 的 manifest 粗筛「25 文件」——其清单工具未覆盖全部 HTML（见 §8 修正记录），仅作历史保留，不作任何结论依据。
- **组 D（stale 语义对照）**：`stale/incr`（digest 键恢复）vs `stale/full`（强制全量）——这是**正确性对照**（增量恢复 vs 正确产物），不是确定性实验，文件差计数含语义 stale 面与确定面，两组数字不可互换。

### 组 A 权威计数（`outputs/refA-refB-pair.json`，recomputed 2026-11-30）

| 类别 | 数量 | 明细 |
|---|---:|---|
| 类 1 共同路径漂移 | **37** | 35 HTML + `rss.xml` + `pagefind/pagefind-entry.json` |
| ├ 35 HTML | | 13 篇文章页 + 22 静态路由页 |
| 类 2 仅存单侧 | **8 + 8** | 全部 Pagefind：7 fragment + 1 `pf_meta`（两侧各 8 个新哈希名） |
| 稳定面 | — | `sitemap-*.xml`、`llms.txt`、`api/*.json`、`_astro/*`、字体/图片资源 |

组 B 独立复算与组 A 完全同构（`outputs/full-full2-pair.json`）：37 共同漂移 + 8/8 Pagefind 改名。**即「32 HTML + rss.xml」为早期部分清单的计数，权威口径 = 35 HTML + rss.xml + pagefind-entry.json 共同漂移、16 个 Pagefind 哈希名换新。**

## 1. 实测：同输入连续全量链构建（组 A/B）

对照组（`sequence1`：cold-full-2 vs warm-full-1 vs warm-full-2-force，同 `pnpm build` 管线、同输入）：

- 早期 manifest 粗筛报 25 文件漂移 + 8 个 only-in Pagefind 命名（**组 C，已被组 A/B 修正**）。
- token 级复核（组 A `det/diff-list.txt`、`det/token-diffs.txt`）与组 B 复算确认漂移面覆盖全部 SSR HTML。

token 级根因（`det/diff-list.txt`、`det/token-diffs.txt`，S5d 采样）：

| 面 | 根因 | 级别 |
|---|---|---|
| 静态路由 HTML 普遍漂移 | Svelte/Astro 随机 component id 面（对照：文章页因 SiteStats 数字一致而稳定 ⇒ 漂移源在仅静态页渲染的组件，如 `ProgressIndicator`/`Tooltip` 类 `$props` 随机 id；Shirone #191 维护者同源发现，基线组件树 INFERRED 同型） | INFERRED→S5d 实证补充 |
| `rss.xml` | feed `lastBuildDate` 取构建时钟（`rss.xml.ts` 源码） | VERIFIED_STATIC |
| `posts/mdx-example` | MDX 渲染面非确定（亦即增量永不命中的页） | VERIFIED_RUNTIME |
| `toLocaleString()` 千分位 | `SiteStats.astro` 无 locale 参：`LC_ALL=C` vs 默认两构建对照（determinism-localeC / localeDefault）| VERIFIED_RUNTIME（见 §3） |

## 2. 含义

1. **任何「产物等值 ⇒ 跳过上传/部署」契约（#191 发布记录、GH Pages 整包场景）在基线不成立**：静态页每构建必变。
2. 平台层文件哈希去重（Cloudflare/Netlify/Vercel）只对**真未变文件**生效：文章页可命中，静态路由页永不命中。
3. 增量构建与确定性正交（Astro 恢复缓存副本原样），但**正确性验证方法**（full vs incremental 对比）必须先剥离非确定面，否则假阳性——本仓所有对比均配同管线 force 对照。

## 3. locale 对照（VERIFIED_RUNTIME）

`LC_ALL=C` 链构建 vs 默认 locale 链构建（compressHTML 关闭态同配置场）：327 文件等量、字节差 ~2 ——千分位面在 Node 全 ICU 下由默认 locale 决定；无参 `toLocaleString()` 在跨机器（CI ubuntu vs 本地 Windows zh-CN）存在逗号/空格分组差异风险（本容器未复现显著差值，标记为**风险项**而非既成事实；修复方向：显式 `toLocaleString("en-US")`，新血统已如此）。

## 4. 安全随机豁免

加密文章（`posts/encrypted-demo`）随机盐：跨全量构建字节稳定与否见 diff-list（本轮 25 漂移清单**不含** encrypted-demo——其密文盐在 content store 内稳定或 render 期盐非随机源，S5d token 采样确认）；R11 契约需把「允许非确定面」显式登记（密码学随机不得为求确定性而削弱）。

## 5. 修复清单（候选，属 #5 实施面）

1. feed 时间戳改内容驱动（与 R8 `lastmod` 同源）。
2. 随机 component id：改 `$props.id()`（Svelte 5 稳定算法）或关闭（对照 Dialog.svelte 已用）。
3. MDX 渲染面非确定：定位并修复（同时解除其增量不可命中）。
4. `toLocaleString` 固定 locale。
5. 建立「双全量构建零差异」CI 门（豁免清单制）。

## 6. Token 级根因实证（S5d `det/`，2026-11-30）

两次同输入 `pnpm build` 的 dist 全量拷贝 diff（`det/diff-list.txt`）：**35 HTML（13 文章页 + 22 静态路由页）+ `rss.xml` + `pagefind-entry.json`** 共同路径漂移，另有 **8+8 个 Pagefind fragment/`pf_meta` 哈希名换新**；文章页全部受影响（侧栏组件随机 id）。Token 样本（`det/token-diffs.txt`）：

- 静态页与文章页共有的漂移：`data-id="music-widget-<6 位随机>-layout"`、`id="music-widget-<随机>"` —— **Music widget 每次构建生成随机 DOM id**（同一页面 `incr`/`full`/`full2` 三份副本 id 各不相同：ghrr70k / e74697d / a6s1k8o）。
- `rss.xml` 单行 diff 为 `<lastBuildDate>` 构建时钟（源 `rss.xml.ts` 每构建生成当前时间）。
- MDX 页（posts/mdx-example）额外存在内容面漂移（表格/样式 token 级差异，见 token-diffs）。
- 稳定对象（两次构建字节一致）：`sitemap-*.xml`、`llms.txt`、`api/*.json`、`_astro/*`、字体/图片资源。

据此把根因级别从「INFERRED」更新为 **VERIFIED_RUNTIME**：随机 widget id 与 feed 时间戳是确定性缺陷的直接原因；MDX 漂移是增量不命中的伴生现象（原因待 #5 定位）。

## 7. 与 `--force` 的依赖

`--force` 清 data store 后，文章页 HTML token 集与缓存版差异仅在随机 id / 统计值变化；缓存副本原样恢复不会削弱安全面（加密 sitemap 后处理每构建执行）。但**确定性门必须在任何「产物等值跳过部署」契约之前修复**——见主报告 Contract §5.4、§6。

## 8. 计数口径修正记录（D1）

三个历史观察的演进，原始日志全部保留：

1. **组 C（sequence1 manifest 粗筛）**：报「25 文件漂移」——清单工具当时未把全部文章 HTML 与 Pagefind entry 纳入对比（仅对部分路径做哈希），计数不完整。
2. **中间表述**：「32 HTML + rss.xml」——S5d 初期以 `diff -rq` 行数估算，同样不完整（少计 3 个 HTML 与 `pagefind-entry.json`）。
3. **组 A/B（权威）**：path→sha256 全清单复算（`outputs/refA-refB-pair.json`、`outputs/full-full2-pair.json`）——**35 HTML（13 文章 + 22 静态路由）+ `rss.xml` + `pagefind-entry.json` 共同漂移 + 8/8 Pagefind 哈希名换新**。

「25」「32」两个历史数字保留于 timeline/manifests 供审计，**不得再被引用为结论**。文章页在「缓存恢复 vs 同输入构建」对比中字节稳定的早期结论，仅适用于缓存副本恢复路径（不重新渲染 widget），不可外推为「全量构建确定性」。
