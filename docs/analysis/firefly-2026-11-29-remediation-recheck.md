# Firefly 修复前复核 Ledger（2026-11-29）

> 关联：`firefly-2026-11-28-findings-register.md`（下称 Register）、`firefly-2026-11-28-baseline-quality-audit.md`（报告）、`2026-11-28-upstream-tracking-analysis.md`（Track C）。
> 基线：CuteLeaf/Firefly @ `5de25c40cf3778451107dd2508e869536dac27ad`（upstream/master，零漂移）。
> 本文件属 `audit-and-analysis` 工作文档分支，不并入产品分支（rules/project-rules.md §13）。

## 一、范围与方法

对 Register 全部 46 项（必改 3 / 该改 14 / 可改 29）+ 10 类否决线索做三维复核：

1. **有效性**：缺陷是否成立（运行时实证优先）。
2. **严重度/类别**：是否需调整轨道。
3. **修复可行性**：定位是否精确到可改（行号、导出性、依赖面）。

方法：

- 纯函数确定性 harness：`esbuild` 打包 `crypto-utils.ts` / `nsfw-utils.ts` / `date-utils.ts` / `rehype-mermaid.mjs` / `rehype-plantuml.mjs` / `rehype-email-protection.mjs` 与 `remark-parse@11.0.5`/`unified@11.0.5`/`unist-util-visit@5.2.0`/`hastscript@9.0.3`/`hast-util-from-html@2.1.0`（`@mermanjs/*` 以抛错 stub 替代——命中即抛，足以证明匹配路径；FF-46 的 `?raw` 导入无法 bundle，维持静态证明）。
- 真实构建实证：`firefly-audit` clone 上改 `astro.config.mjs:74` `base:"/firefly/"` 后 `corepack pnpm run build`（FF-36）。
- 生产产物 grep：`dist/sitemap-0.xml`、`dist/llms.txt`、`dist/index.xml`、`dist/feed/atom.xml`、`dist/api/allPostMeta.json`、`dist/pagefind/**`（FF-5）。
- 跨构建密文比对：同参数两次 `encryptContent` → salt/iv 逐字节相等（FF-2）。
- 只读侦察 subagent：Feed/加密契约、外部数据源、客户端生命周期、产品契约（FF-18/19/2/4、FF-11/14/29/31、FF-20/44、FF-31）。
- `pnpm run check`、`npx.cmd astro check`、`playwright test tests/site/*.spec.ts`（8/8，44.7s）复跑。

临时 harness 与临时分支已全部删除；`firefly-audit` porcelain 恢复为空、仍在 `master` @ `5de25c4`。

## 二、46 项三维复核表

轨道缩写：SEC Security / PSE Privacy&SEO / TCL Toolchain&CI / CFG Config&Taxonomy / CLS Client Lifecycle / A11y Accessibility / EXT External Data / MDF Markdown&Feed / BAS Build&Assets / DDL Docs&Lean / PD ProductDecision。

