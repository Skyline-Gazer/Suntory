# P1 Product Scope & Feature Decision Closeout（2026-11-30）

- **Status: P1_REVIEW_READY**
- 分支：`research/scope-closeout-p1`
- Worktree 基线：`422cf31e7aa0b4d5dda851062f13c31a34928b59`（Product Trim Proposal）
- 独占报告：`docs/analysis/2026-11-30-scope-closeout-p1.md`
- 独占证据：`docs/evidence/2026-11-30-scope-closeout-p1/`
- 任务性质：docs-only 决策收口；未实施、未执行 Research TODO、未改产品代码/配置/依赖/资产、未改 GitHub Issue/Project、未合并/发布/部署。

## 1. 输入回读与边界

| 输入 | 固定 SHA / 位置 | 回读结果 |
|---|---|---|
| Matrix v2 | `ed769139d4cd8145c45d95013df5711a51dae592`；`docs/evidence/2026-11-29-g3-cross-audit/v2/E-feature-inventory.csv` | 82 行，Feature ID F-01..F-82；已读 |
| Research Brief | `a1732e98a7297c2903807ccafd874421dc34fd04`；`docs/analysis/2026-11-30-suntory-integrated-architecture-research-brief.md` | 已读 |
| Integrated Cross-Review | `40b52ec33e75250cd5418921227ac16cc5849ec1`；`docs/analysis/2026-11-30-integrated-cross-review.md` | 已读；冻结输入，不是最终架构/安全/发布契约 |
| Product Trim Proposal | `422cf31e7aa0b4d5dda851062f13c31a34928b59`；`docs/analysis/2026-11-30-product-trim-decision.md` | 82 行；原 recommendation/理由/证据保留 |
| Owner Decision | [Issue #3 comment 7273847004](https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7273847004) | 58 KEEP + 15 OPTIONAL + 8 REMOVE + F-73 DOC_ONLY；DEFER=0，UNDECIDED=0 |
| Owner Scope Delta | [Issue #15 comment 7273858313](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7273858313) | F-34/F-50 REMOVE；F-82/F-35/F-47 KEEP；router 选择不变；#15 保持 OPEN |
| ICR Freeze | [Issue #15 comment 7272847730](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7272847730) | 研究输入冻结；Shared PoC/C0、Integrated SPEC/Gate B、Trim 实现均未授权 |

本报告只做功能与共享依赖层面的影响收口，不重复 P2 的完整安全/架构门禁分析。冻结研究事实、证据与未决架构问题不改写。

## 2. 最终分类统计

| 分类 | 数量 | 说明 |
|---|---:|---|
| KEEP（产品功能） | 58 | 能力保留；KEEP 不表示必须默认启用第三方服务 |
| OPTIONAL | 15 | 保留能力；默认关闭；启用模式与最小共享成本逐项记录 |
| REMOVE | 8 | F-34、F-48、F-50、F-60、F-61、F-62、F-63、F-70 |
| DOC_ONLY | 1 | F-73 升级与迁移指引；不计入 81 个可判产品功能 |
| DEFER | 0 | — |
| UNDECIDED | 0 | — |
| **合计** | **82** | 81 产品 + 1 DOC_ONLY |

### 2.1 分组统计

| 组 | KEEP | OPTIONAL | REMOVE | DOC_ONLY |
|---|---:|---:|---:|---:|
| G1 核心博客与内容管理 | 15 | 0 | 0 | 0 |
| G2 Markdown 渲染与扩展 | 5 | 1 | 0 | 0 |
| G3 多语言、搜索、分类与归档 | 6 | 0 | 0 | 0 |
| G4 SEO、Feed、LLM Export | 5 | 0 | 0 | 0 |
| G5 主题外观与布局 | 8 | 8 | 0 | 0 |
| G6 交互、动画与装饰 | 2 | 2 | 0 | 0 |
| G7 音乐、多媒体与相册 | 1 | 0 | 5 | 0 |
| G8 外部内容集成 | 3 | 1 | 0 | 0 |
| G9 个人项目与社交页面 | 4 | 2 | 2 | 0 |
| G10 评论、统计与第三方服务 | 1 | 1 | 0 | 0 |
| G11 加密与内容安全 | 0 | 0 | 1 | 0 |
| G12 工程、构建与分发 | 8 | 0 | 0 | 1 |
| **合计** | **58** | **15** | **8** | **1** |

## 3. Proposal Delta（恰好 20 项）

原 Proposal 推荐为：KEEP 46 / OPTIONAL 24 / REMOVE 10 / DEFER 1 / DOC_ONLY 1。Owner 裁决后变为：KEEP 58 / OPTIONAL 15 / REMOVE 8 / DEFER 0 / DOC_ONLY 1。逐项差异如下；完整理由、保留条件与下游范围见 `proposal-owner-delta.tsv`。

| ID | Feature | Proposal → Owner | Owner 关键条件 |
|---|---|---|---|
| D-01 | F-22 广告组件 | REMOVE → KEEP | 保留广告能力；不强制默认启用；不删除配置/组件/资产挂点 |
| D-02 | F-23 背景壁纸 | OPTIONAL → KEEP | 保留能力；默认/启用策略待 SPEC；不得解释为必须加载重资产 |
| D-03 | F-34 文章加密 | KEEP → REMOVE | fail-closed 隔离/迁移；绝不自动公开或解密既有受保护内容 |
| D-04 | F-39 Mermaid | OPTIONAL → KEEP | 保留能力；默认/按需策略待 SPEC；与 TRIM-TODO-01 联动 |
| D-05 | F-40 PlantUML | REMOVE → OPTIONAL | 仅本地渲染，禁止外部服务；成本过高可延期交付，但不得改为 DEFER |
| D-06 | F-41 KaTeX | OPTIONAL → KEEP | 保留能力；不得解释为默认注入全部 CSS/字体 |
| D-07 | F-44 评论系统 | OPTIONAL → KEEP | 分类 KEEP；提供方默认 none/关闭；零请求/零 DOM/零脚本（默认 none 不是 OPTIONAL 分类） |
| D-08 | F-49 友链页 | OPTIONAL → KEEP | 保留页面；默认/启用策略待 SPEC |
| D-09 | F-51 项目页 | OPTIONAL → KEEP | 保留页面/集合；内容驱动启用 |
| D-10 | F-53 Bilibili | REMOVE → KEEP | 保留；清理演示 uid；SEC-08/网络边界仍须处理 |
| D-11 | F-54 Bangumi | REMOVE → KEEP | 保留；修正演示 userId/.pro API；SEC-08/封面缺陷仍开放 |
| D-12 | F-55 VNDB | REMOVE → OPTIONAL | 默认关；验收覆盖启用/禁用两态；禁用无路由/构建抓取/外部请求；启用前满足 SEC-02 |
| D-13 | F-56 MyAnimeList | REMOVE → KEEP | 保留；处理 clientId/username 密钥与演示值 |
| D-14 | F-57 留言板 | REMOVE → KEEP | 保留路由；F-44 评论为 KEEP；提供方默认 none/关闭 |
| D-15 | F-60 樱花 | OPTIONAL → REMOVE | 仅删樱花独占配置/组件/运行时/资产；保留 F-25/F-66 共享配置与全局 reduced-motion |
| D-16 | F-61 Live2D | OPTIONAL → REMOVE | 删除运行时/配置/模型；无 CDN/模型请求 |
| D-17 | F-62 Spine | OPTIONAL → REMOVE | 删除运行时/配置/模型；无模型请求 |
| D-18 | F-63 音乐播放器 | OPTIONAL → REMOVE | 删除运行时/配置/歌单；无 Meting 请求/随机 DOM id |
| D-19 | F-65 图片灯箱 | OPTIONAL → KEEP | 保留；F-50 删除后仍服务文章图片；默认策略待 SPEC |
| D-20 | F-82 allPostMeta | DEFER → KEEP | 能力及文档义务保留；不批准重复索引；接口/兼容性/索引合并等待 ICR-OD-07 |

## 4. 最终范围语义

- **F-35**：分享与海报均保留；海报为子能力，默认/展示策略待 SPEC，不得包含受保护内容。
- **F-47**：分类/标签/系列聚合保留；series 保留；不批准重复索引实现。
- **F-82**：`allPostMeta` 能力及对应文档义务保留；不批准第二套索引事实源；接口形态、兼容性及索引合并等待 OD-07 裁决，不得预设删除能力。
- **F-29**：页面过渡与容器生命周期能力保留；Swup/ClientRouter 实现未预先指定，仍由架构裁决。
- **F-22 / F-57**：广告与留言板均保留；不得以“博客主题不做”或“评论可覆盖”为由删除。
- **F-53 / F-54 / F-56 / F-55**：Bilibili、Bangumi、MyAnimeList 保留；VNDB 为 OPTIONAL 默认关，验收覆盖启用/禁用两态；外部集成的安全修复与演示值清理仍是开放项。
- **F-50 REMOVE**：只删除独立相册/加密相册的路由、清单与资产；文章图片、`sharp`/`astro:assets` 图片优化、OG 输入与 F-65 灯箱必须保留。
- **F-48 REMOVE**：只删除动态/Memos 及其页面/适配器；不得误伤其他合法 JSON 接口（包括 F-82）。
- **F-60 REMOVE**：仅删除樱花独占配置/组件/运行时/资产（`effectsConfig.ts` 的 `SakuraConfig` 字段、`SakuraEffect.astro`、`sakura.worker.ts`、`types/sakura-worker.ts`、`types/effectsConfig.ts`、`public/assets/images/effects/sakura.png`、`sakuraSwitchable`/`sakuraEnabled` 开关）；不得删除 F-25 `backgroundWallpaper`、F-66 `transition.css`/onload animation、全局 `prefers-reduced-motion` 与 `siteConfig.allowMotion`。
- **F-34 REMOVE**：只删除文章加密能力；不得隐式公开或解密既有受保护内容；draft/private/noindex/invalid/unknown 边界与所有公开导出谓词保留；SEC/RH 在删除 + 负向回归前保持 OPEN。

## 5. Trim Impact Matrix

`trim-impact-matrix.tsv` 覆盖 **82/82** Feature ID，25 列：路由、组件、客户端代码/CSS、npm 依赖、构建 hooks、配置、Schema、静态资产、授权、外部网络、测试、文档、迁移、共享依赖、反向消费者、exclusivity class、禁用行为、影响说明。KEEP 行记录保留面与共享成本；OPTIONAL/REMOVE 行记录禁用/删除后的 absence 要求。

### 5.1 OPTIONAL 启用模式（15 项）

| Feature | 启用模式 | 默认 | 最小共享成本 |
|---|---|---|---|
| F-05 视图设置面板 | 全站配置 | 关 | Layout 挂载点；关闭不注入面板 JS/CSS |
| F-06 设置持久化 | 全站配置（随 F-05） | 关 | 与 F-05 共用；关闭不写 localStorage |
| F-17 公告 | 全站配置 | 关 | SideBar widget 编排位 |
| F-19 站点统计 | 全站配置 | 关 | SideBar widget + 缓存键约束 |
| F-20 日历热力图 | 全站配置 | 关 | SideBar widget |
| F-24 壁纸轮播 | 全站配置 | 关 | F-23 共享；关闭无轮播 JS |
| F-25 波浪/渐变/Banner | 全站配置 | 关 | F-23 共享首屏；关闭静态渐变 |
| F-26 全屏/布局切换 | 全站配置 | 关 | F-05 共享控件 |
| F-37 沉浸阅读 | 内容驱动 + 全站配置 | 关 | 文章页挂载点 |
| F-40 PlantUML | 内容驱动 + 全站配置门控 | 关 | Markdown 管线；仅本地渲染；禁止外部服务 |
| F-52 书签导航 | 页面配置 | 关 | 页面模板/路由开关 |
| F-55 VNDB | 全站配置 | 关 | 页面模板/构建步骤；验收覆盖启用/禁用两态；启用前修 SEC-02 |
| F-59 赞助页 | 页面配置 | 关 | 页面模板 |
| F-66 入场/交互动画 | 全站配置 | 关 | Layout 基础过渡；reduced motion 始终生效 |
| F-71 分析统计 | 全站配置 | 关 | Layout 注入点；关闭零脚本/请求 |

**不声称**未经验证的“零运行时、零构建成本、零维护成本”已经实现；矩阵只记录禁用行为要求与必要的最小共享成本。OPTIONAL 默认关闭，但 KEEP 也不等于默认启用第三方服务。

## 6. 共享依赖与反向消费者风险

| 共享面 | 涉及 Feature | 风险 | 收口要求 |
|---|---|---|---|
| 文章图片管线（`sharp`/`astro:assets`） | F-33、F-36、F-50、F-64、F-65 | 删除相册误删文章图片优化/灯箱 | 只删相册路由与资产；保留图片服务与 F-65 |
| Markdown 管线 | F-38–F-42、F-69 | 删除/按需化图表插件破坏基础 Markdown 与 mirror | 基础 pipeline 不变；F-39/F-40/F-41 按需注册 |
| 评论/留言板 | F-44、F-57 | 删除留言板误伤评论，或反之 | 两者均 KEEP；评论提供方默认 none/关闭（不是 OPTIONAL 分类） |
| Layout/运行时 | F-02、F-05/06、F-23–F-26、F-29、F-37、F-60–F-63、F-66、F-71、F-79 | 删除装饰功能破坏主题重放/首屏/导航 | 共享常量与重放清单保留；F-60 仅删樱花独占字段，F-25/F-66 与全局 reduced-motion 保留 |
| 发布谓词 | F-34、F-67、F-68、F-69、F-82 | F-34 删除后误公开受保护内容 | 统一谓词 + fail-closed；SEC/RH 不预关闭 |
| 统计与缓存 | F-19、F-32、F-74 | 侧栏统计/相关文章进入文章 HTML，破坏增量 | 默认关；启用时移出文章 HTML 或进入 cacheKey |
| 搜索索引 | F-13、F-67、F-68、F-69 | URL/资格规则漂移 | 保留 per-locale 隔离与统一资格 |
| 外部集成 | F-53、F-54、F-55、F-56 | 保留后仍带外部 API/演示值/安全缺陷 | 演示值清理；SEC-02/08 修复；VNDB 默认关 + 两态验收 |
| JSON 接口 | F-48、F-70、F-82 | 删除 Memos API 误伤其他合法接口 | 仅删 F-48/F-70；F-82 能力及文档义务保留 |
| 广告/分享/系列 | F-22、F-35、F-47 | 误按 Proposal 删除 | Owner KEEP；保留配置/组件/路由 |

## 7. F-34 删除与 fail-closed 迁移

F-34 是唯一从 Proposal KEEP 改为 Owner REMOVE 的加密能力。收口约束：

1. 不自动发布、不自动解密、不把既有密文/受保护资产复制到公开输出。
2. 对既有加密/受保护/密码承载内容与资产采用 fail-closed 隔离或迁移说明；具体迁移细节需 Owner 明确批准。
3. 保留 draft/private/noindex/invalid/unknown 的独立语义与所有公开导出谓词（feed/sitemap/llms/OG/mirror/allPostMeta）。
4. SEC-01/03/13/15/16 与相关 RH 在删除完成、负向回归和共享面验证通过前保持 OPEN；不得以“计划删除”作为关闭理由。
5. 加密相关候选算法/实现要求只能通过可追踪的适用性处置移出范围；冻结研究证据不改写。

## 8. Research TODO Register（7/7 OPEN）

| ID | 关联 Feature | 研究范围（摘要） | 建议阶段 | 未来裁决门槛 |
|---|---|---|---|---|
| TRIM-TODO-01 | F-40、F-39 | PlantUML vs Mermaid 视觉/本地渲染/覆盖/主题/安全/性能/依赖 | P2（架构/SPEC 前） | 本地可行性 + 成本证据 + Owner 批准；否则延期交付，不得改 DEFER |
| TRIM-TODO-02 | F-53、F-54、F-56、F-55 | 统一 Media Collection 数据模型/适配器/缓存/配置/UI/平台差异 | P2（保留集成实现前） | 适配器契约 + 缓存/配置/UI 证据 + VNDB SEC-02 修复 + VNDB 启用/禁用两态验收 + Owner 批准 |
| TRIM-TODO-03 | F-19 | 站点信息/统计 Footer 化；组件复用、缓存、增量 | P2（布局/缓存研究） | 缓存/增量正确性 + Owner 批准 |
| TRIM-TODO-04 | F-25 | 波浪/渐变/Banner 子效果视觉、性能、维护、精简 | P3（视觉/性能） | 视觉/性能证据 + Owner 复审 |
| TRIM-TODO-05 | F-52 | 书签导航样式/布局/分类/响应式/复用 | P3（UI） | 响应式/a11y 证据 + Owner 批准 |
| TRIM-TODO-06 | F-59 | 赞助页样式/展示/移动端 | P3（UI） | 视觉/移动端证据 + Owner 批准 |
| TRIM-TODO-07 | F-46 | 归档页样式讨论；当前保留现有实现 | P3（后续 UI） | Owner 讨论/批准；未批准前不改实现 |

7 项均只固化、不执行、不新增重复 Issue；承接位置为 Issue #3 comment 7273847004 与本 register。

## 9. 与 P2/P3 的交叉核验接口

| 接口 | P1 输出 | P2/P3 需核验 |
|---|---|---|
| F-34 删除 | fail-closed 迁移/隔离要求；SEC/RH 不预关闭 | P2 给出删除/迁移门禁、负向回归、受保护内容不泄漏证明 |
| F-50 删除 | 只删相册；保留图片管线/灯箱 | P2 安全边界；P3 文章图片/灯箱回归 |
| F-60 删除 | 仅樱花独占字段/组件/运行时/资产；F-25/F-66/reduced-motion 保留 | P3 absence 回归 + F-25/F-66 回归 |
| F-48/F-70 删除 | 只删 Memos/动态 API；其他 JSON 接口保留 | P2 公开面/接口清单；P3 absence 回归 |
| F-82 KEEP | 能力及文档义务保留；不批准重复索引 | P2 先裁决 ICR-OD-07；文档契约与实现走统一索引 |
| F-29 KEEP | 能力保留；router 实现未定 | P2 按 ICR-OD-10 的 PoC 结果裁决 |
| F-53/54/55/56 | KEEP/OPTIONAL + 安全/演示值条件；F-55 启用/禁用两态 | P2 安全门禁（SEC-02/08）；P3 页面/网络失败 |
| F-44/F-57 | 均 KEEP；评论提供方默认 none/关闭 | P3 禁用行为；P2 第三方运行时隐私 |
| F-39/F-40/F-41 | KEEP/OPTIONAL；本地渲染 | P2/P3 按 TRIM-TODO-01 与构建成本验收 |
| 共享发布谓词 | 统一 fail-closed | P2 的 publication eligibility/字段/属性矩阵必须覆盖最终范围 |

## 10. 证据与验证

### 10.1 交付物

| 文件 | 行/列 | 内容 |
|---|---|---|
| `final-feature-decision-matrix.tsv` | 82 行 × 20 列 | 保留原 16 列 + Owner Decision 依据/说明/Delta 标记/证据引用 |
| `proposal-owner-delta.tsv` | 20 行 × 12 列 | 20 项 Proposal→Owner 差异、保留条件、共享风险、下游范围 |
| `trim-impact-matrix.tsv` | 82 行 × 25 列 | 最终范围影响、OPTIONAL 启用模式、禁用行为、共享依赖/反向消费者 |
| `research-todo-register.tsv` | 7 行 × 12 列 | 7 项 OPEN TODO 的稳定 ID/范围/证据/依赖/阶段/门槛 |
| `validation.json` | — | 计数、集合、Delta、TODO、引用完整性；内嵌实际 `verify.py` 28 项结果，区分历史远端回读与当前交付 SHA（当前 SHA 不自引用） |
| `SHA256SUMS` | — | 证据文件校验和 |
| `build_deliverables.py` / `verify.py` | — | 可复现生成与独立校验脚本 |

### 10.2 已执行验证

| 检查 | 命令 | 结果 |
|---|---|---|
| 冻结 SHA 回读 | `git rev-parse --verify <sha>^{commit}` × 4 | PASS；四个 SHA 精确解析 |
| 82/82 Feature ID | `verify.py` V1 | PASS；82 行、唯一、无缺失/多余 |
| 无重复/遗漏/UNDECIDED | `verify.py` V2 | PASS |
| 58/15/8/1 | `verify.py` V3 | PASS |
| 20 项 Delta + 方向 | `verify.py` V4/V4b/V4c | PASS；20 项方向与预期一致 |
| 7/7 TODO OPEN | `verify.py` V5 | PASS |
| 影响矩阵 82 行 | `verify.py` V6 | PASS；final_decision 与最终矩阵一致 |
| OPTIONAL 启用模式/REMOVE absence/KEEP 语义 | `verify.py` V6c–V6e | PASS |
| Owner 特定条件 | `verify.py` V6f | PASS；F-22/29/34/35/40/47/48/50/53/54/55/56/57/82 |
| 共享依赖/反向消费者引用 | `verify.py` V6g/V6h | PASS |
| D1–D4 修正语义 | `verify.py` V13/V13b/V13c/V13d | PASS；F-44/F-57 KEEP、F-55 两态（含 Delta downstream 一致性）、F-82 文档义务、F-60 字段边界 |
| SHA256SUMS | `sha256sum -c SHA256SUMS` | 见执行输出 |
| Git diff 范围 | `git diff --name-only 422cf31e..HEAD` | 仅独占报告与证据路径 |
| 远端 SHA 回读 | `git ls-remote canonical refs/heads/research/scope-closeout-p1` | 见 §11 |

### 10.3 未验证项

- 本任务是 docs-only 静态影响分析，**不是实际产品行为/运行时验收**。
- OPTIONAL 的“零运行时/零构建/零维护成本”未经验证；只记录禁用行为要求与最小共享成本。
- TRIM-TODO-01..07 均未执行。
- Shared PoC/C0、Integrated SPEC/Gate B、Trim 代码/PLAN 均未授权、未执行。
- SEC/RH 未关闭；删除功能不等于关闭缺陷。

## 11. 提交与远端回读

- Branch：`research/scope-closeout-p1`
- Base：`422cf31e7aa0b4d5dda851062f13c31a34928b59`
- 初版交付提交：`f50ccc038b61bc9fff75d89996e10b6410c141e2`（docs-only，9 个独占路径）
- 复审 HEAD：`eb56a2b12a647d260bcd82f5ede553b93dc89da9`（D1–D4 修正前，CONDITIONAL_PASS）
- D1–D4 修正提交：`f6c010e159190d4f302fe391f1e59a33a4ea8a06`（D1/D3/D4 已通过独立复审）
- 最终 micro-correction：本次提交（F-55 downstream_scope、V13b Delta 一致性、validation.json 实际验证记录；最终 SHA 见交付回复）
- 最终远端回读：见交付回复。

## 12. STOP

**P1_REVIEW_READY。STOP。**

不 merge、不更新 GitHub Issue/Project、不实施、不执行 TODO。等待独立复审及 P4 Combine。
