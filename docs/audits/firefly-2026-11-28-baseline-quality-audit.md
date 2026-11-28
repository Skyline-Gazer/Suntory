# Firefly 基线质量审计报告（Track A · 全量基线）

- **对象**：CuteLeaf/Firefly（https://github.com/CuteLeaf-com/Firefly）
- **基线**：master @ `5de25c40cf3778451107dd2508e869536dac27ad`（observed 2026-11-28；tree `4ce31633…`；556 受控文件）
- **环境**：Linux x64，Node v24.22.3，pnpm 12.23.0（corepack，`packageManager` 钉扎），隔离克隆 `/home/ian/workspace/firefly-audit`
- **方法**：复用 Shirone 基线审计方法论（严重度 必改/该改/可改 × 证据等级 VERIFIED_RUNTIME/VERIFIED_STATIC/INFERRED/NOT_VERIFIED × 全文件覆盖矩阵）；Shirone 126 条仅作类别交叉校验，逐条前例映射见 register 第六节（FF-1/4/5/6/7/12/13/15/18/20/25/30/34 有对应；FF-2/FF-3 为 Firefly 特有）
- **发现明细**：`docs/analysis/firefly-2026-11-28-findings-register.md`（FF-1…FF-46 + 否决清单）
- **状态**：六路深扫（Features/Utils/CoreUi/Platform/RoutesScripts/Plugins）全部裁决并入，register 状态「完整」；本报告为**完整审计**

## 1. 执行摘要

Firefly 工程质量总体良好：`astro check` 263 文件 **0 错误 0 警告**；冷构建 exit 0（61s，含 8 步后处理链）；唯一测试套件 **8/8 通过**；构建产物零明文泄漏（加密文章、草稿均正确隔离）；RSS XML 防护（escape + CDATA 拆分）扎实；内联脚本压缩器（`minify-inline-scripts.ts`）防御到位；Swup 容器边界与持久壳生命周期处理正确（Header/Footer/FloatingControls 均在容器外，重绑守卫到位）。

但存在 **3 项必改**：

1. **Memos 动态流 XSS**（FF-1）：远端 HTML 未 sanitize 直入 `innerHTML`，且同仓库 feed 路径已有 sanitize 先例——纯遗漏；
2. **加密文章 AES-GCM nonce 复用**（FF-2）：salt/IV 由 (密码, slug) HMAC 确定性派生，重编译产物密钥流逐字节相同（已运行时实证），破坏机密性与认证性；
3. **pnpm 供应链策略 × 平台包镜像滞后**（FF-3）：`@mermanjs/*0.11.0` 三个平台二进制被 `minimumReleaseAge` 校验阻断，镜像用户新克隆**安装即失败**（仓库已有 exclude 先例未跟进）。

另有 9 项该改（密码会话缓存、sitemap/llms.txt 暴露受保护文章、CI 验证的产物≠部署产物、`pagination.responsive` 死开关、pagefind 加载失败卡死、下拉菜单 ghost tab stop、TOC innerHTML 注入、NSFW 过滤大小写失配、单 spec 覆盖全主题），20 项可改集中在子路径部署一致性、feed 哨兵、监听器泄漏与构建重量。

**对 Shirone 集成（#36）的关键输入**：FF-1/2/3/5/6 属于合并前必须处置的风险面；功能面 30+ 项均为配置门控，零负担原则在关闭态经运行时验证成立（见 §5）。

## 2. 运行时验证记录（VERIFIED_RUNTIME）