| ID | 原判 | 复核结论 | 三维（处置 / 证据 / 轨道） |
|----|------|----------|---------------------------|
| FF-1 | 必改 VERIFIED_RUNTIME | **CONFIRMED** | 修复+回归测试 / RUNTIME / SEC |
| FF-2 | 必改 VERIFIED_RUNTIME | **CONFIRMED**（跨构建确定性复确） | 修复+验证矩阵 / RUNTIME×2 / SEC |
| FF-3 | 必改 VERIFIED_RUNTIME | **CONFIRMED**，根因精确化（见 §五.3） | 锁文件/镜像策略修复 / RUNTIME / TCL |
| FF-4 | 该改 VERIFIED_STATIC | **CONFIRMED** | sessionStorage 明文→派生密钥/密封 / STATIC+READBACK / SEC |
| FF-5 | 该改 VERIFIED_STATIC | **CONFIRMED + 扩围**（暴露面见 §三.1） | 文档/配置口径 + 暴露清单 / RUNTIME(grep) / PSE |
| FF-6 | 该改 VERIFIED_STATIC | **CONFIRMED** | CI 产物路径 / STATIC / TCL |
| FF-7 | 该改 VERIFIED_STATIC | **CONFIRMED** | 死配置移除或实现 / STATIC / CFG |
| FF-8 | 该改 VERIFIED_STATIC | **CONFIRMED** | 修复 / STATIC / CLS |
| FF-9 | 该改 VERIFIED_RUNTIME | **CONFIRMED** | inert/hidden / RUNTIME / A11y |
| FF-10 | 该改 VERIFIED_STATIC | **CONFIRMED** | 正文属性同样转义 / STATIC / SEC |
| FF-11 | 该改 VERIFIED_STATIC | **升 RUNTIME**（大小写/尾空白实测 false） | 词表归一 / RUNTIME / EXT |
| FF-12 | 该改 VERIFIED_RUNTIME | **CONFIRMED**（全仓仅 1 spec，8/8） | 补单测范围 / RUNTIME / TCL |
| FF-13 | 该改 VERIFIED_STATIC | **CONFIRMED** | schema transform 统一 trim / STATIC / CFG |
| FF-14 | 该改 VERIFIED_STATIC | **REVISED**：`formatDateToYYYYMMDD`(:19-52) 有守卫；缺陷限定 `formatDateI18n`(:55-62) 裸 `new Date` → `"Invalid Date"` 不抛 | 行号精确化 + 守卫 / RUNTIME / EXT |
| FF-15 | 该改 VERIFIED_STATIC | **CONFIRMED** | `.catch` 补挂 + 请求时序 / STATIC / CLS |
| FF-16 | 该改 VERIFIED_STATIC | **CONFIRMED** | `url()` 归一比较 / STATIC / PSE |
| FF-17 | 可改 VERIFIED_STATIC | **CONFIRMED** | 走 `url()` / STATIC / BAS |
| FF-18 | 该改 VERIFIED_STATIC | **CONFIRMED_STATIC**（机制见 §三.2；函数未导出，不做运行时单测） | 哨兵低碰撞 + 越界回吐 / STATIC / MDF |
| FF-19 | 可改 RELATED | **REVISED**：sanitize-html defaults 为 discard 模式、**保留后代文本**（非删除节点）；实际影响 = Shiki span class/style 剥离 → RSS 高亮降级 | 转 PD（显式决定 A/B/C 见 §四.1） | PD |
| FF-20 | 该改 VERIFIED_STATIC | **REVISED**：累积驱动是 `astro:page-load`（每次 init 增 1 个滚动监听，速率 ~1/导航），非「六监听/导航」；`swup:contentReplaced` 绑定为死代码（Swup 4.9.2 只派发冒号钩子） | 泄漏成立、量级修正 / STATIC / CLS |
| FF-21 | 可改 VERIFIED_STATIC | **CONFIRMED**（mermaid SSR 2× + collectPostMetas 全库重扫） | 复用首次 render 返回值 / STATIC / BAS |
| FF-22 | 可改 VERIFIED_RUNTIME | **CONFIRMED** | 删 weight 600 请求 / RUNTIME / DDL |
| FF-23 | 可改 VERIFIED_RUNTIME | **CONFIRMED**（translation ~144KB 全语言；Live2D 652KB 死 chunk） | 条件化打包 / RUNTIME / DDL |
| FF-24 | 可改 VERIFIED_STATIC | **CONFIRMED**（public/pio 15MB） | 外链/LFS 决策 / STATIC / DDL |
| FF-25 | 可改 VERIFIED_STATIC | **CONFIRMED**（NavMenu/Navbar/TabNav/footer/SharePoster/WallpaperSection） | I18nKey 十语言 / STATIC / DDL |
| FF-26 | 可改 VERIFIED_STATIC | **CONFIRMED** | 补 `type="button"` / STATIC / A11y |
| FF-27 | 可改 VERIFIED_STATIC | **CONFIRMED** | role 补齐或改名 / STATIC / A11y |
| FF-28 | 可改 VERIFIED_STATIC | **CONFIRMED**（死分支 + 越型 `null` 抛错） | 删死分支或显式三态 / STATIC / CFG |
| FF-29 | 可改 VERIFIED_STATIC | **CONFIRMED**（VNDB 结构守卫、bilibili 静默零值、生产 console） | body 守卫 + 显式降级 / STATIC / EXT |
| FF-30 | 可改 VERIFIED_STATIC | **CONFIRMED** | 移 devDependencies / STATIC / DDL |
| FF-31 | 可改 VERIFIED_STATIC | **REVISED**：about=构建期 GitHub card + 运行时 star 双轨；sponsor=weavatar.com；booknav=a.favicon.im。Scout 追加的 `forks` vs `forks_count` 推断 **REFUTED**（GitHub REST 仓库对象同时文档化 `forks` 别名） | 外部依赖披露/自托管选项 / STATIC / PD |
| FF-32 | 可改 VERIFIED_STATIC | **CONFIRMED**（`__archive__` 字面哨兵） | 前缀/Symbol 风格键 / STATIC / CFG |
| FF-33 | 该改 VERIFIED_STATIC | **CONFIRMED**；「item pubDate 1970」疑点 **CLOSED**：`src/content/posts/encrypted-demo.md:6` `published: 1970-01-02` 为 demo 故意值，非解析缺陷 | 频道级 `toUTCString()` / STATIC / PSE |
| FF-34 | 该改 VERIFIED_STATIC | **CONFIRMED** | 标题加引号转义 / STATIC / MDF |
| FF-35 | 可改 VERIFIED_STATIC | **CONFIRMED**（key 无内容哈希 → 原位换图陈旧） | key 掺内容哈希 / STATIC / BAS |
| FF-36 | 可改 INFERRED | **REFUTED（运行时实证）**：子路径构建 770/770 字体引用均带 `/firefly/` 前缀、零残留；原 INFERRED 系子串算术错误 | 结案，不进 PR / RUNTIME / （原 BAS，撤销） |
| FF-37 | 可改 VERIFIED_STATIC | **CONFIRMED**：`subset-fonts.ts:125` 只扫 `dist/**/*.html`、`:100` 剥 script/style → 运行时文本字符不在子集 | extraChars 承接 / STATIC / BAS |
| FF-38 | 该改 VERIFIED_STATIC | **CONFIRMED**（reading-time 注册序早于清理插件） | 注册序或先剥节点 / STATIC / MDF |
| FF-39 | 该改 VERIFIED_STATIC | **CONFIRMED** | 跳过 img/wiki 段落 / STATIC / MDF |
| FF-40 | 该改 VERIFIED_STATIC | **CONFIRMED** | 仅块级 img + CSS 居中 / STATIC / MDF |
| FF-41 | 可改 VERIFIED_STATIC | **升 RUNTIME**：`method:"base64"` 对非 Latin-1 邮箱抛 `DOMException InvalidCharacterError`（ascii 正常）→ 中断构建 | 编码守卫 / RUNTIME / MDF |
| FF-42 | 可改 VERIFIED_STATIC | **CONFIRMED（RUNTIME）**：``` ```Mermaid ``` 的 `lang="Mermaid"` 保留原大小写，`pipe.runSync` 后 converted=false | 大小写归一 / RUNTIME / MDF |
| FF-43 | 可改 VERIFIED_STATIC | **REVISED**：`:88-89` 用数组 `includes` = **精确成员匹配**，`["mermaid-container"]` 转换、`["x-mermaid-container-y"]` 不转换 → 「字符串子串误转」主张否决；残余价值 = 与孪生 `rehype-plantuml.mjs:42-46` 的数组/字符串双形态归一不一致（仅健壮性） | 归一化对齐（与 FF-42 同 PR） / RUNTIME / MDF |
| FF-44 | 可改 VERIFIED_STATIC | **CONFIRMED**：`diagram-panzoom-script.js:30-31,337-342` reinit 置 `pzInit="false"` 而无 `removeEventListener` → k 次失败重试留下 k 份 pointer/dblclick 处理器 + detached img 滞留 | per-init AbortController / STATIC+READBACK / CLS |
| FF-45 | 可改 VERIFIED_STATIC | **CONFIRMED**（plantuml-render-script.js 435 行零引用 + email-protection head 死分支） | 删死档/死分支 / STATIC / DDL |
| FF-46 | 可改 VERIFIED_STATIC | **CONFIRMED_STATIC**（`Math.random()` id 不可 bundle 实证，维持静态） | slug+index 决定论 id / STATIC / BAS |

汇总：CONFIRMED 39 / REVISED 4（FF-14、FF-19、FF-20、FF-31）/ REFUTED 1（FF-36）/ 结论升级 RUNTIME 4（FF-11、FF-41、FF-42、FF-43 附带）。FF-43 的「子串误匹配」子主张与 Scout 的 `forks` 推断一并否决。

10 类否决线索复核：全部维持否决。其中「`swup:contentReplaced` 永不出火」与 FF-20 的行级复核互相印证（该钩子在本仓库确为死代码，Register 已按注记处理，不单列缺陷）。

## 三、关键实证

### 1. FF-5 加密内容暴露面（`dist` 实测）

| 产物 | 证据 |
|------|------|
| `sitemap-0.xml` | 含 `/gallery/encrypted-test/`、`/posts/encrypted-demo/` 两条 URL |
| `llms.txt:22` | 列出加密文章条目 |
| `index.xml` / `feed/atom.xml` | item 元数据（title/description 占位）存在 |
| `api/allPostMeta.json` | **新增**：加密文章元数据全量外泄 |
| `archive/index.html`、`search/index.html` | 条目出现在列表/搜索索引页 |
| `og/encrypted-demo.png` | **新增**：OG 图生成 |
| `pagefind/**` | `grep -rl "encrypted-demo" dist/pagefind` = 空 → pagefind 干净（Register 主张复确） |

正文仅占位，故定级不变（该改），但暴露清单需写进修复 Issue。

### 2. FF-18 哨兵还原机制（静态行级）

`feed-utils.ts:63-76`：`@@PRE_BLOCK_n@@` 占位 → 还原回调 `protectedBlocks[n]`。正文若原样含同形文本，`n` 命中真实数组下标 → 被替换为 `protectedBlocks[0]`（首个代码块）；`n` 越界 → `undefined` 注入 RSS 正文。函数未导出（`renderFeedEntries:93-142` 内部），直接单测不可行 → 以 `VERIFIED_STATIC` 转正式缺陷，修复时改为低碰撞哨兵 + 越界 `?? m[0]` 回吐。

### 3. FF-2 跨构建确定性

`encryptContent(html, pw, slug)` 两次调用 → 16B salt 与 12B iv **逐字节相等**（`FF-2 salt equal: true iv equal: true`），与历史跨构建产物比对一致。根因：`crypto-utils.ts:11` HMAC 派生 + `:27-28` 注释自认「确定性便于缓存」。修复须含：随机 salt/IV 打包进 payload、旧格式解密兼容路径、重加密指引、残余风险说明。

## 四、Scout 裁决记录

1. **FF-19（ProductContract/Feed）**：sanitize-html `defaults` 丢弃模式保留后代文本 → 影响限于 Shiki span 的 class/style 剥离（RSS 高亮降级，pre/code 文字保留）。选项：A 保持现状并显式注明降级；B 允许 `class`/`style` 白名单子集；C 频道内改纯文本代码块。→ 转 PD 轨道，PR 中如实记录为「显式决定」。
2. **FF-31**：about 页构建期 GitHub card + 运行时 star 双轨；sponsor 用 weavatar.com；booknav 用 a.favicon.im。新增 `forks` 字段推断经 GitHub REST 文档核对 **REFUTED**（`forks` 与 `forks_count` 同为合法字段）。
3. **FF-20 / FF-44（LifecycleScout）**：行级复核后量级修正见表格；FF-44 修复方案定为 per-init `AbortController`。

## 五、结案澄清

1. **RSS pubDate 1970**：demo 文章 frontmatter 故意值（`encrypted-demo.md:6`），非日期解析缺陷；FF-33 仅频道级 `lastBuildDate` 格式坏。
2. **FF-11 / FF-42 / FF-43 / FF-41 / FF-2**：由静态推断升为运行时实证，方法见 §一。
3. **FF-3 根因**：`pnpm-workspace.yaml:6-7` 的 `minimumReleaseAgeExclude` 未覆盖 2026-11-21 发布的 `@mermanjs/*` 0.11.0 平台二进制，叠加 npmmirror 缺 0.11.0 → 镜像侧 frozen-lockfile 安装失败。属 registry/policy 交互，非 pnpm 缺陷、非锁文件损坏。
4. **FF-12**：全仓仅 1 个 Playwright spec（`tests/site/CodeGroupManager.spec.ts`，8 tests 全过）。
5. **FF-36**：REFUTED，构建实证见表格；Register 的 §六「子路径字体删源」同步撤销。

## 六、对修复轨道的影响

- BAS 轨道成员由 6 → 5（FF-36 撤销）：FF-17 / 21 / 35 / 37 / 46。
- MDF 轨道新增合并项：FF-42 + FF-43 合并为「mermaid 插件大小写/形态归一」单个 PR。
- SEC 轨道（FF-1/2/4/10）细节不进公开 Issue/PR 正文，走私有披露；无渠道则最小公开 issue（零可利用细节）。
- PD 轨道：FF-19（选项 A/B/C）、FF-31（外部依赖披露）。
- Register §六 需同步修正两处措辞：「子路径字体删源」→ 撤销；「className 子串误配」→ 改为「数组/字符串双形态归一不一致」。

## 七、验证记录

| 检查 | 结果 |
|------|------|
| `corepack pnpm run build`（base 复原前，`base:"/firefly/"`） | 成功，~38s，产物 770 处字体引用全带前缀 |
| `firefly-audit` 还原后 `git status --porcelain` | 0 行，`master` @ `5de25c4` |
| 确定性 harness `recheck2.mjs` | 已运行并删除；输出摘要见 §一、§三 |
| `playwright test tests/site/CodeGroupManager.spec.ts` | 8/8 通过，44.7s |
| Register / 报告 / Track C 所在 Suntory-audit | `audit-and-analysis`，工作区干净（本文件提交前） |
