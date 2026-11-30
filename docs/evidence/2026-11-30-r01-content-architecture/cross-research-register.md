# R1 Cross-research Interface & Dependency Register

R1 负责 Content Architecture；下表登记与其它并行维度的接口。Proposed Contract = R1 单方面提议，不假定对方结论已获批准。

| 维度 | R1 → 对方（Proposed Contract） | R1 依赖对方（Dependency） | Open Question |
|---|---|---|---|
| **R2 i18n** | 内容布局候选=locale 根（PoC 实证 `/posts/ja/<slug>/`）；`translationKey` 字段进入 schema；URL 前缀拓扑留给 R2，但 R2 须接受「id 由主题 `generateId` 单点生成」；主题包持有 UI 字典 | locale 清单、default-locale 前缀策略、fallback 语义、Pagefind locale 隔离 | D2：locale 根 vs 文件名后缀；translationKey 默认值策略；`lang` 字段是否废弃（改由根派生） |
| **R3 Config** | `contentDir/locales/defaultLocale/styles` 为集合工厂参数；配置不得内嵌非序列化值进内容管线；用户配置永不进内容目录 | 声明式配置入口、merge 优先级、secret 边界 | 配置里能否声明额外集合？（R1 只保证工厂可组合） |
| **R4 AI-Native** | context-form schema 是单一权威来源候选（JSON Schema 可派生）；诊断码 `[ImageNotFound]/[InvalidContentEntryDataError]` 为确定性起点 | schema 机器可读化方案 | 未知 frontmatter 键 fatal or report（PoC：zod 静默剥离） |
| **R5 Taxonomy/Permalink** | 稳定身份=entry id（路径派生+slug 字段）；中文 slug 现状 pinyin 转写（new-post.js），`generateId` 为改写单点；重复 id 必须 fatal（PoC 实证 Astro 仅 WARN）；身份六元组（id/slug/URL/translationKey/GUID/cacheKey）与派生边已规范（报告 §3.1.1、SPEC CC-3） | term 注册表、别名、canonical 策略、归档路由形态 | `slug` 变更的迁移语义（改 slug=改路径，重定向谁负责）；历史 alias 是否映射旧 GUID |
| **R6 Incremental** | `cacheKey=entry.digest` 实测 205 restored/5 rendered；端点（rss/sitemap/llms）无 cacheKey→每构建重渲染；附件 copy 属增量依赖图新节点 | 缓存分层、确定性要求、并发限制（`build.concurrency>1` 禁用增量） | 主题级模块依赖图（布局/侧栏全局统计）fan-out 精度由 R6 测定 |
| **R7 LLM Export** | 出口资格矩阵已提供（PoC 四出口共享 `eligible()`）；`entry.body` 可作 Markdown 镜像源；受保护页摘要/正文禁入 | llms.txt v2.1 合规细节、llms-full 分 locale 拓扑 | D7：noindex 页是否进 llms/RSS（PoC 现值：进） |
| **R8 Publishing/SEO** | feed `<guid>`=id 派生（PoC `urn:post:<id>`）；sitemap=indexed 集（含 ¬noindex ∧ ¬protected）；URL 构造单源；加密页降级矩阵 CC-5（HTML noindex + sitemap 移除，实测） | hreflang/多语 feed 拓扑、lastmod 精度 | `updated/expiresAt` 变更是否刷新 lastmod；**改名导致 GUID 变化**（阅读器视为新条目）是否需要稳定 GUID 策略（RH-08）；受保护页封面在 `/_astro/` 公开是否允许 |
| **R9 Authoring/UX** | 迁移为纯路径平移（`src/content/posts`→`content/posts`）；Hugo leaf bundle 可直搬；升级/回滚用户文件零触碰已实证（0.1→0.2 SHA256） | 初始化流程、new-post 脚手架契约（archetypes 替代） | Astro 7 `astro dev` 守护进程化（实测端口 4400、`astro dev stop`）对作者流程的影响 |
| **R10 Frontend** | 无直接依赖；注入路由与 Swup 容器兼容需 #5 验证 | 客户端导航与集合渲染生命周期 | dev 守护进程 vs Swup/HMR 组合未测 |
| **R11 Security** | `password`=防君子（继承 safety.md 红线，PoC 仅 flag）；**受保护页 HTML `robots:noindex`、sitemap 移除、feed/llms 仅标题+日期（实测）**；附件 copy 引入文件边界需 containment，且**受保护内容附件永不 copy**；`public/` 与内容目录信任级相同 | 威胁模型、加密元数据政策复审 | 附件 mime/路径遍历校验点（copy 方案 D4 的前置）；copy 的 password 过滤与路径逃逸/碰撞（RH-20） |

## 协调事项（并发安全）

- R1 仅写入：`docs/analysis/2026-11-30-r01-*`、`docs/specs/2026-11-30-r01-*`、`docs/evidence/2026-11-30-r01-content-architecture/`。未触碰其它 research/rNN 分支、worktree、共享文件。
- 未改动 main / 产品代码 / Matrix v2 冻结文件 / Issue 状态（除按交付要求在 #15 发布完成报告，不关闭）。
- 共享 packed-consumer PoC 留给后续统一收敛阶段；R1 PoC 为一次性维度桩，已在 README 声明边界。
- 冲突预警：`2026-11-30-r01-*` 命名与并行任务的 `rNN` 前缀互斥，无碰撞面。
- P1 D1–D6 closeout（2026-11-30）：脚本失败传播/负测/机器可读门禁（`poc/run-all.sh` → `logs/GATE.tsv`）、依赖锁定（`github-slugger@2.0.0` 等，`logs/13-dep-lock.txt`）、全路径用户文件清单+版本变更例外（`logs/user-files-*.sha`、`07-changed-paths.txt`）、身份区分（报告 §3.1.1 / CC-3）、生命周期与安全出口（受保护页不索引/不 copy 附件，报告 §3.3 / CC-4/5）、统计与证据一致性（矩阵行数/日志清单/SHA256SUMS）。