| 项 | 命令/操作 | 结果 |
|----|-----------|------|
| 安装 | `corepack pnpm install --frozen-lockfile`（默认 npmjs 经 env 覆盖失败后） | **exit 1**：`ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION` ×3（@mermanjs 平台条目 registry manifest 缺版本）；npmmirror full/corgi manifest 实证无 0.11.0 |
| 安装（显式 flag） | `… --registry=https://registry.npmjs.org/` | **✓ 1377/1377 策略通过，exit 0** ——失败面锁定为镜像/缓存滞后而非 npmjs 必然 |
| 冷构建 | `corepack pnpm run build` | exit 0，61s（github cards→lqip→vndb covers→astro build→prune-pio 15.26MiB→subset→minify→pagefind 18 页索引） |
| 增量 | `astro build --force` | 25s |
| 类型检查 | `astro check` | 263 files，**0 errors / 0 warnings**（takumi 字体警告为日志噪声，OG 图实测渲染正常） |
| 测试 | `corepack pnpm exec playwright test` | **8 passed（44.7s）**；先前「webServer exit 1」为本机残留 preview 守护劫持 `astro preview` 单实例，`astro preview stop` 后正常——非仓库缺陷 |
| 加密实证 | 改正文一处→重建→解码 `data-encrypted` | salt/IV 逐字节相同（IV=`a14cab6479cf9f60bb663979`），首处差异第 28 字节（tag）→ FF-2 坐实 |
| 浏览器流 | session `ff-095680cc55fb`：首页/Swup 客户端导航（0 console error）/加密门（错密提示、`123456` 解锁、无明文入 HTML）/search→pagefind 出结果//archive 标签过滤命中 1 篇/移动 375×812 无横向溢出/404 自定义页/OG 卡片渲染完美（CJK 无豆腐）/折叠下拉 Tab 探针命中 9 个 ghost tab stop（FF-9 坐实） | 全部通过或按预期复现 |
| 路由普查 | ~26 条路由 | 除 `/tags/x/`、`/categories/y/` 404（**设计如此**：查询式归档路由）外全部 200；`/og/<slug>.png` 存在 |
| 暴露面 | `dist/sitemap-0.xml`、`dist/llms.txt`、RSS/atom、pagefind 索引 | 密码文章入 sitemap+llms.txt（FF-5）；RSS 仅占位正文；pagefind 无明文；草稿全隔离 |

## 3. 跨源足迹（零负担验证，页面加载时）

| 页面 | 第三方请求 |
|------|-----------|
| home / guestbook / dynamic / projects / gallery / booknav(首页态) | 无 |
| post 页 | `avatars.githubusercontent.com`（profileConfig 作者头像） |
| about | 同上 + **运行时** `api.github.com/repos/saicaca/fuwari`（star 组件；与构建期 generate-github-card-data 双轨，FF-31） |
| sponsor | `weavatar.com`（贡献者头像） |
| booknav 页 | `a.favicon.im`（逐链接 favicon，FF-31） |
| comment=`none`、analytics 关闭 | 0 请求 0 DOM 足迹 ✓ |

## 4. 覆盖矩阵（556 受控文件）

