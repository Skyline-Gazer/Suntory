# Product Trim Decision — Suntory 功能范围提案（2026-11-30）

- **Status: PROPOSED — 全部 Owner Decision 保持 UNDECIDED，等待逐项确认。**
- 分支：`research/product-trim-decision`，自 canonical `audit-and-analysis` `a1732e98` 派生（docs-only）
- 冻结输入：Integrated Cross-Review `40b52ec3…`（#15 PASS / FREEZE）、Matrix v2 `ed769139`、Research Brief `a1732e98`、产品基线 `9df2a1a`、上游 `5de25c40`
- 本轮只做功能取舍与决策准备：未改产品代码、未改 Firefly-Docs、未执行 Trim、未执行 Shared PoC、未构建 C0/C1、未批准任何决策、未新建审计任务

---

## 1. Executive Summary

Suntory 的 Trim 目标不是“删到最少”，而是**让产品边界与定位一致**：轻量、稳定、现代、易维护的 Astro 博客主题。

对 81 个可判产品功能 + 1 个 DOC_ONLY 条目（F-73）的推荐：

| 推荐 | 数量 | 含义 |
|---|---|---|
| KEEP | 46 | 核心保留；默认开启或随内容自然存在 |
| OPTIONAL | 24 | 可选；默认关闭，禁用时零路由/零资源/零网络/零客户端代码 |
| REMOVE | 10 | 移出产品范围；需要迁移说明与删除后回归 |
| DEFER | 1 | F-82，待 ICR-OD-07 索引合并裁决 |
| KEEP (DOC_ONLY) | 1 | F-73 升级/迁移文档，不计入产品功能统计 |

**最值得删除的 10 项**：广告位（F-22）、PlantUML（F-40）、动态/Memos + 其 JSON API（F-48、F-70）、独立相册/加密相册（F-50）、Bilibili/Bangumi/VNDB/MAL（F-53–F-56）、留言板（F-57）。这些功能要么把主题推向多媒体/社交/外部数据平台，要么引入外部服务与高风险表面。

**保留的强制能力未削弱**：单一 `suntory-theme` 包、站点拥有内容/配置/资源、Markdown、文章相对资源、内容/主题分离、多语言、稳定 taxonomy/permalink、Tag/Category 路由、Sitemap、多语言 RSS/Atom、Canonical/hreflang、`llms.txt`/`llms-full.txt`/Markdown mirror 全 locale 全量、安全边界、升级回滚不覆盖用户内容。

---

## 2. 方法、输入与边界

### 2.1 输入

| 输入 | 用途 |
|---|---|
| Matrix v2 `ed769139`（82 行 = 81 可判 + F-73 DOC_ONLY） | Feature ID、状态、代码入口、默认值、文档映射 |
| `v2/E-feature-inventory.csv` | 每项功能 `code_entry`、`default`、`state`、证据 |
| `B-issues.csv`（184 条）、`C-prs.csv`（557 条） | 上游 Issue/PR 聚类与 Scope 分类 |
| #15 ICR `40b52ec3` | RH/SEC/OD/C/ICR-E/Shared PoC 约束 |
| 产品基线 `9df2a1a` 源码 | 仅只读核验默认值与共享依赖 |
| Firefly-Docs `f4559e6` | 文档影响判断 |

未重新执行 G0–G3、R1–R11 或 ICR；未重新抓取上游全量历史。

### 2.2 处置定义

- **KEEP**：核心产品能力，默认可用；删除会削弱产品定位或违反 Owner 强制能力。
- **OPTIONAL**：保留能力但默认关闭；禁用时必须无独立路由、无资源、无网络请求、无客户端代码与构建步骤（或按记录的最小共享成本）。
- **REMOVE**：移出产品范围；需迁移说明；删除完成且有回归证据后，相关缺陷才可关闭。
- **DEFER**：证据/决策不足；明确后续条件。

### 2.3 本轮不做

