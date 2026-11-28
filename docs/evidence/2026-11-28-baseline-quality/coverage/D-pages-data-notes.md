# D-pages-data

Counts: manifest 40, rows 40.

Scope: `src/pages`, `src/data`, `src/user`. All 40 files are UTF-8 text (largest: `src/pages/posts/[...slug].astro` 443 lines); all were read in full — the two post templates were additionally diffed (`diff src/pages/[...permalink].astro src/pages/posts/[...slug].astro` = only imports + `getStaticPaths` differ).

Known findings from other groups (not duplicated here): #10 `sitemapFilter` slug collision, #25 RSS, #63 JSON-LD escaping. Findings below are distinct mechanisms; F4 mentions JSON-LD only for a missing `url`, not escaping.

## Findings (candidate)

### F1 隐藏/关闭的相册仍生成公开详情页并进入 sitemap [必改]
- 位置: `src/pages/albums/[id]/index.astro:16`、`src/pages/albums/[id]/index.astro:27`、`src/utils/album-scanner.ts:214-216`、`src/pages/albums.astro:19`、`src/config/sitemapFilter.ts:36-48`
- 问题: 详情页 `getStaticPaths` 用 `scanAllAlbums()`（不过滤 `hidden`），列表页用 `scanVisibleAlbums()`（`album-scanner.ts:215` 过滤 `!album.hidden`）。`sitemapFilter` 只按页面名 `albums` 整体开关判定，完全没有单相册 `hidden` 维度；`albumsConfig.enable=false` 也只让 `/albums/` 变成 redirect 空壳，`/albums/<id>/` 照常构建。
- 触发/影响: 相册 `info.json` 写 `"hidden": true` → 该相册列表不可见，但 `/albums/<id>/` 存在完整明文图集（`[id]/index.astro:103-107` 非加密分支直接吐 `photos`），且作为普通页面被 sitemap 收录、搜索引擎可发现。"隐藏"实际只等于"不出现在列表"。第二个触发：`albumsConfig.enable=false` 构建后 `/albums/<id>/` 仍返回 200。
- 修: 详情页 `getStaticPaths` 改用 `scanVisibleAlbums()`（要保留分享直链时，至少给 `isSitemapPageAllowed` 增加 hidden 相册过滤），并在 `getStaticPaths` 开头加 `if (!albumsConfig.enable) return []`；同时删掉 `:27` 的 `findAlbum` 回退（`getStaticPaths` 必然提供 `album`，该分支不可达）。
- 不修: 明确 `hidden` 语义为"仅从列表隐藏、允许被搜索收录"，此时应改字段名/文档，而不是保留 `hidden` 这个词。
- 证据标签: VERIFIED_STATIC（`album-scanner.ts:215` 与 `[id]/index.astro:16` 直接对照；`sitemapFilter.ts` 全文无相册维度）
- verification done: 读 `album-scanner.ts:162-216`、`[id]/index.astro` 全文、`sitemapFilter.ts` 全文；未运行构建。

### F2 `llmsConfig.enable=false` / `generateFull=false` 时仍产出静态文件，线上是 200 + "Not Found" [该改]
- 位置: `src/pages/llms.txt.ts:8-10`、`src/pages/llms-full.txt.ts:8-10`、`src/config/llmsConfig.ts:33`、`src/config/llmsConfig.ts:51`
- 问题: 配置两处承诺"返回 404 / 不生成任何静态文件"。端点确实返回 `new Response("Not Found", { status: 404 })`，但 Astro 静态构建只在 4xx **且 body 为空**时跳过写文件（`node_modules/astro/dist/core/build/generate.js:436-441`，Astro 7.4.13：`if (!response.body) { ... return null }`），body 非空则照常 `Buffer.from(await response.arrayBuffer())` 写入 `dist/llms.txt`。静态托管没有状态码，文件即 200。
- 触发/影响: `llms.enable=false` → `dist/llms.txt` 内容为 `Not Found`，线上 `GET /llms.txt` = 200 text/plain；`generateFull=false` → 同样多出 `dist/llms-full.txt`。AI 抓取器会把 200 当作有效文档解析；dev server 会正确 404，因此现有 `tests/site/llms.spec.ts`（跑 dev/preview）发现不了。
- 修: 两处改为 `return new Response(null, { status: 404 })`（无 body 才会被静态构建跳过）。
- 不修: 接受静态站无法真正 404，但必须同步删掉 `llmsConfig.ts:33`、`:51` 的承诺，否则文档与行为相反。
- 证据标签: VERIFIED_STATIC（Astro 构建源码 + 配置注释）
- verification done: 读两个端点头部、`llmsConfig.ts:28-53`、Astro `generate.js:395-445`；未运行构建。

