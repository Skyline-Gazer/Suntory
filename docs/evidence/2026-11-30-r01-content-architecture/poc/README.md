# R1 Isolated PoC — Content Architecture (disposable)

一次性研究 PoC，验证 `suntory-theme` 内容契约在独立 Consumer 中的 Astro-native 可行性。
不是产品代码；不链接任何 workspace；主题通过**真实 npm tarball** 安装。

- 固定工具链（**精确锁定**）：`astro@7.4.13`、`github-slugger@2.0.0`、`@astrojs/check@0.9.12`、`typescript@6.0.3`；实测环境 Node v24.22.3、npm 11.19.1、pnpm 10.34.9。`astro` 为 npm `latest` dist-tag（2026-11-30 复核）。
- 主题桩包 `suntory-theme@0.1.0 / 0.2.0`：仅 Content Contract 必需件——integration（`injectRoute`×4 + vite alias）、`postsCollection()` 工厂（`glob()` + locale-root `generateId` + context-form schema with `image()`）、`lifecycle.js` 共享资格过滤器、HTML/RSS/sitemap/llms 四个出口。0.2.0 仅新增 `llms-full.txt` 路由（证明主题侧演进不动用户文件）。
- 门禁：`run-all.sh` 每项断言写入 `logs/GATE.tsv`，任一失败即非零退出；另有断言层负向自测（故意失配必须传播为失败）。本版本实测 `R1_GATE: PASS (82 checks)`。

## 复现

```sh
bash run-all.sh                # 默认 mktemp -d /tmp/...
bash run-all.sh /path/to/work  # 显式工作目录（/tmp 有配额限制时使用空间充足的目录）
```

分步（与 `../logs/` 文件名对应）：

| 步骤 | 命令（在 `consumer/` 内） | 日志 |
|---|---|---|
| 安装真实 tarball + 依赖锁定证据 | `npm install ../suntory-theme-0.1.0.tgz` | `01-npm-install.log`、`13-dep-lock.txt` |
| 生产构建 + 四出口资格 | `npm run build` | `02-build-run1.log` |
| dev 可见性（Astro 7 守护进程） | `astro dev`；draft/scheduled/expired/unlisted → 200，feed 9 项 | `03-dev-server.log`、`03-dev-visibility.txt`、`03-dev-rss.xml` |
| 缺图正文 / 缺封面 / 坏 schema | 复制 `fixtures-negative/*` 后 build → 必须失败且含 `ImageNotFound` / `InvalidContentEntryDataError` | `04-06` |
| 重复身份 | 冷构建静默；warm store 重建 WARN；胜出者跨构建漂移 | `10-dup-build-*.log`、`10-determinism-duplicate.txt` |
| 确定性 + 200 篇基准 | 移除重复 fixture 后两次构建全等；207 页 | `det-a/b.txt`、`10-scale-bench.txt` |
| 升级 0.1→0.2 + 全路径 SHA256 | 219 文件清单；仅 `package.json`/`package-lock.json` 变化；`llms-full.txt` 出现 | `07-*`、`user-files-before/after-upgrade.sha` |
| 回滚 | 0 变更；`llms-full.txt` 消失 | `07-*`、`user-files-rollback.sha` |
| pnpm | 装+构建 207 页 | `08-pnpm-*` |
| 增量构建 | `experimental.incrementalBuild`，编辑 1 篇：205 restored / 5 rendered | `11a-c`、`11-incremental.txt` |
| astro check | 0 errors | `12-astro-check.log` |
| 门禁汇总 | 82 项断言全 PASS | `GATE.tsv` |

## 目录

- `theme/` — 0.1.0 源；`theme-v0.2.0/` 仅新增 `llms-full.txt` 路由与版本号。
- `consumer/` — 独立 Consumer：`content/posts/{flat, leaf bundle(guide/), locale-root(ja/), lifecycle fixtures×6, duplicate fixtures}`、`content/data/links.json`、`src/pages/about.astro`（用户页面）、`src/styles/custom.css`（用户 CSS）、`src/content.config.ts`（用户拥有 schema 接线）。
- `fixtures-negative/` — 三个负向诊断 fixture。

## 已知边界

- PoC 是契约机制验证桩，不是完整主题（无 Swup/OG/Pagefind/评论面）；产品级出口资格由 R7/R8 PoC 复验。
- 任意附件（`guide/attachment.pdf`）**确认缺口**：正文相对链接保持 `./attachment.pdf`，`dist/` 无产物（浏览器 404）。契约需主题侧 copy 步骤或 `public/` 约定（见报告 D4）；受保护内容附件永不 copy。
- 重复 slug：Astro 7.4.13 不阻断构建；**冷构建可完全静默**，仅当 `node_modules/.astro` 已有同 id 条目时才 WARN；胜出者跨构建漂移——契约必须 fatal（见报告 D5）。
- MDX、`layeredLoader`（7.4.13 `astro/loaders` 仅导出 `file`/`glob`）、外部 API loader 网络路径：未在 PoC 验证，见报告「未验证」。
- 工作目录需要约 1 GB 空间；若 `/tmp` 有配额限制（本机实测出现过 EDQUOT），显式传入其他目录。