不删除代码、不改配置默认值、不改文档、不采纳上游 PR、不执行 PoC、不生成 Integrated SPEC/PLAN、不合并/发布/部署。

---

## 3. 产品方向与受保护 Scope

### 3.1 定位

Suntory 是 **Astro 原生优先的轻量博客主题**：Firefly-based、Hugo-inspired 内容架构、内容与主题分离、单一 npm 包、声明式配置、高质量 i18n、AI-native authoring、SEO/GEO/LLM-friendly、最小运行时与维护成本。

不是：通用 CMS、新博客框架、社交平台、多媒体娱乐平台、插件开发平台、工程治理框架。

### 3.2 不作为普通 REMOVE 候选

单一包；站点拥有内容/配置/资源；Markdown；文章相对资源；内容/主题分离；多语言内容与界面；稳定 taxonomy/permalink/语言隔离；Tag/Category 独立路由；Sitemap；多语言 RSS/Atom；Canonical/hreflang；`llms.txt`；`llms-full.txt`；每页 Markdown mirror；各 locale 全量 eligible 导出；安全与隐私边界；升级/回滚不覆盖用户内容。

实现方式仍由后续架构裁决与 SPEC 决定；Trim 不改变这些要求。

---

## 4. 完整功能取舍清单（Owner 可直接勾选）

> 81 个可判产品功能；F-73 单独列在 §4.2，不混入统计。所有 Owner Decision 为 UNDECIDED。

### 4.1 产品功能

