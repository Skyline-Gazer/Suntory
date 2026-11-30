# R1 Evidence Bundle — Content Architecture（2026-11-30）

| 文件 | 内容 |
|---|---|
| `poc/` | 隔离一次性 PoC：`theme/`（0.1.0 桩包源）、`theme-v0.2.0/`（仅新增 llms-full 路由）、`consumer/`（独立站点+fixtures）、`fixtures-negative/`、`poc/README.md`（复现表）、`poc/run-all.sh`（一键全流程） |
| `logs/01-12,10-*,11a-c,det-*,h1,h2,user-files-*` | 实测日志与哈希：安装/构建/负向诊断/升级回滚/pnpm/dev 草稿/确定性/200 篇基准/增量/astro check |
| `logs/repro-script-run/` | `poc/run-all.sh` 端到端复跑产物（18 文件，exit 0）：重复标题两次构建漂移（A→B）、升级/回滚 SHA256 全等、pnpm 207 页、增量 205/5、astro check 0 错误 |
| `native-capability-matrix.md` / `.csv` | Astro 7.4.13 原生能力矩阵（21 行，adopt/adapt/retain/reject 决策+缺口） |
| `matrix-v2-mapping.md` | R1 ↔ Matrix v2（`ed769139`，82 行实读）四分类映射；不改冻结判定 |
| `cross-research-register.md` | R2/R3/R4/R5/R6/R7/R8/R9/R10/R11 接口、依赖与开放问题；并发安全声明 |

关键实测结论（详见报告 `docs/analysis/2026-11-30-r01-content-architecture-research.md`）：

1. 重复 slug：Astro 7.4.13 仅 WARN，两次构建胜出者在 B/A 间漂移（`logs/10-determinism-duplicate.txt`、`h1/h2` 哈希差）→ 契约 fatal 化（D5）。
2. 移除重复 fixture 后两次构建 dist 全等（`det-a.txt == det-b.txt`，adeecf44…）。
3. `content/` 在 `src/` 外：正文相对图片与 `image()` 封面均进优化管线（webp）；缺图 `[ImageNotFound]` fatal；坏 schema `[InvalidContentEntryDataError]` fatal（`logs/04-06`）。
4. 生命周期×出口资格：draft/scheduled/expired 在 prod 四出口全隐、dev 200 可见；unlisted 出 HTML 不出 feed/sitemap/llms；noindex 出 HTML+robots 不出 sitemap（`logs/02,03`）。
5. locale 根：`/posts/ja/hello-world/` id 保留前缀；跨语同名不冲突（修共享 slugger 后）。
6. 升级 0.1→0.2→0.1：19 个用户文件 SHA256 不变（仅 package 清单变动）；新路由增删即主题演进（`logs/07`、`user-files-*.sha`）。
7. npm 11 与 pnpm 10.34 双通过；pnpm 无 blocked-build 干预。
8. 规模：207 页冷构建 7.57s；增量（experimental flag）编辑 1 篇 → 205 restored / 5 rendered（含 4 个无 cacheKey 端点每构建重渲染）。

工具链：Node v24.22.3、npm 11.19.1、pnpm 10.34.9、astro 7.4.13（`latest` dist-tag 实测，npm 复核 2026-11-30；`time.modified` 2026-11-19）。

限制与未验证（如实登记）：MDX×generateId、附件 copy 方案性能、外部 API loader 网络策略、avif 实际收益、Swup/OG/Pagefind 集成、真机浏览器、10k 篇规模——均未测；PoC 为契约机制桩，非功能完整主题。`astro dev` 在 Astro 7 为守护进程（实测端口 4400、`astro dev stop`），作者流程影响归 R9。
