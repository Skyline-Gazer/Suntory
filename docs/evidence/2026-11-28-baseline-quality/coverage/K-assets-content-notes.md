# K-assets-content

Counts: manifest 151, rows 151.

Scope: `src/content/**` demo content, `src/assets/**` shipped images/fonts, `public/**` media (images, audio, music, favicon, logo), album fixtures. 39 text files read in full; 112 binaries recorded as type/size/sha256 + reference graph (no byte decoding). Totals: 151 files / 65,527,275 B. Subsystem split: `public` 37,385,800 B, `src/content` 11,300,812 B, `src/assets` 16,840,663 B.

## Findings (candidate)

### F1 [该改] 入门文章里的表格演示根本不渲染（Pandoc 残缺语法）
- 位置: `src/content/posts/markdown.md:105-115`（第二处在 `:117-134`）
- 问题: `Tables can look like this:` 之后是 Pandoc pipe-table 的“降级”写法：`size material color`（`:107`）、`---`（`:109`）、三行裸文本（`:111-113`）、`Table: Shoes, ...`（`:115`），没有任何一行以 `|` 开头；全文件 `grep -n '^|' src/content/posts/markdown.md` 为空。CommonMark 下 `:109` 的 `---` 解析成 thematic break，其余行成为普通段落，注释性的 `Table:` 标题直接当正文显示。第二处 `:117-134`（“Pandoc also supports multi-line tables”）同样只有 `---` 与裸文本。
- 触发/影响: 访问 `/posts/markdown/`（系列 `markdown-syntax-guide` 第 1 篇，frontmatter `published: 2023-10-01`）时，读者看到“表格长这样：”却没有任何表格，只有一条分隔线与错位文本；这是该页唯一的表格教学。
- 修: 用仓库内已验证可渲染的 GFM 管道表重写这两段（现成写法见 `src/content/posts/encrypted-demo.md:148-155`），删掉 `Table:` 标题行；或整段删除并链接到 `encrypted-demo`。
- 不修: 表格渲染能力本身可用（`src/plugins/rehype-responsive-tables.mjs:1-25` 为每个 `<table>` 加可聚焦横向滚动容器，`encrypted-demo.md:148` 的表是活样例），所以这不是渲染器缺陷，只是内容失真——但它是读者进入 Markdown 文档的第一页。
- 证据标签: VERIFIED_STATIC（文件内无管道表格语法；渲染后果为 CommonMark 解析结论，未构建页面）
- verification done: `grep -n '^|' src/content/posts/markdown.md` 无输出；`sed -n '96,145p'` 逐行确认；对比 `encrypted-demo.md:148-155` 正确写法。

### F2 [该改] 站点 favicon 是 1.18 MB 的 webp，而仓库里 15 KB 的优化 PNG 集合被配置覆盖成死代码
- 位置: `src/config/siteConfig.ts:122-124`；发射点 `src/layouts/Layout.astro:105-106,159-163`；被遮蔽的默认集 `src/constants/icon.ts:3-40`
- 问题: `siteConfig.favicon` 只声明 `{ src: "/logo/icon.webp" }`（1,184,416 B，`public/logo/icon.webp`）。`Layout.astro:105-106` 是 `siteConfig.favicon.length > 0 ? siteConfig.favicon : defaultFavicons`，因此 `defaultFavicons` 的 8 个 `/favicon/favicon-{light,dark}-{32,128,180,192}.png`（合计 15,402 B）永远不会被引用；`Layout.astro:159-163` 只输出 `href`/`sizes`/`media`，而该条目没有 `sizes`、没有 `type`、也没有 `media` 深浅色区分，所以每个页面只得到一个 `/logo/icon.webp`。
- 触发/影响: 任意页面加载即触发浏览器取 favicon：单次 1,184,416 B，是全站每页都付的固定成本，且是 PNG 集合的 77 倍（1,184,416 / 15,402 ≈ 76.9）。同时因为缺少 `sizes`/深浅色 `media`，默认集提供的 32/128/180/192 与 dark 变体全部失效。
- 修: 把 `siteConfig.favicon` 指回 `defaultFavicons`（或等价地列出 8 个 PNG）；若要保留 webp 单图，至少补 `sizes` 与 `type: "image/webp"`，并保留 PNG 作为回退。
- 不修: webp favicon 在部分浏览器/抓取器上不被接受（无 PNG 回退），此点未在本环境验证，仅作风险提示。
- 证据标签: VERIFIED_STATIC（配置、条件表达式、发射代码与文件大小均已读）；浏览器兼容性部分为 INFERRED
- verification done: 读 `siteConfig.ts:118-126`、`Layout.astro:105-106,155-170`、`constants/icon.ts:1-45`；`stat` 得 1,184,416 B 与 8 个 PNG 合计 15,402 B。