| Feature ID | 功能 | 推荐 | 理由 | Owner Decision |
|---|---|---|---|---|
| F-01 | 站点元信息 | KEEP | 博客身份与 SEO 的基础，零运行时 | UNDECIDED |
| F-02 | 主题色与明暗模式 | KEEP | 核心视觉与可访问性基础，无网络依赖 | UNDECIDED |
| F-03 | 页面宽度与卡片边框 | KEEP | 基础布局参数，低成本 | UNDECIDED |
| F-04 | 站点起始日期与时区 | KEEP | 生命周期/归档/统计的时间语义输入 | UNDECIDED |
| F-05 | 视图设置面板 | OPTIONAL | 非核心；关闭后零 DOM/JS；默认关 | UNDECIDED |
| F-06 | 运行时设置持久化 | OPTIONAL | 依赖 F-05；关闭时无存储/无 JS | UNDECIDED |
| F-07 | 界面多语言 | KEEP | Owner 强制多语言能力；需修复 silent fallback | UNDECIDED |
| F-08 | 字体配置 | KEEP | 默认零网络；自定义字体是作者选择 | UNDECIDED |
| F-09 | 站点图标与导航 Logo | KEEP | 基础品牌资产 | UNDECIDED |
| F-10 | 内容集合与 Frontmatter Schema | KEEP | 内容契约核心；Owner 强制 Markdown 内容管理 | UNDECIDED |
| F-11 | 导航栏模式与外观 | KEEP | 核心导航；默认值需修正 | UNDECIDED |
| F-12 | 导航链接与页面预设 | KEEP | 核心信息架构 | UNDECIDED |
| F-13 | 站内搜索 | KEEP | 核心发现能力；静态索引无服务端 | UNDECIDED |
| F-14 | 侧边栏布局与可见性 | KEEP | 核心页面布局 | UNDECIDED |
| F-15 | 侧边栏组件编排 | KEEP | 布局系统；具体 widget 单独决策 | UNDECIDED |
| F-16 | 个人资料组件 | KEEP | 个人博客身份，零运行时 | UNDECIDED |
| F-17 | 公告组件 | OPTIONAL | 非核心；默认关，配置后显示 | UNDECIDED |
| F-18 | 分类/标签组件 | KEEP | taxonomy 导航入口；Owner 强制 | UNDECIDED |
| F-19 | 站点信息与统计组件 | OPTIONAL | 统计易造成缓存/确定性耦合（R6）；默认关 | UNDECIDED |
| F-20 | 日历热力图组件 | OPTIONAL | 装饰性；默认关 | UNDECIDED |
| F-21 | 文章目录组件 | KEEP | 阅读核心；需转义修复 | UNDECIDED |
| F-22 | 广告组件 | REMOVE | 博客主题不做广告位；用户可自建页面/组件；删除后零配置零资产 | UNDECIDED |
| F-23 | 背景壁纸模式与图源 | OPTIONAL | 重资产/首屏成本；保留能力但默认静态渐变 | UNDECIDED |
| F-24 | 壁纸轮播与过渡 | OPTIONAL | 依赖 F-23；默认关 | UNDECIDED |
| F-25 | 波浪/渐变/Banner 文案 | OPTIONAL | 非核心视觉；保留基础渐变，复杂波浪默认关 | UNDECIDED |
| F-26 | 全屏与布局切换 | OPTIONAL | 依赖 F-05；非核心 | UNDECIDED |
| F-27 | 页脚 | KEEP | 基础页面结构 | UNDECIDED |
| F-28 | 404 页面 | KEEP | 基础路由完整性 | UNDECIDED |
| F-29 | 页面过渡与容器生命周期 | KEEP | 核心导航体验；实现由 R10/ClientRouter 决策 | UNDECIDED |
| F-30 | 文章列表布局与元信息 | KEEP | 核心列表呈现 | UNDECIDED |
| F-31 | 分页 | KEEP | 核心导航 | UNDECIDED |
| F-32 | 文章元信息/相关/上下篇 | KEEP | 核心阅读与内链；相关集需进缓存键 | UNDECIDED |
| F-33 | 封面图与随机封面 | KEEP | 文章视觉与 OG 输入；随机封面可后续 | UNDECIDED |
| F-34 | 文章加密 | KEEP | Owner 强制安全边界；方案待 OD-05 | UNDECIDED |
| F-35 | 分享与分享海报 | KEEP | 分享是核心；海报为可选子能力默认关 | UNDECIDED |
| F-36 | OG 图生成与加密遮蔽 | KEEP | SEO/GEO 核心；需基线与遮蔽修复 | UNDECIDED |
| F-37 | 沉浸阅读 | OPTIONAL | 非核心；默认关，零运行时 | UNDECIDED |
| F-38 | 代码块增强 | KEEP | 技术博客核心；插件默认需修正 | UNDECIDED |
| F-39 | Mermaid 图表 | OPTIONAL | 重依赖/构建成本；按需启用 | UNDECIDED |
| F-40 | PlantUML 图表 | REMOVE | 依赖外部服务/网络，非核心；删除避免隐私与可用性风险 | UNDECIDED |
| F-41 | KaTeX 数学公式 | OPTIONAL | 构建体积较大；按页启用 | UNDECIDED |
| F-42 | Markdown 扩展语法 | KEEP | 核心写作能力；零运行时 | UNDECIDED |
| F-43 | 文章许可证块 | KEEP | 低成本、作者权益 | UNDECIDED |
| F-44 | 评论系统 | OPTIONAL | 第三方运行时/隐私；默认关，启用时按需加载 | UNDECIDED |
| F-45 | 文章路由与 slug 规则 | KEEP | Owner 强制稳定 permalink；身份模型待 ICR-OD-17 | UNDECIDED |
| F-46 | 归档页 | KEEP | 核心浏览；静态路由 | UNDECIDED |
| F-47 | 分类/标签/系列聚合 | KEEP | Owner 强制 tag/category 路由；series 可选 | UNDECIDED |
| F-48 | 动态页与 Memos | REMOVE | 社交/微博客形态，非博客主题；外部 HTML + 运行时；删除 SEC-06 表面 | UNDECIDED |
| F-49 | 友链页 | OPTIONAL | 静态数据、低成本；非核心，默认关 | UNDECIDED |
| F-50 | 相册页与加密相册 | REMOVE | 多媒体娱乐形态；加密相册资源边界缺陷集中；独立 Gallery 与文章图片分离 | UNDECIDED |
| F-51 | 项目页 | OPTIONAL | 静态集合、低成本；非核心，按需启用 | UNDECIDED |
| F-52 | 书签导航 | OPTIONAL | 非核心；默认关 | UNDECIDED |
| F-53 | Bilibili 收藏 | REMOVE | 外部 API + 个人娱乐数据；非博客核心 | UNDECIDED |
| F-54 | Bangumi 番组 | REMOVE | 外部 API + 娱乐数据 + CSS/封面缺陷；非核心 | UNDECIDED |
| F-55 | VNDB 收藏 | REMOVE | 外部 API + 路径穿越缺陷 SEC-02；非核心 | UNDECIDED |
| F-56 | MyAnimeList 收藏 | REMOVE | 外部 API + 密钥字段；非核心 | UNDECIDED |
| F-57 | 留言板 | REMOVE | 依赖评论后端/社交形态；由可选的评论能力覆盖 | UNDECIDED |
| F-58 | 关于页 | KEEP | 基础页面；应以 content/pages 驱动 | UNDECIDED |
| F-59 | 赞助页 | OPTIONAL | 静态页面；非核心，默认关 | UNDECIDED |
| F-60 | 樱花特效 | OPTIONAL | 装饰；默认关，尊重 reduced motion | UNDECIDED |
| F-61 | Live2D 看板娘 | OPTIONAL | 重运行时/资产；默认关 | UNDECIDED |
| F-62 | Spine 看板娘 | OPTIONAL | 重资产；默认关 | UNDECIDED |
| F-63 | 音乐播放器 | OPTIONAL | 重运行时 + 外部 Meting + 确定性缺陷；默认关 | UNDECIDED |
| F-64 | 图片优化与防盗链 | KEEP | 核心性能与隐私；修正默认 | UNDECIDED |
| F-65 | 图片灯箱 | OPTIONAL | 装饰性 JS；默认关，按需启用 | UNDECIDED |
| F-66 | 入场与交互动画 | OPTIONAL | 装饰性；默认关，尊重 reduced motion | UNDECIDED |
| F-67 | RSS/Atom | KEEP | Owner 强制多语言 RSS/Atom | UNDECIDED |
| F-68 | Sitemap 与 robots | KEEP | Owner 强制 sitemap/canonical；改为谓词过滤 | UNDECIDED |
| F-69 | llms.txt | KEEP | Owner 强制 llms.txt/llms-full/mirror 全 locale 全量 | UNDECIDED |
| F-70 | 动态 JSON API | REMOVE | 仅为 Memos 提供运行时数据；删除后减少公开面 | UNDECIDED |
| F-71 | 分析统计 | OPTIONAL | 隐私与零负担；默认关，按需注入 | UNDECIDED |
| F-72 | 部署与平台适配 | KEEP | Owner 强制可部署；#17 base 缺陷 | UNDECIDED |
| F-74 | 构建工具链与脚本 | KEEP | 核心构建；`--force` 待 ICR-OD-08 | UNDECIDED |
| F-75 | CI 工作流 | KEEP | 工程质量基础 | UNDECIDED |
| F-76 | 组件测试 | KEEP | 回归保障；需覆盖加密/禁用行为 | UNDECIDED |
| F-77 | 配置类型与聚合导出 | KEEP | 配置契约基础；用户面将变为 YAML | UNDECIDED |
| F-78 | 图标系统 | KEEP | 核心 UI；需修正文档与集合边界 | UNDECIDED |
| F-79 | 首屏闪烁治理 | KEEP | 质量与体验基础；与 R10 重放共享常量 | UNDECIDED |
| F-80 | 许可证与上游署名 | KEEP | 法律与上游义务 | UNDECIDED |
| F-81 | 文档站双仓同步 | KEEP | 维护者能力；E8 修正后仍为低严重度 | UNDECIDED |
| F-82 | 全站文章元信息 JSON API | DEFER | 与 content-index/llms 索引重复；ICR-OD-07 未裁决 | UNDECIDED |