| 目录 | 文件数 | 覆盖方式 | 状态 |
|------|--------|----------|------|
| src/components | 125 | CoreUiScout 全读 + FeaturesScout 深读（加密门/评论/分析/分页等）+ 自读（EncryptedContent、DropdownItem、TabNav）+ 运行时探针 | ✅ |
| src/utils | 50 | UtilsScout 49 全读 + 1 skim；自读复核 crypto/feed/url/content/toc/date/fetch-dedup/nsfw/memos | ✅ |
| src/pages | 32 | RoutesScriptsScout 全读并入（rss.xml/search/posts/bilibili/sponsor/[...page] 等）+ 自读复核关键行 + 运行时路由普查 | ✅ |
| src/plugins | 21 | PluginsScout 19 全读 + 2 skim（panzoom 脚本动画段、死文件尾段，无结论依赖）；关键行自读复核（btoa/center/reading-time/excerpt/panzoom guard、死文件 grep 零引用） | ✅ |
| src/config | 26 | 自读（siteConfig/gallery/font/effects/music/sidebar/pio…）+ scout 交叉 | ✅ |
| src/content | 39 | content.config.ts schema 审计已并入；39 个内容文件为数据非逻辑，按 frontmatter 实码 char 校验（draft/password/hint）+ 构建产物与路由普查抽样覆盖 | ✅(配置+抽样) |
| src/types | 33 | 纯类型文件；spot-check（vndb.ts 等被 FF 引用处全复读） | ✅(类型) |
| src/styles | 31 | 清单+关键文件 skim（17 文件零 !important；!important 集中于 markdown 覆盖层，主题惯例）；`variables.styl` token 抽查 | ✅(略读) |
| src/i18n | 9 | FeaturesScout 全读（Translation 全映射类型 ⇒ 缺键为 TS 错误）+ 硬编码集定位 | ✅ |
| src/layouts | 2 | Layout.astro / MainGridLayout.astro 全文自读 + 运行时 | ✅ |
| src/workers / src/icons / src/constants | 1/1/5 | sakura.worker 全读（FF-17）；constants spot（icon.ts）；`icons-data.json`/`github-card-data.json`/`lqips.json` 为受控生成数据（排除理由：生成物） | ✅ |
| scripts | 12 | RoutesScriptsScout 深读（generate-lqips/new-post/subset-fonts 等）+ 自读 minify-inline-scripts（防御到位）、site-root、prune-pio | ✅ |
| docs / .github / root | 15/9/22 | PlatformScout + 自读 workflows（FF-6） | ✅ |
| public | 104 | 二进制资产排除制（pio 15MB、gallery、fonts）；字体缺档实证（FF-22） | ✅(排除项见 register) |
| pnpm-lock.yaml | 1 | 结构性 diff（FF-3 证据源） | 排除(锁文件) |

## 5. 功能清单与修剪就绪度

推荐等级：**CORE** 保留 / **OPTIONAL** 已配置门控可裁剪 / **EVALUATE** 集成时需决策 / **REPLACE** 建议替换实现。非删除决议，仅供 #36。

| 功能 | 门控位置 | 构建期/运行期 | 外部端点 | 推荐 |
|------|----------|----------------|-----------|------|
| 文章/归档/标签/系列/搜索(pagefind)/RSS/atom/sitemap/robots/OG 生成 | `siteConfig`、`astro.config.mjs` | 构建期 | 无 | CORE |
| 密码文章 | frontmatter `password` | 构建+运行 | 无 | CORE（先修 FF-2/4/5） |
| 草稿/精选 | frontmatter | 构建期 | 无 | CORE |
| Swup 导航、沉浸阅读、全屏壁纸、TOC×3、显示设置、音乐播放器+悬浮歌词、樱花/波纹特效 | `displaySettingsConfig`/`effectsConfig`/`musicConfig` | 运行期 | 无 | CORE/OPTIONAL（特效为 OPTIONAL） |
| 评论 Giscus/Artalk/Disqus/Twikoo | `commentConfig.type` | 运行期 | giscus.artalk 等官方 | OPTIONAL（关闭态零足迹 ✅） |
| 分析 Google/51la/Umami/Clarity | `analyticsConfig.enable` | 运行期 | 各官方 | OPTIONAL（关闭态 ✅） |
| 动态页 + Memos 侧栏 | `dynamicConfig`/`memos.apiUrl` | 运行期 | Memos 实例 | EVALUATE（FF-1 XSS 未修前不得默认开） |
| 相册（含加密相册） | `galleryConfig` + `public/gallery` | 构建+运行 | 无 | CORE/OPTIONAL |
| 项目页 GitHub 卡片 | `projects-utils` + `generate-github-card-data` | 构建期 | api.github.com | EVALUATE（与 about 运行期 star 双轨 FF-31） |
| 书签导航 | `booknavConfig` | 运行期 | a.favicon.im | REPLACE（favicon 本地化/首字母回退） |
| 赞助页 | `sponsorConfig` | 运行期 | weavatar.com | EVALUATE |
| 追番 bangumi/bilibili/VNDB/MAL | `src/config` 各段 | 运行期 | 各家 API | EVALUATE（FF-11 NSFW 失配；bilibili console 噪声 FF-29） |
| Live2D（pio）/Spine | `pioConfig.enable` | 运行期 | 无（本地 15MB 资产 FF-24） | OPTIONAL（关闭态 dist 仍含 652KB 死 chunk FF-23） |
| 代码组/mermaid/plantuml/katex | `markdown` 各开关 | 构建+运行 | 无（mermaid 经 @mermanjs 本地渲染） | CORE/OPTIONAL（mermaid 与 FF-3 绑定） |
| 邮箱保护 `data-encoded-email` | 全局 | 运行期 | 无 | CORE（实测工作） |
| NSFW 门 | `nsfwConfig` | 运行期 | 无 | CORE（修 FF-11 后） |
| llms.txt / pagefind / LQIP / 字体子集 / 内联压缩 / pio 剪枝 | `scripts/` 8 步链 | 构建期 | 无 | CORE（CI 需跑全链 FF-6） |
| i18n 七语 | `src/i18n` | 构建+运行 | 无 | CORE（硬编码集 FF-25） |

