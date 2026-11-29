<div align="center">

# Suntory

基于 [Firefly](https://github.com/CuteLeaf/Firefly) 的 Astro 7 博客产品基线。

</div>

## 项目定位

Suntory 是本仓库唯一的产品基线：以 Firefly 6.17.0（上游 `master` @ `5de25c40`）为代码事实来源，叠加两条基线修正提交，构成「已修正的 Firefly 产品基线」：

1. `968208c` — GitHub Pages 部署工作流收口（仅上游仓库触发）；
2. `1f57a0d` — 未授权第三方模型 / 音频资产清理（`public/pio/models`、`public/assets/music`）。

后续按 issue #6 继续清理了 Spine 运行时、上游个人收款码与广告图；资产来源、许可与分发闸门的权威记录见 [`docs/asset-provenance.md`](docs/asset-provenance.md)。

技术栈：Astro 7 + Svelte 5 + Tailwind CSS 4 + TypeScript 6；Biome 负责格式化与静态检查；pnpm 12.23.0（`packageManager` 锁定）、Node.js ≥ 22.23.4（`engines` 锁定）。

## 功能特性

继承 Firefly 产品能力，当前基线状态如实描述，不含尚未实现的裁剪或新增：

**核心能力**
- Astro 7 + Tailwind CSS 4 静态站点，Svelte 5 交互组件（搜索、设置面板、分页等），Swup 页面过渡；
- Pagefind 客户端全文搜索（构建产物内置索引，`pagefind.yml` 控制排除项）；
- 多语言（zh_CN / zh_TW / en / ja / ru / ko / es，`src/i18n/`）；
- 内容集合四类：`posts`（博客）、`spec`（关于/留言板等特殊页）、`dynamic`（动态/说说）、`projects`（项目卡片），定义在 `src/content.config.ts`。

**个性化**
- 壁纸模式：banner / fullscreen / overlay / none（含首屏文字、打字机、水波纹、渐变）；
- 文章列表布局：list / grid / masonry 可切换，封面位置与元信息可配；
- 侧边栏组件可编排（profile、公告、音乐、分类、标签、日历热力图等）；
- 评论系统：Twikoo / Waline / Artalk / Giscus / Disqus（`commentConfig.type` 选择）；
- 统计分析：Google Analytics、Microsoft Clarity、Umami、51la；
- 音乐播放器（Meting API / 本地音乐）、看板娘（Spine / Live2D，构建时按开关裁剪 dist）；
- 加密文章（AES-256-GCM 客户端加密）、相册、友链、书签导航、追番/游戏数据页（bilibili / MAL / VNDB / Bangumi）;
- 字体管理（Google / fontsource / bunny / fontshare / 本地，构建期子集化）、页脚 HTML 注入、360° 主题色。

## 快速开始

```bash
pnpm install          # preinstall 强制 pnpm；依赖必须走 npm 官方源（镜像源会破坏可选依赖）
pnpm dev              # 本地开发服务器 localhost:4321
pnpm build            # 生产构建（生成数据 → astro build → 裁剪 → 字体子集 → 压缩 → Pagefind）
pnpm preview          # 预览生产构建
```

内容与日常操作：

| 命令 | 用途 |
| --- | --- |
| `pnpm new-post <filename>` | 新建博客文章（时间戳 slug，pinyin 转写） |
| `pnpm new-dynamic`（`new-d`） | 新建动态条目 |
| `pnpm lqips` | 重新生成 `src/constants/lqips.json`（图片渐变占位数据） |
| `pnpm github-cards` | 重新生成 `src/constants/github-card-data.json` |
| `pnpm check` / `pnpm type-check` | Astro 诊断 / TypeScript 检查（含 `scripts/`） |
| `pnpm lint` / `pnpm format` | Biome 检查 / 格式化（会写文件，作用域 `./src ./scripts`） |
| `pnpm test:code-groups` | Playwright 浏览器测试（代码块分组，端口 4336） |

## 文档导航

| 文档 | 内容 |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | AI Agent 总纲：按任务类型读取对应文档的入口 |
| [`CLAUDE.md`](CLAUDE.md) | Claude Code 专用速览（命令 + 架构 + 约束） |
| [`docs/README.md`](docs/README.md) | 工程文档索引与维护规则 |
| [`docs/architecture.md`](docs/architecture.md) | 架构分层、Swup、i18n、生成常量 |
| [`docs/content-guide.md`](docs/content-guide.md) | 四类内容集合的 frontmatter 与创作流程 |
| [`docs/configuration.md`](docs/configuration.md) | `src/config/` 配置体系 |
| [`docs/markdown-pipeline.md`](docs/markdown-pipeline.md) | Markdown/MDX 管线与作者语法 |
| [`docs/features.md`](docs/features.md) | 功能域地图（入口文件 + 配置 + 关闭行为） |
| [`docs/deployment.md`](docs/deployment.md) | 构建管线与部署（Vercel / Cloudflare Workers / GitHub Pages） |
| [`docs/conventions.md`](docs/conventions.md) | 代码风格、命名、类型对齐、提交规范 |
| [`docs/ci.md`](docs/ci.md) | CI 工作流矩阵与当前触发状态 |
| [`rules/quality.md`](rules/quality.md) | 质量门禁与验证矩阵 |
| [`rules/safety.md`](rules/safety.md) | 安全红线与破坏性操作边界 |
| [`docs/code-groups.md`](docs/code-groups.md) | 代码块分组语法专项（上游遗留，仍准确） |

上游用户文档（主题安装、配置教程等）见 Firefly 官方文档仓库；本仓库 `docs/` 只维护工程事实。

## 部署

- **Vercel**（默认，`vercel.json`）
- **Cloudflare Workers**（`wrangler.jsonc`，设 `CF_WORKERS` 环境变量）
- **GitHub Pages**（`deploy.yml`，仅上游仓库触发，见 `docs/deployment.md`）

## 许可与致谢

- [Fuwari](https://github.com/saicaca/fuwari)（MIT © saicaca）→ [Firefly](https://github.com/CuteLeaf/Firefly)（MIT © CuteLeaf）→ Suntory。
- 本仓库保持 MIT 许可；`README.en.md` 为英文版，`docs/README.ja.md`、`docs/README.ko.md`、`docs/README.zh-TW.md` 为上游遗留的产品介绍翻译。