### F3 自定义 `permalink`/`alias` 无唯一性校验，冲突时静默丢页 [该改]
- 位置: `src/pages/[...permalink].astro:96-133`、`src/pages/posts/[...slug].astro:115-139`
- 问题: 两个路由各自把 `alias`/`permalink` 直接 push 进 `getStaticPaths`，不与任何保留字（`src/pages` 静态页名、`[...page]` 的分页 `/2/`、其他文章的默认 `/posts/<id>/` 或 alias）做冲突检查。Astro 按 normalized pathname 去重（`generate.js:112-142`：`if (builtPaths.has(normalizedPathname)) { warn; return }`，默认 `prerenderConflictBehavior: "warn"`），冲突时只打一行警告并丢弃后生成的那条。
- 触发/影响: (a) 文章 frontmatter `permalink: "tags"` → 与 `src/pages/tags.astro` 同路径，文章页被静默丢弃，构建成功；(b) `permalink: "2"` → 与 `[...page]` 的第 2 页 `/2/`（`pageSize: 8`，`postListConfig.ts:22`）冲突；(c) 文章 A `alias: "post-b"` 而文章 B 的 id 是 `post-b` → 二者都生成 `/posts/post-b/`，其中一页永久不可达。失败模式是"页面消失 + 一行 warn"，不是构建失败。
- 修: 在 `getStaticPaths` 汇总前先建立 reservation 集合（静态页名 + `posts/<id>` + alias + permalink + 分页号），重复即 `throw new Error(...)`，让构建期失败；这是两行判断，不需要抽象。
- 不修: 在文档里列保留字，并接受 conflict 只 warn（则仓库应显式把 `prerenderConflictBehavior` 设为 `"error"`）。
- 证据标签: VERIFIED_STATIC（Astro 去重逻辑 + 两份 `getStaticPaths` 无校验）
- verification done: 读两个路由 60-145 行、Astro `generate.js:100-150`；未运行构建。

### F4 permalink 双路由 + 全站无 `<link rel="canonical">`，同文双份可索引 [该改]
- 位置: `src/layouts/Layout.astro:60-62`、`src/layouts/Layout.astro:129`、`src/layouts/Layout.astro:140`、`src/pages/[...permalink].astro:195`、`src/pages/[...permalink].astro:197-217`、`src/pages/posts/[...slug].astro:202`
- 问题: `Layout.astro:60-62` 由 `Astro.site + Astro.url.pathname` 算出自指 `canonicalUrl`，但全仓没有任何 `<link rel="canonical">`（`grep -rn 'rel="canonical"' src` 无结果），只有 `og:url`(129) / `twitter:url`(140)。`permalinkConfig.enable=true`（或任意文章写 `permalink`）时，`/posts/<id>/` 与 `/<permalink>/` 两个路由都构建，各自 `og:url` 指向自己；JSON-LD（`[...permalink].astro:197-217`）只有 headline/author/date，没有 `url` / `mainEntityOfPage`；`sitemapFilter` 也不去重，两条 URL 都进 sitemap。`canonicalPostUrl = getPostUrl(entry)`（`:195`）只给 Umami/分享/评论用，没进 `<head>`。
- 触发/影响: 任一篇带 `permalink` 后 build，`dist/sitemap-0.xml` 同时出现 `/posts/x/` 与 `/x/`，两页 HTML head 完全相同且都无 canonical → 搜索引擎按重复内容处理，权重被拆分；评论/统计已经按 permalink 归并，说明"唯一 URL"事实上存在但未告诉爬虫。
- 修: `Layout.astro` 增加 `<link rel="canonical" href={canonicalUrl}>`，并把 post 页的 `canonicalPostUrl` 通过 prop 传进去（当前 `og:url` 也应改用同一个值）。
- 不修: 若双路由只作为历史别名，则别名不应进 sitemap（需要 sitemap 过滤），否则同等代价下应只生成一条 URL。
- 证据标签: VERIFIED_STATIC
- verification done: `grep -rn 'rel="canonical"' src` 无命中；读 `Layout.astro:55-145`、JSON-LD 块；未运行构建。