### 4.2 DOC_ONLY

| Feature ID | 功能 | 推荐 | 理由 | Owner Decision |
|---|---|---|---|---|
| F-73 | 升级与迁移指引（纯文档） | KEEP (DOC_ONLY) | 消费者契约的一部分；不计入产品功能数量 | UNDECIDED |

### 4.3 按组分组的判断要点

| 组 | KEEP | OPTIONAL | REMOVE | DEFER | 判断要点 |
|---|---|---|---|---|---|
| G1 核心博客与内容管理 | 15 | 0 | 0 | 0 | 内容/路由/列表/封面/页脚/404/图片优化是产品本体 |
| G2 Markdown 渲染与扩展 | 3 | 2 | 1 | 0 | 代码块/扩展语法/许可证保留；Mermaid/KaTeX 按需；PlantUML 依赖外部服务 |
| G3 多语言、搜索、分类与归档 | 6 | 0 | 0 | 0 | Owner 强制 i18n/taxonomy/archive；搜索保留 |
| G4 SEO、Feed、LLM Export | 4 | 0 | 0 | 1 | 强制能力保留；F-82 待索引合并裁决 |
| G5 主题外观与布局 | 6 | 9 | 1 | 0 | 基础布局保留；壁纸/面板/统计/日历按需；广告移除 |
| G6 交互、动画与装饰 | 2 | 2 | 0 | 0 | 导航能力保留；沉浸/动画默认关 |
| G7 音乐、多媒体与相册 | 0 | 5 | 1 | 0 | 独立 Gallery 移除；音乐/看板娘/灯箱可选默认关 |
| G8 外部内容集成 | 0 | 0 | 4 | 0 | 全部移除；外部 API 与个人娱乐数据不属博客核心 |
| G9 个人项目与社交页面 | 1 | 4 | 3 | 0 | 分享保留；友链/项目/书签/赞助可选；Memos/留言板/动态 API 移除 |
| G10 评论、统计与第三方服务 | 0 | 2 | 0 | 0 | 全部默认关；零负担 |
| G11 加密与内容安全 | 1 | 0 | 0 | 0 | 文章加密保留并修复；加密相册随 F-50 移除 |
| G12 工程、构建与分发 | 8 | 0 | 0 | 0 | 构建/CI/测试/类型/图标/许可/双仓同步保留；F-73 DOC_ONLY 另计 |

