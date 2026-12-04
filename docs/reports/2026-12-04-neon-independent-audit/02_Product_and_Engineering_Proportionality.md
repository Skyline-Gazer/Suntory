# 02 — Product and Engineering Proportionality：产品复杂度与工程体系合理性审计

本分册完成 **Audit A**，回到第一性原理审视 Suntory 的真实产品形态，区分“产品固有复杂度”与“工具链自造复杂度”，判定是否存在 **Meta-engineering Trap（元工程陷阱）**。

---

## 一、重新认识 Suntory：真实产品与实际复杂度

经直接核验远端 `main@9df2a1a2`、`dev@f3f1c085` 与候选源 `research/shared-poc-candidates@921d3ec1`（`VERIFIED_SOURCE`）：

1. **产品定位**：Suntory 是以 `Firefly v6.17.0`（Astro 7 + Svelte 5 + Tailwind 4 + Stylus）为基线重建的独立博客主题产品，最终交付物为一个可独立安装的 npm 包 `suntory-theme`、一个极简 Thin Starter 及可选 CLI，确保用户站点自有 `content/config/assets` 在主题升级与回滚时零覆盖。
2. **实际代码规模（W1 候选基础 `poc/shared-poc/theme`）**：
   - `package.json`：`suntory-theme@0.0.0-poc.5`，仅 **1 个生产依赖**（`yaml: 2.9.1`）与 **1 个 peerDependency**（`astro: ^7.4.13`）。
   - 核心源码：`index.js`、`bin/cli.mjs`、`src/` 下约 12 个 JS 模块（`collections.js`、`config.js`、`content-tree.js`、`data.js`、`dates.js`、`identity.js`、`legacy.js`、`paths.js`、`publication.js`、`respond.js`）加默认/多语言静态路由模板（`rss.xml`、`atom.xml`、`sitemap.xml`、`llms.txt`、`llms-full.txt`、`posts/[...slug].md`）。
   - W1 五个真实产品工作包（`THEB-39..43`）的范围清晰且彼此文件所有权完全不相交：
     - `THEB-39`：配置诊断（`OUT-0488` 移除键提示）、安全默认、`devPrivatePreview`、分类 slug；
     - `THEB-40`：Taxonomy Registry、统一 Feed URN（`urn:post:<declaredId>:<locale>`）、遗留元数据处理；
     - `THEB-41`：公开表面资格矩阵（`private/draft/unlisted/noindex`）、JSON-LD/OG/Markdown 镜像/Feeds；
     - `THEB-42`：Pagefind 多语言/CJK 索引及资格过滤；
     - `THEB-43`：Page Bundle 附件词法与 `realpath` 严格路径包含防护。

**客观评估**：Suntory 并非简单的静态页面模板——它的**多语言身份一致性、公开面防泄漏（private/draft/legacy）、附件路径穿越防护、npm/pnpm 外部消费者打包与无损升级**确属中等偏上的工程复杂度，值得投入严谨的自动化测试与独立安全复核。**但它绝不是高并发分布式数据库、多租户云控制面或操作系统内核。**

---

## 二、风险归因矩阵：产品固有风险 vs 编排工具链自造风险