### F3 [可改] 音乐封面两套完全相同的副本，`public` 那套无任何引用
- 位置: `public/assets/music/cover/{dazbee,hitori,xryx,cl}.webp` vs `src/assets/images/music/{同 4 个}.webp`
- 问题: 两个目录各 4 个 webp、字节总数同为 101,076 B，逐文件 sha256 相同（脚本按 manifest 全量哈希后成组比对得出）。`src/data/music.ts:20,28,36,44` 的 `cover:` 全部指向 `assets/images/music/...`（即 `src/` 侧）；`public/assets/music/cover/` 只出现在 `src/config/musicConfig.ts:59` 的注释示例里，且 `tests/site/music-widget.spec.ts:142` 明确断言渲染结果不得包含 `/assets/music/cover/`。
- 触发/影响: 无运行时错误，但 `public/assets/music/cover/` 4 个文件（101,076 B）是纯死重量；且两套同名文件并存，维护者改封面时极易只改一套而线上不变（`src/data/music.ts:11` 注释明说 cover 推荐相对 `/src`）。
- 修: 删除 `public/assets/music/cover/` 整个目录。
- 不修: 若保留是为“用户可替换 public 资源”的约定，则应在 `src/data/music.ts:11` 注释或文档里说明取舍，否则按死代码处理。
- 证据标签: VERIFIED_STATIC
- verification done: sha256 全量比对（manifest 151 文件）；`grep -rn 'music/cover' src tests` 仅命中 `src/config/musicConfig.ts:59`（注释示例）与 `tests/site/music-widget.spec.ts:142`（负向断言）；`src/data/music.ts:11-45` 逐行确认。

### F4 [可改] 演示文章仍是 Fuwari 上游内容：第三方仓库卡片 + 外部品牌标签
- 位置: `src/content/posts/markdown-extended.md:5`、`:7`、`:16`
- 问题: `description: 'Read more about Markdown features in Fuwari'`（`:5`）、`tags: [Demo, Example, Markdown, Fuwari]`（`:7`）、`:::github{repo="Fabrizz/MMM-OnSpotify"}`（`:16`）。该文章是本站已发布的帖子（`:10` `draft: false`），却把站点描述成 Fuwari 主题，并在正文渲染一张与本主题无关的 MagicMirror 插件仓库卡片。
- 触发/影响: 访问 `/posts/markdown-extended/` 时：卡片标题/描述进入文章卡与 OG/搜索摘要（`src/content/posts/guide/index.md:72` 声明 `description` 用于卡片、搜索结果与 OG）；`Fuwari` 进入站点标签体系与标签云（`guide/index.md:74`），而 `Fabrizz/MMM-OnSpotify` 的构建期 GitHub 卡片会把访问者引向无关第三方仓库。
- 修: 改 `description` 与 `tags` 为本站语义；把 `:16` 的 github 卡片换成 `::github{repo="LyraVoid/Shirone"}`（`guide/index.md` 已在用）。
- 不修: 若刻意保留上游致谢，至少应从 `tags` 移除 `Fuwari` 并替换 `:16` 的无关仓库。
- 证据标签: VERIFIED_STATIC
- verification done: `grep -n 'Fuwari\|Fabrizz' src/content/posts/markdown-extended.md`；`sed -n '1,10p'` 确认 `draft: false`；`guide/index.md:72,74` 说明字段用途。

### F5 [该改] 图片网格演示页单篇文章携带 10.98 MB 原图，最大 16048×3952，且内容图片不发 srcset
- 位置: `src/content/posts/image-grid-demo/index.md`（`:10,21,25,32,36` 声明 `:::grid` 用法）；资源 `src/content/posts/image-grid-demo/*.webp`（32 个）
- 问题: 32 个 webp 合计 10,980,048 B；7 个 >500 KB（`extreme-3.webp` 1,652,896 B / 16048×3952，`landscape-5.webp` 1,372,782 B / 12000×6576，`extreme-1.webp` 556,504 B / 2944×6400，`landscape-1.webp` 596,326 B / 2560×1600 等，尺寸由 RIFF 头解析）。渲染面只给 `<img>` 加 `loading="lazy"`、`decoding="async"` 与内联宽高（`src/plugins/rehype-markdown-images.mjs:176-192`；网格插件 `src/plugins/rehype-component-image-grid.mjs:131` 只补 `loading`）；`grep -rln 'srcset' src` 只在 7 个组件中命中（`PostCard.astro`、`Avatar.svelte`、`MomentCard.svelte`、`MomentGallery.svelte`、`BannerStage.astro`、`Profile.astro`、`music/MusicSidebarClient.svelte`），`src/plugins/` 下 0 处——正文与网格图片一律拿原图。
- 触发/影响: 打开 `/posts/image-grid-demo/` 并滚动到网格，任一视口（含 360 px 手机，格子宽约 100–360 px）都会下载上述原图；单张 16K 宽图片在格子里被 CSS 缩到几百像素。这是纯带宽/解码浪费，也是用户复制该 demo 后必然继承的模式。
- 修: 把 demo 图替换为最长边 ≤1600 px 的派生文件（体积可降至当前 1/5 以下），并在网格/正文图片节点上生成 `srcset`+`sizes`（仓库已有 `astro:assets` 的用法可复用）。
- 不修: 若坚持保留极端宽高比样例，至少单独保留 1 张小体积变体，其余压到网格实际渲染尺寸。
- 证据标签: VERIFIED_STATIC（体积/像素/插件属性均直接读得）；`srcset` 缺失在构建产物上的最终形态未验证（仓库无 `dist/`）
- verification done: `stat` + RIFF 解析 32 个 webp；`grep -rln 'srcset' src` 得 7 个组件、`grep -rn 'srcset' src/plugins` 为 0；读两个 rehype 插件的属性赋值行。