---

## 5. 推荐统计与最值得删除的功能

### 5.1 统计（由矩阵生成）

| 推荐 | 数量 |
|---|---|
| KEEP | 46 |
| OPTIONAL | 24 |
| REMOVE | 10 |
| DEFER | 1 |
| DOC_ONLY | 1 |
| 合计 | 82（81 产品 + 1 DOC_ONLY） |

### 5.2 最值得删除的 10 项

| ID | 功能 | 删除理由 | 主要收益 |
|---|---|---|---|
| F-48 | 动态/Memos | 社交/微博客形态；外部 HTML 进入 innerHTML（SEC-06）；运行时依赖 | 去掉 XSS 表面、外部 API、动态页与运行时 |
| F-70 | `/api/dynamic.json` | 仅为 Memos 服务；公开数据面 | 减少端点与数据暴露 |
| F-50 | 独立相册/加密相册 | 多媒体娱乐形态；manifest/封面/资源边界缺陷集中（SEC-13/15） | 去掉相册路由、资产与资源泄漏面；文章图片保留 |
| F-53 | Bilibili 收藏 | 外部 API + 个人娱乐数据 | 去掉外部请求与页面 |
| F-54 | Bangumi | 外部 API + 娱乐数据 + CSS/封面缺陷 | 去掉外部请求与维护负担 |
| F-55 | VNDB | 外部 API + 路径穿越缺陷（SEC-02） | 去掉构建期外部抓取与文件写入面 |
| F-56 | MyAnimeList | 外部 API + clientId 字段 | 去掉外部请求与密钥字段 |
| F-57 | 留言板 | 社交页面；评论能力已可覆盖 | 去掉独立路由与后端耦合 |
| F-40 | PlantUML | 外部渲染服务/网络依赖 | 去掉外部服务与超时风险 |
| F-22 | 广告位 | 博客主题不做广告位；示例资产已空 | 去掉配置、组件与维护项 |

