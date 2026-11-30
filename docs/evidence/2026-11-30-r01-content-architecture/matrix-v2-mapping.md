# R1 ↔ Matrix v2 Feature ID Mapping（冻结矩阵 `ed769139`，82 行实读；本表不改动 Matrix v2 任何判定）

分类维度 = R1 内容契约对该 Feature 的依赖类型。产品 Trim 属 #3 裁决，本表只登记「Trim 发生时契约侧的影响面」，不做取舍建议。

## A. Scope-independent Foundation（与任何 Trim 决策无关，契约本体）

| F-ID | 契约映射 | R1 证据/章节 |
|---|---|---|
| F-10 内容集合与 Frontmatter Schema | CC-1/CC-2 核心对象；baseline `src/content.config.ts:33-143` → 工厂化+context schema | PoC 01-03；报告 §1.3/§3 |
| F-45 文章路由与 slug 规则 | CC-3：id 单源（URL/GUID/cacheKey） | PoC 02,11 |
| F-34 文章加密 | CC-5 派生面政策（继承现产品值） | safety.md/content-guide |
| F-64 图片优化与防盗链 | CC-3 资源解析（astro:assets 原生） | PoC 02,04,05 |
| F-43 文章许可证块 | CC-2 元数据字段（licenseName/Url 保留） | baseline schema |
| F-04 站点时区/起始日期 | CC-4 日期语义输入（D3） | 报告 §3.2 |
| F-72 部署与平台适配 | CC-9：`dist/` 自含、无平台绑定、base/site | PoC 02 |
| F-74 构建工具链与脚本 | CC-8：版本化升级/回滚通道 | PoC 07 |
| F-73 升级与迁移指引（DOC_ONLY） | CC-8 迁移语义（Firefly/Hugo 平移） | 报告 §6 |

## B. Conditional Feature Requirement（功能保留时契约必须覆盖其内容语义）

| F-ID | 条件 | 契约条款 |
|---|---|---|
| F-33 封面图 | 若保留封面 | `image: image()` 校验+优化（baseline 裸 string 缺口关闭） |
| F-36 OG 图 | 若保留 OG | locale/受保护遮蔽走 CC-4/5 出口 |
| F-37 沉浸阅读 / F-32 post.* | 若保留 | 消费同一集合 entry，不改契约 |
| F-38 代码块增强 / F-39 Mermaid / F-40 PlantUML / F-41 KaTeX | 若保留对应 MD 能力 | R1.4 移植性分级（theme-coupled 语法 + 各出口降级） |
| F-42 Markdown 扩展（admonitions/tabs/steps/cards/图片网格） | 若保留 | R1.4 映射表；llms 镜像降级规则与 R7 对齐 |
| F-47 分类/标签/系列聚合页 + F-18 侧栏分类/标签 | 若保留 taxonomy | CC-3 只供 id/URL 单源；路由形态归 R5 |
| F-48 动态/Memos 集合 | 若保留 | 同构集合（CC-2）；`dynamic.json`（F-70）出口走 CC-4 过滤器 |
| F-51 项目页集合 | 若保留 | 同构集合（CC-2） |
| F-57 留言板 / F-58 关于页 / spec 集合 | 若保留 | `content/pages/` standalone 语义（CC-1） |
| F-67 RSS/Atom、F-68 sitemap/robots、F-69 llms.txt、F-70/F-82 JSON API | 若保留对应出口 | CC-6：所有出口消费同一 `eligible()`+URL 构造（PoC 四出口参考实现）；R7/R8 拥有细节 |
| F-07 界面多语言 | i18n 属主题资产 | CC-1：不建用户 i18n 目录；locale 内容布局 D2（R2） |
| F-08 字体配置 / F-78 图标系统 | 主题资产域 | R1.5：包内资产+构建生成物，不占内容契约 |
| F-13 站内搜索（Pagefind） | 若保留 | CC-4 Search 列（受保护/unlisted 不入索引，R2/R6） |

## C. Trim-dependent Requirement（Trim 直接改变目录/集合/出口是否存在的契约分支）

| F-ID | Trim 影响 |
|---|---|
| F-46 归档页 | `/archive/` 路由与集合查询入口存废 |
| F-49 友链页 | `content/data/friends` 数据集合需求 |
| F-50 相册页 | 相册数据源（现仓外 `public/gallery`）→ 内容归属需同步决策 |
| F-52/F-53/F-54/F-55/F-56 书签/Bilibili/bangumi/VNDB/MAL | 外部数据集合与快照策略（R1.5/R6/R11 接口）；个人标识演示值问题已在 Matrix（G2-03） |
| F-59 赞助页 / F-60 樱花 / F-61/F-62 看板娘 / F-63 音乐 | 非内容契约核心；Trim 不影响 CC-1~9 主干 |
| F-44 评论系统 | 若保留：评论开关是 post frontmatter（`comment` 字段归属 CC-2 候选） |
| F-22 广告组件 | 若保留：资产引用走 `public/` 与 CC-3 优先级 |
| F-23/F-24 壁纸与图源 | 若保留：图源引用规则（CC-3 外链优先） |
| F-35 分享海报 | 若保留：受保护遮蔽（CC-5） |

## D. Deferred / Unknown

| F-ID | 状态 |
|---|---|
| F-01~03,F-05,F-09,F-11,F-12,F-14~29（C1/C2 配置与外观） | 归 R3/R10；仅 F-01(site_url/lang)、F-12(nav) 作 CC 输入接口 |
| F-06 运行时持久化 | R10 |
| F-71 分析统计 | R3/R11 secret 边界 |
| F-75/F-76/F-77/F-79/F-80/F-81 | 工程/文档域；其中 **F-81 受 errata E8 暂缓复核**——本 R1 引用 Matrix v2 行不吸收 E8 未决判定 |
| F-65 灯箱、F-66 动画 | R10 |
| 附件解析（R1 新发现） | Matrix v2 无对应行 → 建议作为**新候选能力**进入 #3 范围裁决，本任务不擅自开 issue |

统计：A 9 项、B 13 组、C 10 组、D 其余；覆盖 82 行中 R1 相关全部行；未改任何冻结判定。