### F6 [可改] 同一篇文章中的两个不可达链接（`foo.bar`、`local-doc.html`）
- 位置: `src/content/posts/markdown.md:99-100`
- 问题: 正文写出 `[a website](http://foo.bar)` 与 `[local doc](local-doc.html)`；仓库内不存在 `local-doc.html`（全仓库无该文件），`foo.bar` 是示例占位域。同段第三个链接 `#an-h2-header` 有效（`:36` 标题 “An h2 header”）。
- 触发/影响: 打开 `/posts/markdown/` 点击“local doc”得到 404；点击“a website”离开站点到占位域。
- 修: 删掉这两句或替换为真实目标（如 `https://docs.astro.build/`、站内 `/posts/guide/`）。
- 不修: 无——这是入门文档的第一屏示例，读者会原样复制。
- 证据标签: VERIFIED_STATIC
- verification done: `grep -n 'foo.bar\|local-doc.html' src/content/posts/markdown.md`；`fd local-doc.html` 全库无结果；`grep -n '^#'` 确认锚点标题存在。

## Feature / lean / standards notes

- 文本/二进制分布：manifest 151 项中 39 个文本文件（22 篇文章页、6 条 moment、2 个 series、1 个 snippet、1 个 spec、2 个 albums 说明、4 个 album `info.json`、1 个 0 字节 `.gitkeep`），112 个二进制（webp/jpg/png/mp3/wav/ttf）。所有文本文件均已全读。
- 体积热点：`public/assets/music/url` 4 个 mp3 = 21,835,930 B（`src/data/music.ts:21,29,37,45` 按需播放，不做预加载）；`src/assets/fonts/Yozai-Medium.ttf` = 15,225,614 B，但它是构建期输入——`src/config/fontConfig.ts:140-141` 默认 `subsetting.enable: true`，`src/integration/fonts.ts:329` 产出 `*.subset.woff2`，因此 15.2 MB 不进客户端；`src/content/posts/image-grid-demo` 10,996,621 B（F5）；`public/images/albums/AcgExample` 9,415,734 B。
- 相册重复字节（非缺陷，但属仓库冗余）：`AcgExample/05.webp` 与 `14.webp` 同哈希（各 323,436 B）；`AcgExample/01.webp` = `HiddenExample/hidden_01.webp`（399,554 B）；`AcgExample/03.webp` = `HiddenExample/hidden_02.webp`（286,146 B）；两个 `cover.webp` 同哈希（865,776 B）。`HiddenExample` 复用 `AcgExample` 的照片应是刻意的隐藏相册演示。
- 相册封面路径漂移：`src/types/animeConfig.ts:28` 声称 local 模式把封面下载到 `public/assets/anime/covers/`，实际 `scripts/anime/sync.mjs` 只写 `src/data/anime-snapshots` 快照（`scripts/anime/sync.mjs:97-205`），`public/assets/anime/covers/` 只有 0 字节 `.gitkeep`；已提交的 5 个封面平铺在 `public/assets/anime/*.webp`，由 `src/data/anime.ts:50,63,76,89,102` 引用。
- 内容引用完整性：对 `src/content/**/*.md*` 中所有本地图片路径与站内链接做了存在性核对，除 F6 两处外无缺失；moment 图片（girls-roll 7 张、girls-trio 3 张、scenery 4 张、night 1 张，共 15 张）全部被 `src/content/moments/*.md:8-19` 命中。
- 演示内容覆盖：19 个 Markdown 扩展演示页（admonitions、annotations、collapse-panels、marker-highlights、option-groups、spoilers、steps、video 等）frontmatter 正常、`draft: false`；唯一 `draft: true` 是 `src/content/posts/draft.md:6`（`published: 2022-07-01`），且 `:15-22` 的示例代码里 `published: 2024-01-11T04:40:26.381Z` 与正文日期不一致（仅示例）。`mdx-showcase.mdx:5` 的 `image: ""` 为空字符串，卡片无封面，无害。
- 无测试覆盖的演示特性：`markdown-fields.md`、`content-annotations.md`、`collapse-panels.md`、`option-groups.md` 的语法在 `tests/` 中无同名 fixture 引用（`grep -rl` 无命中）；这些页面的正确性只能靠人工。
- `guide/index.md` 文档的可用性：`src/content/posts/guide/index.md` 214 行覆盖 frontmatter、加密、媒体；其内提到的 `pnpm new-post` 由 `package.json` `scripts.new-post` 提供（`scripts/new-post.js`），不是空承诺。

## Coverage exceptions

无。151 行全部为 `REVIEWED_FULL`（39 个文本，含 0 字节 `.gitkeep` / `full-read`）或 `REVIEWED_BINARY`（112 个二进制 / `metadata+reference`，按 `file` 类型、字节数、sha256、引用点核对，未解码图像/音频字节）。
