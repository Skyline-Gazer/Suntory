# THEB-40 — 分类、Feed 身份与旧内容处理：开工规格草案

状态：STAGE_0_PREPARATION_ONLY。Owner 已批准阶段 0 的准备工作，不批准后续实施、合并、关闭旧 PR、修改任务状态/权限/凭据/Runtime、主机清理、新模型运行或 W1 释放。本文属于独立历史/实施草案，不是当前产品行为或生效合同。

THEB-40 对应 B2-W1-TAX-ID-LEGACY，常规风险独立复审。输入 921d3ec18709e9ecc53c74bd5ee7469ee08a3baa，正式目标 fix/r2-wp-tax-id-legacy（尚未创建）。[冻结规格](https://github.com/Skyline-Gazer/Suntory/blob/84e06ad5cce7da3546ef87e1f64fccbf1e654ebe/docs/analysis/2026-12-02-round2-neon-planning-closeout/03-corrected-work-package-specifications.md)、[已验收 E-R2-002 v1.1](https://github.com/Skyline-Gazer/Suntory/blob/cf174c97ae0db7abcedd78614b83e21db93fe8da/dispatch/2026-12-03T05-00-00Z/errata/blk-02-feed-urn-erratum.md)、[E-R2-006 迁移映射](https://github.com/Skyline-Gazer/Suntory/blob/cf174c97ae0db7abcedd78614b83e21db93fe8da/dispatch/2026-12-03T05-00-00Z/errata/qfixture-migration-mapping.tsv)。此前 E-R2-007 引用错误；已验收 E-R2-002 优先于旧规格和上轮 TDD 中的回退描述。Feed 指 RSS/Atom 订阅条目；URN 为统一资源名称。

## 范围与接口

仅允许 poc/shared-poc/theme/src/{taxonomy.js,content-tree.js,identity.js,collections.js,collections.d.ts,legacy.js} 及 poc/shared-poc/scripts/tax-id-legacy-selftest.mjs（新增）。禁止修改其他模块、路由、配置、index.js、package.json、冻结夹具或安装包。已验收工具链 b4051d41 只供测试对照，不作为主题运行时 import 依赖。现有 schema 使用 declaredId，规范明确外部 frontmatter id；内部变量可仍称 declaredId，但必须来源于显式 id，不能将 Astro 的生成 entry.id 当作显式 id。对已有 declaredId 输入的兼容/拒绝行为若在冻结材料无法唯一确定，应澄清后实施，不静默发明 alias。非 Feed 内容不受缺 id 的 Feed 规则约束；明确 Feed 资格判定与 THEB-41 的接口，若需跨范围改动提交范围裁决，不自行修改 publication.js 或 RSS 路由。

## 需求 → 测试（待实跑）

| 需求 | 先写测试（预期行为） |
|---|---|
| OUT-0347 / RC-01 | 未注册合法字符串标签确定性生成隐式 term（slugified id，raw/normalized label），已注册多语言项保留；非字符串/空白拒绝。 |
| BLK-02=A / E-R2-002 §1–5 | Feed 条目显式 id → 所有 locale 均 urn:post:<id>:<locale>；缺 id 失败关闭（exit 2 合同），不回退；非 Feed 诊断夹具无 URN 要求。测试 raw 输入 locale 小写规范化、合法百分号编码大写规范化、非法冒号/不完整百分号/不合规字符拒绝、已生成 URN 严格验证；碰撞按解码字节及规范化 locale 比较，a%3Ab 与 a%3ab、hello 与 %68ello 同 locale 碰撞，列双路径；Hello 与 hello 不得错误合并；同 id 跨 locale 合法。 |
| E-R2-002 §6–7 / E-R2-006 | 文件移动、slug、默认 locale 配置、域名/site/base 变化保持实际 locale 的 URN；移入不同 locale 是显式迁移。MIG-005/006 未修改冻结夹具作为负例，正例仅在 scratch 副本按映射排除指定旧条目并记录。MIG-009 非 Feed 无 URN 期望。 |
| OUT-0344 + locale URL bug | ja/hello.md 无 slug 时 URL ID 不双重 locale；默认与非默认 locale 保留段均拒，完整保留段诊断；显式 slug 及正常默认 locale 回归。 |
| OUT-0361 / OUT-0266 | 旧相册 manifest/cover/metadata 按条隔离并产生可行动 WARN，不把旧相册内容发布；受保护/加密旧文章仍 fail-closed。用原冻结 FX-LEGACY-GALLERY 与 FX-STATE-EXPIRED-PROTECTED 构造各自负例及正常条目回归；不把相册 WARN 泛化为允许加密文章降级。 |

**纠正 Neon F6：** E-R2-006 表是 Feed 身份迁移映射，不是相册字段清单。实际冻结 Q-FIXTURE 见固定短 SHA [legacy-gallery 夹具](https://github.com/Skyline-Gazer/Suntory/tree/0e108359/docs/evidence/2026-12-01-shared-poc-q-fixture/fixtures/sites/legacy-protected/content/albums/legacy-gallery) 和 [expected-outcomes.tsv](https://github.com/Skyline-Gazer/Suntory/blob/0e108359/docs/evidence/2026-12-01-shared-poc-q-fixture/expected-outcomes.tsv) OUT-0361、OUT-0266。实际夹具包含 urls.txt、cover.svg、metadata.json 和 originals；metadata 含 cover、encrypted、password、title（不复制值）。这些是已观察夹具，不是完整产品字段规范。开工前从 OD-02/05、RC-04、冻结 fixture/验收条款确认相册识别/隔离边界与不发布行为；若范围内无法实现完整隔离或存在字段歧义，局部阻塞并请求具体澄清，不假装已解决。

## 验收及未决项

先在固定候选基线写可观察失败测试，记录实际失败原因；最小实现使测试通过，回归不人为造红；独立 Reviewer 从精确候选 SHA 干净目录复跑，检查全部需求、负例、范围及作者/复审者有效家族、来源、Run 身份。测试尚未执行。硬前置：有效新勘误、权限验证、规则注入、目标分支初始化、明确 Feed 接口/相册范围与原有 W0 勘误验收、合格执行与复审、Owner 单独释放。与 THEB-42 文件不重叠，但共同资源需预检，W2 仍需全部五包。任何未清晰项不得派发。
