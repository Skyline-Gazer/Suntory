# ADR · Track B 主题架构决策（Firefly 作为 Astro 主题依赖）

- 状态：**REVIEW**（等待 Owner 批准，未实施）
- 日期：2026-11-29
- 对应：Suntory #36（Track B）、#2–#7、SPEC `docs/specs/2026-11-27-unified-content-architecture-spec.md`、PLAN `docs/plans/2026-11-27-unified-content-contract-plan.md`
- 上游基线：Firefly `5de25c40cf3778451107dd2508e869536dac27ad`
- 证据：`docs/evidence/2026-11-28-firefly-theme/`；研究记录 `docs/analysis/2026-11-28-firefly-theme-integration-research.md` R2–R6

## 背景

Suntory 需要一个可以长期跟随上游、同时让站点完全拥有内容与配置的产品主题。候选有三种：直接把 Firefly fork 成 Suntory 主题、把 Firefly 作为 Astro 主题依赖、抽取组件重写。Track A 已审计了 Firefly 基线质量与路径假设，#35 的 FF-3/FF-6/FF-8/FF-13/FF-16 是本决策的输入。

## 决策

采用 **方案 B：Firefly 作为只读 Astro 主题依赖**。

主题（`firefly`，随站点以 `link:` 或 tarball 安装）保留：

- 原始路由（首页分页、文章详情、归档、标签、分类、系列、RSS/Atom、OG、Pagefind 页面）
- 原始组件树与视觉/交互（Swup、壁纸、导航、搜索、系列导航）
- 默认配置与 schema

主题新增且仅新增：

1. `firefly()` Astro 集成：`injectRoute` 注入主题路由，`vite.define` 注入跨包资源解析（OG 字体目录、原生渲染器绝对 URL）。
2. `defineFireflyCollections(contentDir)`：单一 schema 工厂，站点以相对路径声明自己的内容根。
3. 两个显式覆盖槽：`MainGridLayout`、`Footer`。覆盖文件通过包 subpath 导入真实原件，禁止任意路径覆盖。

站点拥有：`content/`、`public/`、`site.json`、`astro.config.mjs`、覆盖文件。主题目录在安装/构建/预览/开发/升级/回滚全过程中零改动（inventory 对比相等）。

## 被否决的方案

- **A · fork 成 Suntory 主题**：上手快，但永久分叉，上游每次升级都变成手工合并；站点与主题边界消失，站点无法只拿自己需要的东西。Track A 已把 fork 形态证伪为长期方案。
- **C · 抽取组件重写**：可控性最高，代价是重写全部渲染器与交互，并承担 Firefly 已修过的视觉/交互缺陷回归。没有 PoC 支撑，风险高于收益。

## 依据（证据 → 结论）

| 证据 | 结论 |
| --- | --- |
| 同一 fixture 在链接模式与真实 tarball 模式下构建、预览、开发、搜索、Swup、SEO 全部通过 | 方案 B 在生产与开发两条链路上成立，不依赖 monorepo 便利 |
| 主题在六类操作后 inventory 不变 | “只读依赖”是可验证属性，不是口号 |
| 独立站点内容根内的 Markdown/MDX 相对图、`draft`、`lang`、`series` 均按主题原生语义工作 | 不需要移植 Shirone 的内容物化/双 schema |
| 重复 `slug` 静默覆盖，无告警 | 集成层必须新增站点侧 fail-fast 校验 |
| 链接模式要求站点与主题共享非根祖先 | 文档化限制；跨根场景只能用打包模式 |
| 封面解析只覆盖主题 `src/`、站点 `public/` 与远程 URL | 封面资产约定必须写入作者文档 |

## 后果

- 正向：上游可用固定 SHA 追踪；站点数据与主题代码物理分离；升级有可重复矩阵可回归。
- 负向：多一层集成代码需要随 Astro 版本演进维护；链接模式的祖先限制对本地合作者不友好；需要新增 `id` 唯一性校验这一非主题逻辑。
- 未决：Trim Down（裁剪未用页面/配置/功能）属产品范围，与本 ADR 解耦；正式 Integration 实施需 Owner 批准后另行 PLAN。

## 未覆盖

- Firefly 完整发布流水线（FF-6）与 Suntory 部署链路的一致性未验证。
- 上游资产与媒体授权未核实，因此本 ADR 不附带可公开的 Firefly 分支树，只发布补丁与复现说明。
- 子路径部署（FF-16）与标签空白（FF-13）为 Track A 记录的既有问题，本 ADR 不声称已修复。
