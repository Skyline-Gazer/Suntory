# B-notes — Firefly 文档功能清单与已知问题

对象：`/tmp/ff-docs` @ `f4559e6`（分支主线，只读）。全部引用格式 `SHA:path:行`，可在 GitHub 上原样点开。

---

## 0. 范围与方法

- 实际目录结构：`zh/index.md` + `zh/guide/*.md`（37 篇），`en/index.md` + `en/guide/*.md`（36 篇）。**不存在** `zh/config/`、`zh/advanced/`、`zh/integration/`、`zh/faq/` 等目录（`find zh en -name '*.md'` 穷举，38/37 篇）。所以本清单的「配置章节」全部落在 `guide/` 下。
- 抽取规则（`/tmp/g2/extract2.py` → `base2.csv`，`/tmp/g2/build.py` → `B-doc-inventory.csv`）：
  1. Markdown 表格行，首列是反引号包住的配置对象名 → 一行，`config_key` = 该名（按页/锚点加作用域前缀，如 `siteConfig.links[].`、`spineModelConfig.model.`、`frontmatter.`）；
  2. 表格里的 `默认值` 单元格**原样照抄**到 `claimed_default`（`-`、`""`、`true`、`"zh_CN"` 均保留原字形）；
  3. 散文/代码块里给出的显式默认值或行为断言（如「默认开启，没有开关」「构建时渲染为静态 SVG」）→ `config_key = "-"` 的行为声明行；
  4. 同 `(lang,page,anchor,config_key)` 且 `config_key != "-"` 的重复行只保留首条（本次丢弃 1 条与表格重复的手工行）；
  5. 表格中「必填/可选」列的存在（sidebar 组件表、ad 表）说明该页表格是必填表而非默认值表，`claimed_default` 留空，未伪造默认值。
- `parity` 约定：`zh` 为 canonical。**`both` 行只写一条（来自 zh 页）**，代表 en 同页同键同默认（逐页 diff 见 §c）；只有真实差异才单独出 en 行，因此 CSV 中 `lang=en` 仅 4 行（3 页）。也正因如此，`en/guide/*.md` 的 36 篇没有逐页 100% 出现在 CSV 里，这是设计而非遗漏。
- 严重程度分级沿用项目口径：`VERIFIED_STATIC`（SHA + 路径 + 行号可复核）、`INFERRED`、`NOT_VERIFIED`。CSV 无 grade 列，本文件是分级依据。

---

## a. 页面清单与功能分组（D-00 … D-37）

zh 38 篇逐页一行；`key 数` / `行数` 只统计 zh 侧（en 差异行另计）。

