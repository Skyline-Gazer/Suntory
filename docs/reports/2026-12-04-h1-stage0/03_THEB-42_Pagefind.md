# THEB-42 — Pagefind 搜索索引：开工规格草案

状态：STAGE_0_PREPARATION_ONLY。Owner 已批准阶段 0 的准备工作，不批准后续实施、合并、关闭旧 PR、修改任务状态/权限/凭据/Runtime、主机清理、新模型运行或 W1 释放。本文属于独立历史/实施草案，不是当前产品行为或生效合同。

THEB-42 对应 B2-W1-PAGEFIND，常规风险独立复审。固定候选 921d3ec18709e9ecc53c74bd5ee7469ee08a3baa；正式目标 fix/r2-wp-pagefind（尚未创建）。[冻结规格](https://github.com/Skyline-Gazer/Suntory/blob/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/03-corrected-work-package-specifications.md) RC-02 / OUT-0398/0354/0496/0014/0479。Pagefind 是静态 HTML 搜索索引工具。

仅新增 poc/shared-poc/theme/src/search-pagefind.js 与 poc/shared-poc/scripts/pagefind-selftest.mjs。禁止修改现有 src 模块、index.js、package.json、其他工作包及冻结资产。仓库根 package.json 有 Pagefind，候选主题和消费者 package.json 无此依赖；不得把根目录偶然可解析依赖当作发布包正确声明。

| 需求 | 先写测试（待实跑） |
|---|---|
| 构建 hook | 对合成静态输出执行独立 hook，生成 dist/_pagefind 或已配置 bundle，重复同输入验证确定性输出；不能只是 mock 返回成功。 |
| 多语言 | 使用 Pagefind Node API 对英文、中文、日文词条实际查询命中。 |
| 资格与隐私 | 对 data-pagefind-ignore 哨兵页查询零命中；覆盖 private/draft/noindex/unlisted 的既定 publication.search 资格约束；W1 证明 hook 尊重标记，W2 验证真实页面标记/排除全链，不能声称 W1 生成 HTML 已正确。 |
| 缺依赖 | 隔离无 Pagefind binary/API 的测试环境，构建非零退出，不静默空索引；避免意外从仓库父目录解析依赖。 |
| npm/pnpm | W1 分别在临时独立消费者测试目录安装适当已声明 Pagefind 测试依赖、运行 hook 与上述查询/排除/失败用例，无 postinstall；W2 负责主题正式 package.json 声明及 index.js 接线，并在真实 npm/pnpm 消费者安装打包产物后重做完整测试，W3 独立安装资格验收。不得把 W1 临时夹具结果冒充正式包验收。 |

W2 的依赖声明与接线归属已有独占路径；将正式消费者安装验收明确跨阶段保留的方案须 Owner 同意并写入有效规格，不能暗中降低原 W1 验收。若完整 W1 验收要求与禁改 package.json 无法兼容，先批准范围/验收勘误，未批准则 THEB-42 保持局部阻塞。无需把独立 THEB-40 一并停掉。若两包共享临时目录/依赖缓存/端口/额度，先拆开或串行资源使用；两包写入范围不重叠，W2 汇聚前仍需接口和语义复核。

TDD 先记录新行为测试失败原因（模块缺失等须区分环境错误），再最小实现和实际通过，重构保留行为；独立复审在干净目录基于准确候选 SHA 验证 CJK（中日韩文字）、排除与缺依赖，以及 npm/pnpm 的证据。开工前需正式目标分支、合格角色、规则加载、必要权限/编排实测、明确上述 W1/W2 边界及 Owner 单独释放。未执行产品代码或测试。
