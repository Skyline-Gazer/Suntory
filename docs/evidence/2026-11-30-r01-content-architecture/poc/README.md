# R1 Isolated PoC — Content Architecture (disposable)

一次性研究 PoC，验证 `suntory-theme` 内容契约在独立 Consumer 中的 Astro-native 可行性。
不是产品代码；不链接任何 workspace；主题通过**真实 npm tarball** 安装。

- 固定工具链：Node v24.22.3、npm 11.19.1、pnpm 10.34.9/11.28.2、`astro@7.4.13`（npm `latest` dist-tag，2026-11-30 复核）。
- 主题桩包 `suntory-theme@0.1.0 / 0.2.0`：仅 Content Contract 必需件——integration（`injectRoute`×4 + vite alias）、`postsCollection()` 工厂（`glob()` + locale-root `generateId` + context-form schema with `image()`）、`lifecycle.js` 共享资格过滤器、HTML/RSS/sitemap/llms 四个出口。
- 结论与解释见 `../../../analysis/2026-11-30-r01-content-architecture-research.md`；逐条日志见 `../logs/`。

## 复现

```sh
bash run-all.sh            # 全流程（冷构建、负向诊断、升级/回滚、pnpm、增量、200 篇基准）
```

分步（与 `../logs/` 编号对应）：

| 步骤 | 命令（在 `consumer/` 内） | 日志 |
|---|---|---|
| 安装真实 tarball | `npm install ../suntory-theme-0.1.0.tgz` | `logs/01-npm-install.log` |
| 生产构建 | `npm run build` | `logs/02-build-run1.log` |
| dev 草稿可见性 | `astro dev`（7.x 为守护进程，实测 4400）；draft/scheduled/expired → 200，feed 9 项 | `logs/03-dev-server.log` |
| 缺图正文 / 缺封面 / 坏 schema | 复制 `fixtures-negative/*` 后 build → `ImageNotFound` / `InvalidContentEntryDataError` | `logs/04-06` |
| 升级 0.1→0.2 + SHA256 | `npm install ../suntory-theme-0.2.0.tgz && npm run build` | `logs/07`、`user-files-*.sha` |
| 回滚 + pnpm | `npm install ../suntory-theme-0.1.0.tgz`；`consumer-pnpm: pnpm build` | `logs/07-08` |
| 确定性（重复 slug） | 有 `dup-test` 时两次构建 3 个文件哈希漂移（B/A 交替）；移除后两次全同 | `logs/h1 h2 det-*` |
| 200 篇基准 | 207 页冷构建 7.57 s / 9.31 s wall | `logs/10-scale-bench.txt` |
| 增量构建 | `experimental.incrementalBuild`，编辑 1 篇：205 restored / 5 rendered（`cacheKey=entry.digest`） | `logs/11a-c` |
| astro check | `@astrojs/check`+`typescript` 后 0 errors | `logs/12` |

## 目录

- `theme/` — 0.1.0 源；`theme-v0.2.0/` 仅新增 `llms-full.txt` 路由与版本号（证明主题侧演进不动用户文件）。
- `consumer/` — 独立 Consumer：`content/posts/{flat, leaf bundle(guide/), locale-root(ja/), lifecycle fixtures×6, duplicate fixtures}`、`content/data/links.json`、`src/pages/about.astro`（用户页面）、`src/styles/custom.css`（用户 CSS）、`src/content.config.ts`（用户拥有 schema 接线）。
- `fixtures-negative/` — 三个负向诊断 fixture。

## 已知边界

- PoC 是契约机制验证桩，不是完整主题（无 Swup/OG/Pagefind/评论面）；产品级出口资格由 R7/R8 PoC 复验。
- 任意附件（`guide/attachment.pdf`）**确认缺口**：正文相对链接保持 `./attachment.pdf`，`dist/` 无产物（浏览器 404）。契约需主题侧 copy 步骤或 `public/` 约定（见报告 D4）。
- 重复 slug：Astro 7.4.13 仅 WARN 且胜出者跨构建漂移（实测交替）——契约必须 fatal（见报告 D5）。
- MDX、`layeredLoader`（7.4.13 `astro/loaders` 仅导出 `file`/`glob`，实测）、外部 API loader 网络路径：未在 PoC 验证，见报告「未验证」。