| 功能 | zh 页面 | key 数 | 行数 |
|---|---|---|---|
| 文档首页 D-00 | `zh/index.md` | 0 | 6 |
| 快速开始/安装 D-01 | `zh/guide/getting-started.md` | 23 | 27 |
| 编写文章 D-02 | `zh/guide/writing.md` | 21 | 30 |
| 部署 D-03 | `zh/guide/deploy.md` | 13 | 14 |
| 更新主题 D-04 | `zh/guide/update.md` | 1 | 3 |
| 站点配置 siteConfig D-05 | `zh/guide/site.md` | 105 | 109 |
| 视图设置面板 D-06 | `zh/guide/display-settings.md` | 14 | 16 |
| 个人资料 D-07 | `zh/guide/profile.md` | 8 | 8 |
| 背景壁纸 D-08 | `zh/guide/wallpaper.md` | 35 | 44 |
| 导航栏 D-09 | `zh/guide/navbar.md` | 22 | 23 |
| 侧边栏 D-10 | `zh/guide/sidebar.md` | 22 | 22 |
| 侧边栏小组件 D-11 | `zh/guide/widgets.md` | 30 | 30 |
| 字体 D-12 | `zh/guide/font.md` | 19 | 19 |
| 代码块 D-13 | `zh/guide/code-block.md` | 10 | 11 |
| 评论系统 D-14 | `zh/guide/comment.md` | 26 | 28 |
| 封面图片 D-15 | `zh/guide/cover-image.md` | 6 | 6 |
| 文章加密 D-16 | `zh/guide/password.md` | 2 | 6 |
| 沉浸阅读 D-17 | `zh/guide/immersive-reading.md` | 4 | 6 |
| 音乐播放器 D-18 | `zh/guide/music.md` | 17 | 17 |
| Mermaid 图表 D-19 | `zh/guide/mermaid.md` | 2 | 4 |
| PlantUML 图表 D-20 | `zh/guide/plantuml.md` | 4 | 5 |
| 动态页面 D-21 | `zh/guide/dynamic.md` | 9 | 9 |
| 友链 D-22 | `zh/guide/friends.md` | 12 | 12 |
| 相册 D-23 | `zh/guide/gallery.md` | 10 | 16 |
| 哔哩哔哩 D-24 | `zh/guide/bilibili.md` | 2 | 2 |
| 打赏 D-25 | `zh/guide/sponsor.md` | 16 | 16 |
| VNDB D-26 | `zh/guide/vndb.md` | 8 | 10 |
| MyAnimeList D-27 | `zh/guide/myanimelist.md` | 7 | 7 |
| 番组计划 D-28 | `zh/guide/bangumi.md` | 7 | 9 |
| 书签导航 D-29 | `zh/guide/booknav.md` | 17 | 20 |
| 项目 D-30 | `zh/guide/projects.md` | 15 | 15 |
| 特效（樱花） D-31 | `zh/guide/effects.md` | 15 | 15 |
| 公告 D-32 | `zh/guide/announcement.md` | 11 | 11 |
| 页脚 D-33 | `zh/guide/footer.md` | 1 | 2 |
| 广告 D-34 | `zh/guide/ad.md` | 19 | 19 |
| 许可证 D-35 | `zh/guide/license.md` | 3 | 3 |
| Live2D/Spine 看板娘 D-36 | `zh/guide/pio.md` | 46 | 48 |
| 首屏闪烁排查 D-37 | `zh/guide/first-paint-flash.md` | 1 | 5 |
en 侧：`en/index.md` + `en/guide/` 36 篇，与 zh 一一对应，**唯一缺页是 `zh/guide/first-paint-flash.md`（D-37）**（`ls en/guide | wc -l` = 36）。en 只有 3 页有独立行：`en/index.md`（1 行）、`en/guide/deploy.md`（1 行）、`en/guide/announcement.md`（2 行），其余 en 页与 zh 同键同默认，故并入 `both`。

页型分布：`guide/` 下全是功能页（配置表 + 示例），没有单独「配置清单」页；`site.md` 是唯一「总配置入口」，承载 105 个 key（占全部 key 的 18.0%），`pio.md`（46）、`wallpaper.md`（35）次之。

---

## b. 文档独有声明（文档里成立，单凭文档无法验证，需代码/运行交叉核验）

以下每条都是**文档明确写出**的断言；本文件只标注「要拿什么去核」，不预判真假。