## 6. Lean 统计

- 代码量：`src`+`scripts` 47,960 行 / 全仓库文本 73,289 行（556 文件）。
- 依赖：`dependencies` 69 个——icon 集/astro 集成等经引用核实均在用；`tsx`/`typescript`/`@astrojs/check`/`@types/*`/`wrangler` 属构建期错位（FF-30）。
- 重量：public/pio 15MB git（FF-24）；translation.js 144KB 全语言每页加载 + 652KB 死 chunk（FF-23）；构建期 prune 15.26MiB 说明产物侧已自律。
- `Lean: -~60 行可直接删（死分支/重复 render/双轨 star 之一）, -5 deps 可移 dev, -15.2MB git 外链化`。

## 7. 集成敏感面（提交 #36）

1. **安装策略**（FF-3）：Suntory 若引入 @mermanjs 系依赖，须同步 exclude；CI 注册表选择决定成败。
2. **加密体系**（FF-2/4/5）：合并前重设计为随机 salt/IV + 会话缓存派生值 + sitemap/llms 过滤。
3. **Memos 信任边界**（FF-1）：sanitize 复用 feed 管道即可。
4. **CI 一致性**（FF-6）：验证产物=部署产物。
5. **子路径部署一致性**（FF-16/17 + sakura 路径 + 字体子集删源 FF-36）：`url()` 归一审计一次性做完。
6. **pagefind 加载器事件语义**（FF-8）：与 Shirone 侧搜索集成的事件契约需对齐。

## 8. 未检查面（Not-checked）

- Artalk `is:inline` 模块在 Swup 导航下的重执行语义（L2 线索，NOT_VERIFIED）；
- Svelte 5 runes 逐文件语义审计（仅按需读了涉事组件）；
- `src/workers/sakura.worker.ts` 绘制内核与 `waves-draw` 数学（协议面已核）；
- Cloudflare Workers 部署路径运行时（wrangler.jsonc 存在，未见 workflows 引用）；
- Playwright 快照/视觉回归（仓库无本地基线，跳过比对）;
- sanitize-html 逐属性策略变更风险（FF-19 只记录现状）；
- Windows/macOS 构建对等（仅 Linux 实证；pio/prune 平台差异未测）；
- subset-fonts 改写/删源行为未执行非 root base 构建验证（FF-36/37 定级 INFERRED）；
- `plantuml-theme-switch.js:89-105` MutationObserver/`astro:page-load` 监听生命周期（INFERRED，需多导航运行时确认，守卫存在）；

**结论**：基线可用、门禁意识在位，但 FF-1/2/3 修复前**不建议**作为 Shirone 合并源头发布；三项修复合计预计 <80 行 diff。
