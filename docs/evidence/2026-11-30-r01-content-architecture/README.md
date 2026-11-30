# R1 Evidence Bundle — Content Architecture（2026-11-30）

| 文件 | 内容 |
|---|---|
| `poc/` | 隔离一次性 PoC：`theme/`（0.1.0 桩包源）、`theme-v0.2.0/`（仅新增 llms-full 路由）、`consumer/`（独立站点+fixtures）、`fixtures-negative/`、`poc/README.md`（复现表）、`poc/run-all.sh`（带门禁的一键全流程） |
| `logs/` | 32 份实测产物：安装/构建/dev/诊断/升级回滚/确定性/规模/增量/check/依赖锁 + 3 份全路径 SHA256 清单 + `GATE.tsv`（82 项断言，`R1_GATE: PASS`） |
| `native-capability-matrix.md` / `.csv` | Astro 7.4.13 原生能力矩阵（21 行，adopt/adapt/retain/reject 决策+缺口） |
| `matrix-v2-mapping.md` | R1 ↔ Matrix v2（`ed769139`，82 行实读）四分类映射；不改冻结判定 |
| `cross-research-register.md` | R2/R3/R4/R5/R6/R7/R8/R9/R10/R11 接口、依赖与开放问题；并发安全声明 |
| `SHA256SUMS` | 本目录提交内容（除 `SHA256SUMS` 自身）的完整性清单 |

关键实测结论（详见报告 `docs/analysis/2026-11-30-r01-content-architecture-research.md`）：

1. **重复身份**：Astro 7.4.13 不阻断构建；冷构建可**完全静默**（删除 `node_modules/.astro` 后 0 告警），仅当持久 content store 已有同 id 条目时才 WARN（warm 重建 5/5）；胜出者跨构建漂移（`10-determinism-duplicate.txt`：B/A 交替）→ 契约 fatal 化（D5），不得依赖原生告警。
2. 移除重复 fixture 后两次构建 dist 全等（`det-a.txt == det-b.txt`，`537c39a5…`）。
3. `content/` 在 `src/` 外：正文相对图片与 `image()` 封面均进优化管线（webp）；缺图 `[ImageNotFound]`、坏 schema `[InvalidContentEntryDataError]` 均使构建失败（`logs/04-06`）。
4. 生命周期×出口资格（同一 `eligible()` 过滤器）：prod 下 draft/scheduled/expired 全隐；dev 实测 4×200 + feed 9 项；unlisted 仅 HTML；noindex 与 password 页 `robots:noindex` 且 sitemap 移除；password 页 feed 仅标题（`logs/02,03`）。
5. locale 根：`/posts/ja/hello-world/` id 保留前缀；跨语同名不冲突（修共享 slugger 后）。
6. 升级 0.1→0.2→回滚：219 文件全路径清单，除 `package.json`/`package-lock.json` 外 217 文件 SHA256 不变；回滚后 0 变更（含 package 清单复原）；新路由增删即主题演进（`logs/07`、`user-files-*.sha`、`07-changed-paths.txt`）。
7. npm 11 安装 270 包（含锁定 devDeps）与 pnpm 10.34.9 双通过；依赖 spec/解析版本/完整性见 `logs/13-dep-lock.txt`。
8. 规模：207 页 build 2.25s（3.39s wall）；增量（experimental flag）编辑 1 篇 → 205 restored / 5 rendered（该文章 + about + llms/rss/sitemap）。
9. 门禁：`poc/run-all.sh` 82 项断言全 PASS（`logs/GATE.tsv`），含断言层负向自测（失败必须传播为非零退出）。

工具链（精确锁定）：Node v24.22.3、npm 11.19.1、pnpm 10.34.9、`astro@7.4.13`、`github-slugger@2.0.0`、`@astrojs/check@0.9.12`、`typescript@6.0.3`。

限制与未验证（如实登记）：MDX×generateId、附件 copy 方案性能、外部 API loader 网络策略、avif 实际收益、Swup/OG/Pagefind 集成、真机浏览器、10k 篇规模——均未测；PoC 为契约机制桩，非功能完整主题。`astro dev` 在 Astro 7 为守护进程（实测端口 4400、`astro dev stop`），作者流程影响归 R9。