### F5 12 个 feature 页用 `Astro.redirect` 关闭，静态产物是 200 + meta-refresh 空壳 [可改]
- 位置: `src/pages/about.astro:11-13`、`src/pages/albums.astro:9-11`、`src/pages/anime.astro:13-15`、`src/pages/compass.astro:13-15`、`src/pages/devices.astro:10-12`、`src/pages/friends.astro:9-11`、`src/pages/games.astro:11-13`、`src/pages/moments.astro:12-14`、`src/pages/projects.astro:10-12`、`src/pages/series.astro:15-17`、`src/pages/skills.astro:10-12`、`src/pages/timeline.astro:10-12`；对照 `src/pages/series/[slug]/index.astro:26-30`
- 问题: 静态构建对"3xx 且 body 为空"的页面会调用 `redirectTemplate()` 并写入 `dist/<page>/index.html`（`generate.js:409-436`），静态托管把它当 200 返回。项目自己在 `series/[slug]/index.astro:26-30` 明确记录了这个行为（"a redirect still emits a page … would answer 200 with a meta-refresh stub"）并在 `getStaticPaths` 返回 `[]`；其余 12 个页面没有跟进，仍是 frontmatter 里 `return Astro.redirect("/404/")`。
- 触发/影响: `skillsConfig.enable=false` 构建 → `dist/skills/index.html` 存在，`/skills/` 返回 200 + meta refresh，而 sitemap 已把它排除（`sitemapFilter.ts:17-29`）→ 状态自相矛盾：既不是 404，也不在 sitemap。同类页面被 `llms.txt` 的 `corePages`（默认含 `/about/`）等清单引用时会指向 200 空壳。
- 修: 与 `series/[slug]` 统一——把 `enable` 判定移到构建期（`getStaticPaths`/集成里不注册路由），或在构建期直接产出 404；不要依赖运行期 redirect。
- 不修: 接受 200 空壳，但应同步回退 `series/[slug]/index.astro:26-30` 的注释与实现，避免两套语义并存。
- 证据标签: VERIFIED_STATIC（Astro `generate.js` + 仓库内既有注释）
- verification done: `grep -n "Astro.redirect" src/pages/*.astro` 得 12 处；读 Astro 构建源码 395-445；未运行构建。

### F6 `/tags/` 顶部统计把多标签文章重复计数 [可改]
- 位置: `src/pages/tags.astro:18-19`、`src/utils/content-utils.ts:126-139`
- 问题: `totalPosts = tags.reduce((sum, tag) => sum + tag.count, 0)`，而 `tag.count` 是"该标签被多少篇文章使用"（`content-utils.ts:127-131` 逐 tag 自增），一篇文章有 N 个 tag 就贡献 N。文案是 `${totalPosts} ${i18n(I18nKey.postsCount)}`，`postsCount` 在 `src/i18n/languages/en.ts:205` 是 "posts"、`zh_CN.ts:196` 是 "篇文章"。
- 触发/影响: 任意多标签文章（默认示例文章即如此）打开 `/tags/`，副标题 "N 个标签 · M 篇文章" 的 M 大于站内实际文章数；`/categories/` 用同一算法（`categories.astro:17-21`）但因为 category 单值所以不会错，二者并列出现时数字口径不一致更明显。
- 修: 用 `(await getSortedPosts()).length` 替换求和（或按 post id 去重），一行改动。
- 不修: 把文案改成"标签引用次数"，但 `postsCount` 被多处复用（SiteStats 等），不建议为此改 i18n 语义。
- 证据标签: VERIFIED_STATIC
- verification done: 读 `tags.astro` 全文、`content-utils.ts:121-140`、`en.ts:205`；未运行页面。