| # | 声明（照抄要点） | 出处 | 需核验对象 |
|---|---|---|---|
| B-01 | 工具链：Node.js `22.23.4` 或更高、pnpm `12.23.0`（`packageManager` 锁定） | `f4559e6:zh/guide/getting-started.md:9-10`（en 同行） | `package.json` 的 `engines.node` / `packageManager`；两处版本号形态本身可疑（Node 22.23.x、pnpm 12.23.0 均为非常规版本线，`INFERRED`：疑似被改写） |
| B-02 | 「20+ 个配置文件，自由定制站点的每一个细节」 | `f4559e6:zh/index.md:27` | `src/config/` 实际文件数 |
| B-03 | 「支持 Twikoo、Waline、Giscus、Disqus、Artalk 五种评论系统」 | `f4559e6:zh/index.md:35`；键表 `comment.type` 枚举同 5 值 `f4559e6:zh/guide/comment.md:13` | 评论组件实现里的 provider 分支 |
| B-04 | 「内置中文、英文、日文、俄文等多语言界面」 | `f4559e6:zh/index.md:37` | i18n 资源包语言集合 |
| B-05 | `lang` 支持 `zh_CN`/`zh_TW`/`en`/`ja`/`ru`/`ko`；但同页提示 `PUBLIC_SITE_LANG` 取值 `en`/`zh_cn`/`zh_tw`/`ja`/`ja_jp`/`ru`/`ko`（7 值，含 `ja_jp`）——**表与提示不一致** | `f4559e6:zh/guide/site.md:18` 与 `:32` | i18n locale 键名 |
| B-06 | `feed.contentMode` 默认 `"full"`，`"summary"` 仅摘要 | `f4559e6:zh/guide/site.md:253` | `siteConfig.feed.contentMode` 默认值 |
| B-07 | AI 站点地图 `/llms.txt` 按 [llmstxt.org](https://llmstxt.org) 自动生成（站点标题+描述+主要页面+最近文章） | `f4559e6:zh/guide/site.md:266` | 路由生成器；同时 `/rss/`、`/atom/`、`/rss.xml`、`/atom.xml` 四种订阅路径并存（同页 253 附近段落） |
| B-08 | `PUBLIC_PAGES_*` 覆盖页面开关，`true/1/on` 开、`false/0/off` 关 | `f4559e6:zh/guide/site.md:287` | `siteConfig.pages` 读取逻辑；21 个 `pages.*` 键同一张表（`#页面开关`） |
| B-09 | `imageOptimization.noReferrerDomains` 默认 `[]`，命中域名的 `<img>` 自动加 `referrerpolicy="no-referrer"` | `f4559e6:zh/guide/site.md:385`、`:395` | 图片优化插件 |
| B-10 | 加密范围：RSS/Atom **仅标题与日期，摘要置空** | `f4559e6:zh/guide/password.md:50`（`f4559e6` 已改写） | 订阅生成器对加密文章的分支 |
| B-11 | `sitemap` **不收录**加密文章页与受保护相册页 | `f4559e6:zh/guide/password.md:51`（`f4559e6` 新增行） | sitemap 过滤器 |
| B-12 | OG 图 / JSON-LD / `meta description` 用「此内容已被密码保护」占位语 | `f4559e6:zh/guide/password.md:52` | 加密文章 meta 生成 |
| B-13 | AES-256-GCM 构建时加密；PBKDF2（SHA-256，100,000 次迭代）派生密钥；浏览器 Web Crypto 本地解密，无第三方依赖 | `f4559e6:zh/guide/password.md:3`、`:63` | 加密/解密实现与迭代次数 |
| B-14 | 密码缓存在 `sessionStorage`，同会话刷新免输入，关闭浏览器清除 | `f4559e6:zh/guide/password.md:#加密范围` 行 | 前端解密组件 |
| B-15 | 「本仓库不再内置看板娘模型与 Spine 运行时」，Spine 需自行取得 Esoteric Software 授权 | `f4559e6:zh/guide/pio.md:5`（`f4559e6` 新增） | `public/pio/` 实际内容；与同页 `model.path` 示例冲突见 §d.3 |
| B-16 | 首屏闪烁根因：SSR 按 **config 的壁纸模式** 渲染，用户运行时模式存 `localStorage.wallpaperMode`，head 内联脚本同步设 `html[data-wallpaper-mode]`；生产构建 esbuild `pure` 只剥离 `console.log`/`console.debug`，诊断日志须用 `console.warn` | `f4559e6:zh/guide/first-paint-flash.md:16-23`、`:46`、`:74`、`:84`（zh 独有页） | `Layout.astro` head 内联脚本与 `astro.config.mjs` 的 `pure` 配置 |
| B-17 | 沉浸阅读仅桌面端（宽度 ≥ 1024px）可用，移动端不显示按钮 | `f4559e6:zh/guide/immersive-reading.md:23` | 响应式断点实现 |
| B-18 | 视图设置面板默认关闭，需 `enable`（默认 `false`）或环境变量 `PUBLIC_DISPLAY_SETTINGS` 开启；`overlaySwitchable` 默认 `{ opacity: true, blur: true, cardOpacity: true }` | `f4559e6:zh/guide/display-settings.md:6`、`:19`、`:59` | 面板开关与按需渲染 |
| B-19 | `CF_WORKERS` 环境变量决定是否启用 Cloudflare 适配器（仅 Workers SSR；Pages/Vercel/Netlify 不受影响） | `f4559e6:zh/guide/deploy.md:138`、`:191` | `astro.config.mjs` env 判断 |
| B-20 | `FIREFLY_BUILD_PLATFORM` 覆盖站点信息组件里的构建平台名，不设置则自动识别 | `f4559e6:zh/guide/deploy.md:192` | 站点信息组件 |
| B-21 | GitHub Pages：`siteConfig` 设 `site_url`，`astro.config.mjs` 里 `site: siteConfig.site_url`，自定义域名/`<username>.github.io` 时 `base` 免设 | `f4559e6:zh/guide/deploy.md:82-100` | 配置字段真名（文档正文先说「设置 `site`」再给 `site_url`，本身不一致） |
| B-22 | en 版 GH Pages 给完整 `.github/workflows/deploy.yml`（Node 22、`pnpm install`/`pnpm build`、upload `dist`） | `f4559e6:en/guide/deploy.md:82-131` | 见 §c-3：其中 `uses:` 四个 action 名被替换成不存在的名字 |
| B-23 | 樱花特效用户切换开关移到 `displaySettingsConfig.sakuraSwitchable`（siteConfig 里不再有） | `f4559e6:zh/guide/effects.md:#基础配置`；`display-settings.md` 表中 `sakuraSwitchable` 默认 `true` | 两个 config 文件的字段归属 |
| B-24 | 相册照片放 `public/gallery/{相册id}/`，构建时自动扫描，无需逐张配置；受保护相册走密码 | `f4559e6:zh/guide/gallery.md:5`、`:33`、`:145` | 扫描器与目录命名规则（见 §d.3 的 id/目录不一致） |
| B-25 | 书签导航 favicon 接口 `https://a.favicon.im/{domain}`，`{domain}` 占位符 | `f4559e6:zh/guide/booknav.md:16` | 组件拼接逻辑 |
| B-26 | 动态页 `apiUrl` 默认 `/api/dynamic.json`；`memos.enable` 为 true 时忽略 | `f4559e6:zh/guide/dynamic.md:53`、`:69` | 页面数据源 |
| B-27 | Meting `api` 默认「官方 API」（未给 URL）、`auth` 默认 `""`、`server` 默认 `"netease"`、`type` 默认 `"playlist"`；另有 `fallbackApis` 主 API 失败时启用 | `f4559e6:zh/guide/music.md:30-36` | 实际默认端点字符串 |
| B-28 | Mermaid 用 merman 在**构建时渲染为静态 SVG**，无客户端运行时；固定 `@mermanjs/web@0.8.0-alpha.3`；WASM 渲染不依赖 CDN | `f4559e6:zh/guide/mermaid.md:3`、`:62`、`:67` | 构建集成与依赖版本 |
| B-29 | PlantUML 固定走 `server`（默认 `https://www.plantuml.com/plantuml`），暗色注入 `!theme cyborg`，亮色 `""` 不注入 | `f4559e6:zh/guide/plantuml.md:14-16` | 渲染插件的服务端请求 |
| B-30 | 广告组件 `displayCount` 默认 `-1`（无限制），基于 `localStorage` 记录每用户显示次数 | `f4559e6:zh/guide/widgets.md:108`、`:131` | 广告组件计数键 |
| B-31 | 导航搜索方式仅 `NavBarSearchMethod.PageFind` | `f4559e6:zh/guide/navbar.md:#搜索配置`（`method` 行） | 搜索实现（VitePress 侧为 local provider） |
| B-32 | Twikoo `jsUrl` 默认「见下方」CDN，`cssUrl` 默认 `/assets/css/twikoo-custom.css` | `f4559e6:zh/guide/comment.md:#twikoo` | 具体 CDN 地址 |
| B-33 | 页脚 `src/config/FooterConfig.html` **默认开启、没有开关**：有内容就渲染，只有 HTML 注释时自动剔除，清空/删除即关闭；渲染在版权行之上 | `f4559e6:zh/guide/footer.md:#自定义内容` | 页脚组件读取逻辑 |
| B-34 | frontmatter `draft` 草稿对读者不可见、`slug` 自定义 URL；内置 KaTeX（`$…$`/`$$…$$`）；`::github{repo=…}` 卡片（示例仓库 `CuteLeaf/Firefly`）；`:spoiler[]` 隐藏文本 | `f4559e6:zh/guide/writing.md:46`、`:48`、`:120-129`、`:376`、`:405-408` | Markdown 插件链；`::github` 示例仓库名同时是 branding 遗留 |
| B-35 | 导航菜单名「未被修改则跟随 `siteConfig.lang`/`PUBLIC_SITE_LANG` 翻译，改过则原样显示」 | `f4559e6:zh/guide/navbar.md:78` | 菜单 i18n 合并策略 |

---

## c. 语言 parity（zh vs en）

逐页比对 37 对同名文件（`first-paint-flash` 无 en），en 与 zh 的表格键、默认值**逐字一致**，差异只有以下 4 处：

1. **zh 独有页**：`zh/guide/first-paint-flash.md`（D-37，开发者排查文档，5 行记录：1 key + 4 行为声明）。en 无对应文件 → `zh_only` 5 行 + 该页 `localStorage.wallpaperMode` 行。
2. **首页 CTA 不同**：`zh/index.md:17-23` 有「打赏 → `https://blog.cuteleaf.cn/sponsor/`」「QQ群 → `https://qm.qq.com/q/ZGsFa8qX2G`」；`en/index.md:17-23` 只有「Support → `https://ko-fi.com/cuteleaf`」「GitHub → CuteLeaf/Firefly」。→ `zh_only` 1 行 + `en_only` 1 行。
3. **部署页 GH Pages 段差异**：`zh/guide/deploy.md:82-100` 只有「设 `site_url`」+ `astro.config.mjs` 两段代码和 warning，**没有** workflow YAML；`en/guide/deploy.md:82-131` 有完整 YAML（`node-version: 22`、`pnpm install`、`pnpm build`、upload `dist`、`actions/deploy-pages@v4`）。→ `zh_only` 1 行 + `en_only` 1 行。⚠ 该 YAML 的 `uses:` 被替换成不存在的 action：`actions/checkout@v4`（`en/guide/deploy.md:102`）、`pnpm/action-setup@v4`（`:105`）、`actions/setup-node@v4`（`:108`）、`actions/upload-pages-artifact@v3`（`:120`）——照抄必然失败（`VERIFIED_STATIC`：文件内容即证据；正确名应为 checkout/setup-node/pnpm action-setup/upload-pages-artifact）。
4. **公告页默认值缺失**：`zh/guide/announcement.md:13` `title` 默认 `"公告"`、`:24` `link.text` 默认 `"了解更多"`；`en/guide/announcement.md:13`/`:24` 对应默认列为 `-`。→ `en_only` 2 行（`#properties`、`#link-configuration`）。

其余如 `sidebar` 的 `position`/`tabletSidebar`、`site` 的 21 个 `pages.*`、`pio` 的 46 个 key，zh/en 表格完全同构（`diff <(grep '^| `' zh/guide/x.md) <(grep '^| `' en/guide/x.md)` 无输出）。

---

## d. 已知 stale 状态

### d.1 已在 `f4559e6` 修正（当前文本为准）

| 项 | 现状 | 证据 |
|---|---|---|
| 工具链版本 | Node `22.23.4`、pnpm `12.23.0` | `f4559e6:zh/guide/getting-started.md:9-10`（en 同） |
| 加密范围表 | RSS/Atom 改为「仅标题与日期，摘要置空」，新增 `sitemap` 排除行、OG/JSON-LD 占位语行 | `f4559e6:zh/guide/password.md:50-52` |
| 加密安全边界 | 明写「口令可从源码与 git 历史读到——这是防君子机制，不是安全边界」 | `f4559e6:zh/guide/password.md:69` |
| 看板娘资产 | 新增「本仓库不再内置看板娘模型与 Spine 运行时（原演示资源因许可原因已移除）」 | `f4559e6:zh/guide/pio.md:5`（en 同） |

### d.2 仍然 stale（`f4559e6` 未改，与 Suntory 交付目标冲突）

| # | 问题 | 证据（可点击） | 性质 |
|---|---|---|---|
| S-1 | 品牌仍是上游 `Firefly`：全文 99 处 `Firefly`、**0 处 `Suntory`** | `grep -rc Firefly zh en` 汇总；最密页 `zh/guide/site.md`(9)、`zh/guide/writing.md`(8) | 品牌 |
| S-2 | 文档站自身元信息：`title: 'Firefly Docs'`、`description: 'Documentation for Firefly Astro Blog Theme Template'`、og/社交链接 `https://github.com/CuteLeaf/Firefly` | `.vitepress/config.ts:4`、`:6`、`:20` | 品牌/仓库 |
| S-3 | 页脚版权与备案：`Copyright © 2026 CuteLeaf` + `桂ICP备20005240号-7` | `.vitepress/config.ts:24` | 品牌/主体 |
| S-4 | edit 链接指向 `https://github.com/CuteLeaf/Firefly-docs/edit/main/:path`（zh/en 各一处） | `.vitepress/config.ts:116`、`:206` | 仓库 |
| S-5 | 统计脚本：umami `data-website-id: 87bc9afb-976c-42dd-9c2e-348e79779bfb`（上游站点 id） | `.vitepress/config.ts:11` | 品牌/数据 |
| S-6 | 截图是上游 UI：首页 hero `/images/1131.png`（alt `Firefly`）、快速开始首图 `![firefly](/images/1.webp)` | `zh/index.md:6-8`、`zh/guide/getting-started.md:5`（en 同） | 截图 |
| S-7 | `public/images/` 仅 3 个文件（`1.webp` 119.7K、`1131.png` 681.5K、`logo.png` 26.7K），无 Suntory 素材 | `ls -l /tmp/ff-docs/public/images` | 截图/logo |
| S-8 | 仓库链接：`update.md` 的 `upstream` 默认 `https://github.com/CuteLeaf/Firefly.git`；全文 16 处 `CuteLeaf` | `zh/guide/update.md:16`；`grep -rn CuteLeaf zh en` | 仓库 |
| S-9 | 外部站点：文档示例项目 `https://docs-firefly.cuteleaf.cn`、zh 打赏 `https://blog.cuteleaf.cn/sponsor/`、`ko-fi.com/cuteleaf`、QQ 群 `qm.qq.com/q/ZGsFa8qX2G` | `zh/guide/projects.md:62`（en 同）、`zh/index.md:17`、`zh/index.md:21-22`、`zh/guide/sponsor.md:45` | 品牌/外链 |
| S-10 | **`spineModelConfig.model.path` 默认值**：表格默认列仍是 `-`（文档未给默认值），示例仍指向上游已移除资源 `/pio/models/spine/firefly/1310.json` | `zh/guide/pio.md:23`（`model.path`）、`:163`（示例）；Live2D 同 `:82`；en 同 | 半修正：`f4559e6:5` 只加了「不再内置」说明，**未改默认值与示例路径**，示例路径指向的目录在 `public/` 下不存在（`NOT_VERIFIED`：需与 `pioConfig` 及 `public/pio/` 对照） |

### d.3 文档内部自相矛盾（与是否 stale 无关，但会误导读者）

1. **`pages.bangumi` 默认值**：`zh/guide/site.md:#页面开关` 写 `true`，`zh/guide/bangumi.md:#配置参考` 写 `false`。两处都自称默认值 → 必有一错（`VERIFIED_STATIC`：两文件行）。
2. **相册 id 与目录名**：`zh/guide/gallery.md:33` `id: "上海-2025"` 注释「对应 `public/gallery/shanghai-2025/`」，而 `:5` 的规则是 `public/gallery/{相册id}/`；后续示例（`:50`、`:62`）又用 `japan-2025`。若按规则用中文 id，目录应为 `public/gallery/上海-2025/`。
3. **部署页字段名**：`zh/guide/deploy.md:82` 说「设置 `site`」，代码块里只有 `site_url`（`:86`），`astro.config.mjs` 又引用 `siteConfig.site_url`（`:94`）。
4. **语言取值集合**：见 B-05（表 6 值 vs 提示 7 值）。
5. `zh/guide/mermaid.md:67` 说「不依赖 CDN」，而 `:3` 的对比语境里旧实现依赖 CDN —— 属表述遗留，不构成事实冲突，仅记录。

---

## e. 计数

- CSV 数据行：**653**（不含表头）；其中带具体配置键 **583** 行，**519** 个去重键；纯行为声明（`config_key = "-"`）70 行。
- 覆盖页面：**41 个**（zh 38 + en 3 个有独立差异行的页），CSV 中 zh 行 649、en 行 4。
- parity：`both` **642**、`zh_only` **7**、`en_only` **4**。
- 文档源文件页数：zh **38**（`index.md` 1 + `guide/` 37），en **37**（`index.md` 1 + `guide/` 36）。
- 唯一无配置键的页：`zh/index.md`、`en/index.md`（纯 hero/features，仅行为声明）。
- 每个 key 的 `claimed_default` 均可回读原表格行；`anchors` 全部经 `extract2.py` 的 slug 函数校验存在（0 个失效锚点，含重复标题 `#…-1` 后缀）。