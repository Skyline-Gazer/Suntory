# 工程文档索引

本目录是 Suntory 的权威工程文档：每个主题一个文件，只描述当前代码库的真实行为。上游遗留的 `code-groups.md` 与 `README.ja.md` / `README.ko.md` / `README.zh-TW.md` 保留上游内容，Node.js 要求与当前项目保持一致。

| 文档 | 主题 |
| --- | --- |
| [`architecture.md`](architecture.md) | 架构：技术栈、渲染模型、Swup、i18n、路径别名、生成常量 |
| [`content-guide.md`](content-guide.md) | 内容创作：四类集合、frontmatter、系列、文章附件与旧字段迁移、脚手架命令 |
| [`configuration.md`](configuration.md) | 配置：`src/config/` 体系、类型镜像、`@/config` 桶导出、环境变量 |
| [`markdown-pipeline.md`](markdown-pipeline.md) | Markdown：remark/rehype 管线顺序、作者语法、Expressive Code |
| [`features.md`](features.md) | 功能地图：功能域 → 入口文件 + 配置 + 关闭行为 |
| [`deployment.md`](deployment.md) | 部署：构建管线、Vercel / Cloudflare Workers / GitHub Pages |
| [`packaging-contract.md`](packaging-contract.md) | npm 包边界、公开入口与运行时文件 |
| [`consumer-install.md`](consumer-install.md) | 使用 npm 或 pnpm 安装主题包并构建站点 |
| [`release-readiness.md`](release-readiness.md) | Issue #8：Option A 分发边界、机器证据与未关闭门禁说明 |
| [`wp-l5-r8-contract-delta-v1.5.md`](wp-l5-r8-contract-delta-v1.5.md) | R8 的 Node.js 24 运行时修订（[激活记录](contract-activation-r8-2026-12-15.md)） |
| [`wp-l5-r8-contract-delta-v1.6.md`](wp-l5-r8-contract-delta-v1.6.md) | R8 前瞻性路由与比较修订（[激活记录](contract-activation/activation-r8-v1.6.md)） |
| [`wp-l5-r9-contract.md`](wp-l5-r9-contract.md) | R9 消费者契约冻结条款（WP-L5-R9 / GATE-L5-R9） |
| [`wp-l5-pkg-contract-delta-r2.md`](wp-l5-pkg-contract-delta-r2.md) | 主题包验收范围修订，涵盖文章发布和附件 |
| [`wp-l5-r9-contract-delta-v1.1.md`](wp-l5-r9-contract-delta-v1.1.md) | R9 契约增量 v1.1（验收范围与证据修正） |
| [`wp-l5-r9-contract-delta-v1.2.md`](wp-l5-r9-contract-delta-v1.2.md) | R9 契约增量 v1.2（Harness 与证据闭环） |
| [`wp-l5-r9-contract-delta-v1.3.md`](wp-l5-r9-contract-delta-v1.3.md) | R9 前瞻性原生资格委派修订（[激活记录](contract-activation/activation-r9-v1.3.md)） |
| [`wp-l5-dep-compat-contract-v3.md`](wp-l5-dep-compat-contract-v3.md) | DEP-COMPAT 依赖兼容性契约 Revision 3（WP-L5-DEP-COMPAT） |
| [`wp-l5-dep-compat-contract-delta-v3.1.md`](wp-l5-dep-compat-contract-delta-v3.1.md) | DEP-COMPAT 前瞻性原生资格与 P-15 委派修订（[激活记录](contract-activation/activation-dep-compat-v3.1.md)） |
| [`wp-l5-dep-compat-contract-delta-p15.md`](wp-l5-dep-compat-contract-delta-p15.md) | DEP-COMPAT P-15 防绕过追加要求（[激活记录](contract-activation/activation-dep-compat-v3.1.md)） |
| [`contract-activation-dep-compat-2026-12-14.md`](contract-activation-dep-compat-2026-12-14.md) | DEP-COMPAT Revision 3 激活记录 |
| [`wp-l5-dep-compat-supported-versions.md`](wp-l5-dep-compat-supported-versions.md) | Family A 受支持版本与保留区间说明 |
| [`upgrade.md`](upgrade.md) | 主题升级、回滚与内容迁移 |
| [`conventions.md`](conventions.md) | 约定：代码风格、命名、滚动性能、提交规范 |
| [`ci.md`](ci.md) | CI：工作流矩阵、当前触发状态、测试 |
| [`performance-baseline.md`](performance-baseline.md) | 性能基线：`Performance_Budget=B` 冻结上限、测量方法、注册的基线债务、WCAG AA pre-GA 清单 |
| [`asset-provenance.md`](asset-provenance.md) | 资产来源与许可：第三方库、字体、演示素材的核对结果与分发闸门 |
| [`code-groups.md`](code-groups.md) | 代码块分组语法专项（上游遗留） |

入口：根目录 [`AGENTS.md`](../AGENTS.md)（按任务类型选文档）、[`CLAUDE.md`](../CLAUDE.md)（速览）、[`README.md`](../README.md)（产品介绍）。

## 维护规则

1. **行为变更必须在同一 PR 内更新对应文档。** 文档描述的是当前代码；PR 合并后文档即失效。
2. **一个主题一个文件。** 新主题新建文件并加入上表，不要把多个主题塞进一个文档。
3. **先验证再写。** 命令必须在 `package.json` 中存在、路径必须真实存在，才能写进文档。
4. **不复制权威文档。** 其他文件引用 `docs/`，不要把它的内容拷贝到 README、skills 或规则文件里重复维护。
5. **删除的文档从索引移除。** 文档被替换或作废时，同步更新本表，不留死链接。

## 独立历史案例索引（非现行产品行为文档）

历史案例独立归档于 `audit-and-analysis` 分支的 `docs/case-studies/`，不属于上述权威产品文档范围，不作为执行授权或现行行为依据。参见[先验证需求，再设计恢复机制](https://github.com/Skyline-Gazer/Suntory/blob/0f28ccb4805f5f51ee39cc1596fb5784d0f0a2c2/docs/case-studies/n7-requirement-driven-architecture.md)与[Multica 宿主资源耗尽与依赖生命周期案例](https://github.com/Skyline-Gazer/Suntory/blob/0f28ccb4805f5f51ee39cc1596fb5784d0f0a2c2/docs/case-studies/multica-host-resource-and-dependency-lifecycle.md)。