**安全说明**：删除功能不等于关闭缺陷。SEC-R11-01/02/03/04/12/13/15 与 SEC-R11-16 在删除完成、回归证据通过前保持 OPEN；不得以“计划删除”作为关闭理由。

---

## 6. 共享依赖与反向消费者风险

这些是 Trim 时最容易误伤的部分；`trim-impact-matrix.tsv` 已逐项标注 `exclusivity_class`。

| 共享面 | 涉及功能 | 风险 | 要求 |
|---|---|---|---|
| 文章图片管线（sharp / astro:assets） | F-33、F-36、F-50、F-64 | 删除相册不能移除文章图片优化 | 保留 sharp/astro:assets；只删相册路由与资产 |
| Markdown 管线 | F-38–F-42、F-69 | 删除 Mermaid/KaTeX/PlantUML 不能破坏基础 Markdown/mirror | 插件按需注册；基础 pipeline 不变 |
| 评论组件 | F-44、F-57 | 删除留言板不能移除评论能力 | 评论保持 OPTIONAL；留言板路由独立删除 |
| Layout/运行时 | F-02、F-05/06、F-23–F-26、F-29、F-37、F-60、F-61、F-63、F-66、F-71、F-79 | 删除装饰功能不能破坏主题重放/首屏/导航 | 共享常量与重放清单保留；可选脚本不注入 |
| 发布谓词 | F-34、F-67、F-68、F-69、F-82 | 不能单独裁剪 feed/sitemap/llms 的资格逻辑 | 一个 Record + 统一谓词；F-82 待合并 |
| 统计与缓存 | F-19、F-32、F-74 | 侧栏统计/相关文章可能进入文章 HTML，影响增量正确性 | 默认关；若启用，统计需移出文章 HTML 或进入 cacheKey |
| 搜索索引 | F-13、F-67、F-68、F-69 | Pagefind 与 sitemap/feed 独立，但共享 URL/资格 | 保留 per-locale 隔离与排除规则 |
| 相册/灯箱 | F-50、F-65 | 删除相册后 Fancybox 仍服务文章图片 | F-65 保留 OPTIONAL，默认关 |
| 加密 | F-34、F-35、F-50 | 删除加密相册不能削弱文章加密 | 文章加密 KEEP；OD-05 未批准 |

---

## 7. 上游 Issue / PR 筛选影响

`upstream-scope-mapping.tsv` 将 184 Issue / 557 PR 的既有聚类映射到 7 类：`RETAIN_RELEVANT`、`OPTIONAL_RELEVANT`、`TRIM_RELATED`、`SHARED_FOUNDATION`、`SECURITY_RELEVANT`、`NEEDS_SCOPE_DECISION`、`OUT_OF_SCOPE`。

要点：

- **RETAIN_RELEVANT / SHARED_FOUNDATION**：核心内容、路由、i18n、SEO、feed、llms、构建、CI、部署、依赖类进入 #4 筛选与 #5/#7/#8 验收。
- **OPTIONAL_RELEVANT**：只在 Owner 选择保留对应功能后进入实施；禁用行为必须验收。
- **TRIM_RELATED**：外部集成、相册、Memos/留言板、PlantUML、广告；删除后相关 Issue/PR 不自动关闭，需删除 + 回归。
- **SECURITY_RELEVANT**：加密与派生出口；全部 confirmed SEC 保持 OPEN。
- **OUT_OF_SCOPE**：admin-panel、feature-ai、sync 等上游治理/实验类，不进入 Suntory。
- **NEEDS_SCOPE_DECISION**：UNKNOWN/证据不足条目，保持未判定。