| 风险类别 | 具体风险项 | 归属 | 合理工程治理手段 | 当前实际投入方式（过度设计证据） |
| :--- | :--- | :--- | :--- | :--- |
| **内容与安全边界** | 私有/草稿文章泄漏到 Feed/Sitemap/llms/Pagefind；附件 symlink 路径穿越；遗留加密文章静默失败 | **产品固有风险** | 确定性单测 + 负向安全测试 + GitHub CI 必过门禁 + 1 次独立代码审查 | **0 次 W1 Run 执行**（被上游锁修复完全阻塞） |
| **身份与构建确定性** | Feed URN 冲突、默认语言前缀漂移、升级覆盖用户文件、`OUT-0488` 假 PASS | **产品固有风险** | 固定 Fixture + 外部 npm/pnpm consumer 打包冒烟测试 + SHA256 文件不变性校验 | 研究与规划已极度充分，但尚未进入 W1 代码实现 |
| **前端导航与可访问性** | Swup vs Astro ClientRouter 选型、a11y、性能预算 | **产品固有风险** | 4 方案对照实验（W4）+ Playwright/axe 真实浏览器检查 | 合理排在 W4，未阻塞 W1 |
| **多 Agent 并发写同一本地 JSON** | `checkpoint.mjs` 文件锁竞态、inode 复用、EIO 后状态误报、musl 不兼容、`koffi` 根目录未安装 | **编排工具链自造风险** | **直接消灭共享可变本地状态**（改为每分支不可变提交或单写者） | 投入 **37 次 Run、~20h15m、~51M tokens** 修 `koffi` `flock(2)`，且 `THEB-46..48` 仍在继续加码！ |
| **多 Agent 调度、交接与角色仪式** | Workflow Step 绑定过期、Wakeup 漏派/重派、V3 4 平面 / 5 角色 / 7 套 Skill / 18 册报告 / PR Review Steward | **编排工具链自造风险** | 单一受控 Builder + 标准 GitHub PR + 独立 Reviewer（人工或极简触发） | 投入 **52 次 Integrator Run + 23 次 Planner Run + 18 册 V3 文档**，且实时验证仍发生“纸面合规” |
| **跨 Harness/Runtime 稳定性** | `agy` exit status 2、`magpie` 网关模型归因不透明、`<TMPDIR>` `EDQUOT`、9.2 GB 目录逃逸 | **编排工具链自造风险** | 仅使用已验证稳定直连工具；故障工具直接移出关键路径 | 反复消耗 6 次失败 Run、引发大规模上下文维护与权限争论 |

---

## 三、Meta-engineering Trap（元工程陷阱）判定：`CONFIRMED`

用四项硬指标检验是否存在元工程陷阱（`VERIFIED_RUNTIME`）：

1. **投入产出比倒挂**：全项目 143 次 Run 中，**107 次（74.8%）为协调/规划/审查 Run**（仅 `Suntory Integrator` 一角就占 52 次 = 36.4%），真正干活的 Executor 仅 36 次（25.2%），其中投入到 W1–W3 真实产品代码的为 **0 次（0%）**。
2. **治理复杂度远超产品复杂度**：目标产品 `suntory-theme` 仅依赖 1 个 `yaml` 包；但为了给尚未开始编写的 5 个 JS 模块提供“并发恢复护栏”，团队在 PoC 工具链里引入了 `koffi` 原生 C-FFI 绑定（直接调用 `libc.so.6` `flock(2)`）、524 行锁管理状态机、1,035 行锁自测脚本，以及多达 **36 个 WP / 9 个 External Gates / 106 条有向边**的 6 层授权梯子（`L0–L5`）与 **18 册 V3 架构报告**。
3. **工具链缺陷反向锁死产品交付**：R5/R6 指令两次白纸黑字写明 `"Priority: Suntory product delivery."`，但实际行为却是把全部时间、配额与 Owner 注意力继续砸在 `THEB-38` → `THEB-46/47/48` 的元治理闭环上。
4. **“多 Agent 编排”被隐性当成了 Suntory 产品的先决条件**：事实上，Suntory 是一个单一开发者或单个强力 Coding Agent 在几天内即可按模块推进的 Astro npm 主题包。多 Agent 编排只是**可选的交付加速手段**；当它带来的协调、锁修复、复审归因与故障排错开销**高于**直接开发产品本身的成本时，它就从加速器退化为了净负资产。

---

## 四、审计结论与比例重构原则

- **应该保留重度工程严谨性的地方（仅限于产品本身）**：W1–W3 的 5 个产品模块合同、安全负向测试（隐私泄漏/路径穿越/遗留内容）、外部 consumer 打包与无损升级验证、独立代码审查与真实浏览器验收。
- **必须立刻砍掉的元工程膨胀**：自研本地共享文件锁与 `koffi` FFI、候选自签式 `verify-head-n7.mjs`、5 角色常驻/半常驻编排仪式、为单一 npm 主题搭建通用多 Agent 控制面 V3（`#41` 与 `#31` 继续严格留在关键路径之外）。
- **核心准则**：**以“每周真实合并并通过独立验收的 W1–W3 产品 PR 数量”作为唯一北极星指标；任何不能在 1 个工作日内缩短 W1 交付周期的治理基建，一律移出关键路径。**
