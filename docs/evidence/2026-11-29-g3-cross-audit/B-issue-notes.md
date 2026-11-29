
# G3 Stream B — 184 历史 Issue 对 Suntory `9df2a1a` 现状重审

基线：`/tmp/qv-suntory` @ `9df2a1a`（`ahead 6 / behind 0`），只读。判据：**该 Issue 描述的事实在当前 Suntory 代码中是否存在/被实现**，而不是"上游是否曾合并 PR"。旧审计 `/tmp/evidence/issues-audit.md` 仅作线索，逐条重新 grep 代码取证。

## 1. 总量与判定分布

| 状态 | 数量 | 含义 |
|---|---|---|
| COVERED | 112 | 当前代码已实现/已修复，可指到具体文件行 |
| GAP | 46 | 当前产品内不存在，且属主题应有能力（非"未来想法"） |
| PARTIAL | 16 | 已有主体实现，但 Issue 指出的具体侧面仍缺 |
| UNKNOWN | 4 | 仅一张报错截图或无静态判据，无法证伪（#615/#471/#208/#131） |
| UPSTREAM_ONLY | 4 | 非主题代码问题（分发策略/平台行为/纯咨询）：#477/#378/#193/#14 |
| OBSOLETE | 2 | 问题对象已在 Suntory 被删除：`public/pio`（#357/#292，见 `docs/asset-provenance.md:22`） |
| 合计 | 184 | 编号唯一，evidence 无空值 |

OPEN/CLOSED 保持原始 `state` 字段，不参与判定。

## 2. Top 15 簇（按条目数）

| 簇 | 数 | | 簇 | 数 |
|---|---|---|---|---|
| base-path | 5 | | display-settings | 3 |
| code-block | 4 | | icons | 3 |
| series | 4 | | markdown-spacing | 3 |
| fonts | 4 | | dynamic | 3 |
| markdown | 4 | | layout | 3 |
| analytics | 4 | | comments-waline | 3 |
| music | 3 | | tags | 3 |
| toc | 3 | | | |

簇是本次为聚合而设的功能标签，不复用旧审计的 54 个功能键；同一 Issue 只归一个簇。

## 3. 与旧审计的分歧（逐条可回溯）

旧审计的判据是"上游基线 `5de25c40` 谱系内是否有修复"；本次直接看代码。以下为实质性分歧：

| # | 旧判定 | 新判定 | 依据 |
|---|---|---|---|
| #192 | PARTIAL（`!!!` 语法未支持） | COVERED | `astro.config.mjs:364` 已接 `remarkAdmonitionToBlockquoteCallout`，默认开启 |
| #608 | RESOLVED（未说明机制） | COVERED（机制已核） | `mdx()` 在 `astro.config.mjs:362` 默认继承 `markdown.processor`，MDX 与 md 共用同一管线 |
| #654 | UNVERIFIED | COVERED | `src/config/fontConfig.ts:76` local provider 的 `variants` 已支持逐字重文件 |
| #649 | UNVERIFIED | COVERED | `src/components/features/MusicManager.astro:239` 注册 mediaSession 各 action 并同步 UI |
| #91 | UNVERIFIED | COVERED | `src/pages/rss.astro` 复制按钮走 `navigator.clipboard` 并带降级 |
| #581 | UNVERIFIED | PARTIAL | 改用 Swup hooks 提前设置高度（`src/layouts/Layout.astro:75`），但侧栏仍随正文替换才更新 |
| #357 | PARTIAL（看板娘组件仍在） | OBSOLETE | Suntory 已删 `public/pio`（`docs/asset-provenance.md:22`），Live2D 能力整体不存在 |
| #378 | UNVERIFIED | UPSTREAM_ONLY | Cloudflare 图片优化属平台行为，`astro.config.mjs` 无对应开关 |
| #192/#210/#330 | PARTIAL 清单 | 分别 COVERED/PARTIAL/PARTIAL | #210 回退改为构建期 LQIP（`scripts/generate-lqips.ts`）；#330 仍只有淡入无交叉动画 |

另有旧审计列入"RESOLVED"但本次实测为 GAP 的：#711（动态时间仍硬编码 `timeZone:"UTC"`，`DynamicFeed.svelte:174`）、#644（标签换行错位仍在，`PostMeta.astro:146`）、#733（`NavMenuPanel.astro:104` 的 `max-height:60vh` + 20px 模糊未动）——旧审计对这三条本就标为上游客端问题，Suntory 未做覆盖。

## 4. 五个代表性 GAP（含锚点）

1. **#733 移动端导航抽屉性能** — `src/components/layout/NavMenuPanel.astro:104` 仍是 `max-height: 60vh` 布局动画 + `:193` 的 `backdrop-filter: blur(...)`；三个诱因（布局属性动画、毛玻璃层、子项同时展开）一个没改。上游报告 390×844 掉帧；**本次未复现**（见 G3-U5），只确认触发结构仍在。
2. **#623 行内加密块** — 只有整篇/整相册加密（`src/components/features/EncryptedContent.astro`）；`src/plugins` 无段落级密码指令，`src/content.config.ts` 也只有文章级 `password`。
3. **#616 多级分类** — `src/content.config.ts:73` 的 `category` 是单个 `string`；`PostMeta`/归档/侧栏均按扁平字段消费，改多级需要同时动 schema、taxonomy 工具与三处渲染。
4. **#424 横幅艺术字 / 字体** — `src/config/backgroundWallpaper.ts` 的 `homeText` 只有 title/subtitle 文本字段，无 font/HTML/art-text 配置；`banner-title.css` 只做 `clamp()` 排版。
5. **#269 Meting 音源扩展** — `src/types/musicConfig.ts:30` 的 `meting.server` 枚举仅 `netease/tencent/kugou/xiami/baidu`；新增音源需改类型、`MusicManager` 的 URL 构造与后端 API 约定，属跨层改动。

## 5. 方法与边界

- 每条判定至少一次 `grep`/读文件定位到具体行；`evidence` 列只写实际存在路径（脚本校验 0 缺失）。
- 无法静态判断的 4 条一律 `UNKNOWN` + `evidence=n/a`，不猜。
- 未验证视觉/运行时效果（不许构建、不许联网）：涉及"动画是否流畅""字体是否糊"的条目，只能按代码路径判断，可能比真实体验乐观/悲观一档；`PARTIAL` 多为此类。
- 旧审计的 issue 文本摘要可能与原始 body 有删减，本次以 `/tmp/g3/raw/issues.jsonl` 的 body 摘要为准。