本轮不采纳、不关闭、不提交任何上游 PR。

---

## 8. Shared PoC Scope Reduction

`shared-poc-scope-mapping.tsv` 重新判定 15 个 Gate 的适用性：

| 类别 | Gate | 说明 |
|---|---|---|
| REQUIRED_ARCH | Q-FIXTURE、Q-PKG、SP-01..SP-08、SP-12 | 保留范围的最小充分架构与内容/路由/发布/构建/升级/诊断可行性 |
| REQUIRED_SECURITY | Q-SP、SP-10 | 安全边界与扫描器资格；删除功能的表面改为“不存在”断言，不得计为 PASS |
| OWNER_SCOPE_DEPENDENT | SP-07 增量部分、SP-09 | 取决于 incremental 与 router 决策；可选功能只在保留后测试 |
| RETAINED_IMPL_ACCEPTANCE | SP-11 | 性能/a11y 预算只对保留 UI；可选功能启用时单独测 |
| 删除功能 | 全部 | 只验证禁用行为：无路由、无资产、无网络、无客户端代码；不实现新架构 |

不执行 PoC、不构建 C0/C1；不因 Trim 减少 R11 原始门禁或关闭条件。

---

## 9. 待 Owner 裁决

所有 82 项均为 UNDECIDED。建议按以下顺序确认：

1. **整体分类**：46 KEEP / 24 OPTIONAL / 10 REMOVE / 1 DEFER 是否接受。
2. **REMOVE 10 项**：F-22、F-40、F-48、F-50、F-53、F-54、F-55、F-56、F-57、F-70。确认删除范围、迁移说明与资产处置。
3. **OPTIONAL 默认关**：尤其是 F-23 壁纸、F-44 评论、F-61/62 看板娘、F-63 音乐、F-65 灯箱、F-71 统计；确认是否全部默认关。
4. **保留但含子能力**：F-08 自定义字体、F-35 分享海报（默认关）、F-47 series 路由是否保留。
5. **F-82**：DEFER，待 ICR-OD-07 决定是否与 content-index/llms 合并。
6. **删除后的安全关闭**：SEC-01/02/03/04/12/13/15 与 SEC-16 必须等删除 + 回归；不得预先关闭。
7. **F-29/路由实现**：Trim 不决定 Swup/ClientRouter；由后续架构裁决。

---

## 10. 验证与证据

| 检查 | 结果 |
|---|---|
| 82/82 Feature ID 覆盖 | PASS（脚本 set 校验；81 产品 + F-73 DOC_ONLY） |
| 无重复/无遗漏 | PASS（E-feature-inventory 对比） |
| Owner 强制能力未被削弱 | PASS（§3.2 逐项映射到 KEEP） |
| 统计由矩阵生成 | PASS（KEEP 46 / OPTIONAL 24 / REMOVE 10 / DEFER 1 / DOC_ONLY 1） |
| OPTIONAL/REMOVE 共享依赖风险 | 已逐项记录（`trim-impact-matrix.tsv`） |
| SHA256SUMS | 见同目录 `SHA256SUMS` |
| 远端回读 | 见 #3 交付评论 |

证据文件：

- `feature-decision-matrix.tsv`（82 行 × 16 列）
- `trim-impact-matrix.tsv`（35 行：24 OPTIONAL + 10 REMOVE + 1 DEFER）
- `upstream-scope-mapping.tsv`（16 行 × 13 列）
- `shared-poc-scope-mapping.tsv`（15 行 × 9 列）

---

## 11. STOP

**STOP：等待 Owner 逐项确认产品功能范围。** 未获逐项确认前，不执行 Trim、不改默认值、不生成实施 PLAN、不进入 Shared PoC/C0、不合并/发布/部署。