## Feature / lean / standards notes

- 开关默认值（实测取值）：`permalinkConfig.enable = false`（`src/config/permalinkConfig.ts:10`）、`llmsConfig.enable = true` / `generateFull = true`（`llmsConfig.ts:53,60`）、`albumsConfig/seriesConfig/momentsConfig.enable = true`（各自 `:5`）、分页 `pageSize: 8`（`postListConfig.ts:22`）。关闭页清单 12 项在 `sitemapFilter.ts:15-30`，与 F5 的 12 个 redirect 页一一对应；`archive/rss/atom/tags/categories/404` 无开关。
- 模板重复：`src/pages/posts/[...slug].astro`（443 行）与 `src/pages/[...permalink].astro`（436 行）除 import 与 `getStaticPaths` 外逐行相同（diff 仅这两块），约 420 行双份——JSON-LD、加密分支、评论/统计 path、版权、系列卡都在两份里。任何单侧修复（如 F4 的 canonical、#63 的转义）必须改两处，是本次审计里最明确的可维护性风险。
- 不可达/死代码：`albums/[id]/index.astro:27` 的 `findAlbum` 回退（path 由 `getStaticPaths` 提供）；`series/[slug]/index.astro:38-40` 的 redirect（`:30` 已 `return []`）；`llms.txt.ts:15` / `llms-full.txt.ts:15` 的 `"https://shirone.mysqil.com"` 兜底（集成总会注入 site，`src/integration/index.ts:403`，该常量不可达且是错误域名隐患）；`src/data/{devices,projects,skills,timeline,friends}.ts` 导出的 `getDevicesList/getProjectsList/getSkillsList/getTimelineList/getShuffledFriendsList` 在 `src`/`tests` 中除定义外无引用（页面走 `@utils/feature-data` 的 resolver）。
- 死 props：`moments.astro:44-45` 计算并传 `avatarWidth/avatarHeight`，`src/components/organisms/MomentSection.svelte` 只读取 `name/avatar/url`（`:26`），两个字段无消费者。
- 源码乱码：`[...permalink].astro:416-417`、`posts/[...slug].astro:423-424` 的中文注释已被替换为 `?`（文件本身是合法 UTF-8，但 "reduced-motion" 之外的语义全部丢失）。
- 配置漂移（潜在）：`llms.txt` 的 `corePages` 默认含 `/about/` 等，但生成时不与 `getDisabledPages()` 交叉过滤 → `aboutConfig.enable=false` 时 llms 清单仍指向 F5 的 200 空壳；`robots.txt.ts:7` 硬编码 `sitemap-index.xml` 且是唯一使用 `import.meta.env.SITE` 的页面（其余用 `siteConfig.site`/`Astro.site`），`site` 配空串时 `new URL(..., undefined)` 会在模块求值期抛错。
- 测试缺口（与上面 findings 对应）：`tests/site/llms.spec.ts` 无 `enable=false` / `generateFull=false` 用例（F2 只有静态构建能暴露）；`tests/site/albums.spec.ts` 只覆盖公开相册与加密解锁，无 `hidden: true` 用例（F1）；`tests/permalink-utils.test.mjs` 只测 URL 生成与优先级，无冲突/唯一性用例（F3）；12 个 feature 页的 `enable=false` 构建产物（F5）无任何测试。

## Coverage exceptions

无。manifest 40 个路径全部存在且为文本；`src/data/anime-snapshots/.gitkeep` 为 0 字节 VCS 占位文件，按空文件计已读（`stat -c %s` = 0）。
