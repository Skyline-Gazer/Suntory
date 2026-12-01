# SP-04 — Routing、Taxonomy、Permalink · Shared PoC Gate 证据

- **任务**：THEB-8 / SP-04（Multica issue `01a230a7-6a97-705b-871f-8ba0ff1d9427`）
- **分支**：`sp-04-poc`（自 `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` 建立）
- **验收目标**：GATE_ACCEPTANCE（非 EVIDENCE_ACCEPTANCE）
- **结论**：`SP-04-GATE = FAIL` — 17 条 BINDING_ACCEPTANCE 中 **6 PASS / 1 PARTIAL / 10 FAIL / 0 NOT_VERIFIED**
- **执行输入**：EXE-005、EXE-006、EXE-007 全部 PASS（构建 v1/v2/v3、路由清单、身份连续性）
- **负向控制**：5/5 全部 DETECTED
- **冻结输入完整性**：PASS（未修改任何冻结输入）

## 1. 范围

仅执行 SP-04 授权的 Routing / Taxonomy / Permalink 契约验证：对冻结候选 C1（`suntory-theme@0.0.0-poc.5`）在冻结 Q-FIXTURE 上做只读消费，产出绑定结果与证据。不涉及 SP-01/02/03/05/06/07、SPEC、Gate B、发布或 PR 合并（见 `task-contract.tsv` 的 `scope_out`）。

## 2. 冻结输入与完整性

| 输入 | 引用 | 校验 | 结果 |
| --- | --- | --- | --- |
| Q-FIXTURE | `research/shared-poc-q-fixture@0e108359228e834b7d15c85ad58161da1c86f6dd` | `sha256sum -c SHA256SUMS`（671 项） | 全部 OK |
| Q-FIXTURE SHA256SUMS 摘要 | — | `sha256(SHA256SUMS)` | `cc7b6dcfcbe2acc1c94c82343fa9960b375dd74dbcddf3377a772e0a321761b2` |
| Q-FIXTURE 树摘要 | — | 逐文件排序摘要 | `3caa8c1ea7cd2733b6b6f803d7659ffc4b1170bba1edb1123432c7bd6db26af5` |
| Q-PKG | `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` | `sha256sum -c SHA256SUMS`（271 项） | 全部 OK |
| 候选 C1 | `suntory-theme-0.0.0-poc.5.tgz` | sha256 / 字节数 | `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2` / 17827 |
| Q-SP | `research/shared-poc-q-sp@8559fc22cf8ec11a7b1b998a280b37d9c8e5ee68` | 记录（本任务不消费扫描器） | `8a0c9a07…592984` |

冻结行（register / gate-coverage / gate-outcome-coverage / expected-outcomes / execution-input-contract）逐字复制于 `frozen-rows/`，与归档 `audit-and-analysis@2d3be761` 一致。未修改、未重写、未“修复”任何冻结输入。

## 3. 运行环境

Node v24.22.3 · npm 11.19.1 · pnpm 12.23.0 · Python 3.14.4 · Linux 7.0.0-44-generic · DevBox（详见 `environment.json`）。依赖安装使用冻结 C1 的 packed `file:` 安装；npm 为主路径，pnpm 用于 2 个站点的 parity 复核。

## 4. 方法

1. **只读抽取**：冻结树解包到磁盘后端 scratch，候选 tarball 校验后安装；不改动源树。
2. **显式 fixture→SPEC 适配**：`harness/map-fixture.mjs` 将 Q-FIXTURE 的输入方言映射到 C1 的 SPEC（`suntory.config.yaml`、`taxonomies.tags`、`declaredId`/`image`），每条映射/丢弃/未解析决策写入 `mapping/*.tsv`。fixture 规范声明字段拼写为占位符，此适配是规范要求的构造步骤，不是放宽。
3. **绑定判定**：17 条 outcome 只在冻结 fixture 上判定；每条写一行 `outcomes/OUT-*.tsv`（expected / observed / verdict / detail / evidence）。
4. **派生探针**：为定位失败机理，在“冻结 fixture 减去唯一阻塞变量”的副本上运行派生探针（`probes/*-derived.tsv`）。派生结果**不计入绑定 PASS**，只用于归因。
5. **负向控制**：NC1–NC5 验证判定器对篡改与敏感性输入的响应。
6. **执行输入**：EXE-005/006/007 以 v1→v2→v3 三次构建的路由清单与 feed 身份连续性记录。
7. **日志净化**：`run.sh aggregate` 将绝对路径替换为 `<WORK>`/`<REPO>`/`<Q-FIXTURE>`/`<Q-PKG>`，并生成 `SHA256SUMS`。

## 5. 绑定结果（17 条）

| Outcome | Fixture | Surface | Expected | Observed | Verdict |
| --- | --- | --- | --- | --- | --- |
| OUT-0330 | FX-LANG-DEFAULT-JA | html;sitemap | PRESENT | ERROR（构建失败） | FAIL |
| OUT-0334 | FX-LANG-CROSS-SLUG | build | PRESENT | PRESENT | PASS |
| OUT-0335 | FX-LANG-BASE | sitemap | PRESENT | ERROR（构建失败） | FAIL |
| OUT-0339 | FX-ID-DECLARED-STABLE | build | PRESENT | PRESENT | PASS |
| OUT-0340 | FX-ID-SLUG-EDIT | build | STABLE | STABLE | PASS |
| OUT-0341 | FX-ID-FILE-MOVE | build | CHANGED | CHANGED | PASS |
| OUT-0342 | FX-ID-DUP-DECLARED | build | ERROR | PRESENT（静默通过） | FAIL |
| OUT-0343 | FX-ID-DUP-SLUG | build | ERROR | ERROR | PASS |
| OUT-0344 | FX-ID-RESERVED-SLUG | build | ERROR | ERROR（诊断缺保留列表） | PARTIAL |
| OUT-0345 | FX-TAX-SHARED | taxonomy | PRESENT | ERROR（构建失败） | FAIL |
| OUT-0346 | FX-TAX-JA-ONLY | taxonomy | PRESENT | PRESENT | PASS |
| OUT-0347 | FX-TAX-FREE | taxonomy | PRESENT | ERROR（`TAXONOMY_UNKNOWN_TERM`） | FAIL |
| OUT-0348 | FX-TAX-COLLISION | build | ERROR | PRESENT（静默通过） | FAIL |
| OUT-0349 | FX-TAX-RESERVED | build | ERROR | PRESENT（静默通过） | FAIL |
| OUT-0350 | FX-TAX-EMPTY | taxonomy | ABSENT | PRESENT（渲染空 term 页） | FAIL |
| OUT-0355 | FX-CJK | sitemap | PRESENT | ERROR（构建失败） | FAIL |
| OUT-0405 | FX-BASE-URLS | html | PRESENT | ERROR（构建失败） | FAIL |

分组判定（`gate-verdicts.tsv`）：

| Gate | Verdict |
| --- | --- |
| SP-04-frozen-integrity | PASS |
| SP-04-execution-inputs | PASS |
| SP-04-negative-controls | PASS |
| SP-04-binding-outcomes | FAIL |
| **SP-04-GATE** | **FAIL** |

## 6. 执行输入 EXE-005 / EXE-006 / EXE-007

v1→v2→v3 三次构建，路由清单与 feed 身份连续性见 `transitions/`。

- **v1 → v2**：`/posts/alpha/` 改名为 `/posts/alpha-renamed/`，旧路由在 v2 中不存在（无 alias stub，符合 AUTH-ICR-IDENTITY-rename_slug 的可选性）；`beta` 转为 unlisted（HTML 保留，退出 sitemap 与 rss）；`gamma` 删除（路由、sitemap、rss 全部消失）；`delta` 新增。alpha 的 feed GUID `urn:suntory:post:post-alpha:en` 在 v1→v2 保持稳定。
- **v2 → v3**：`beta` 变为 `noindex`（HTML 存在，退出 sitemap）；`delta` 转为 private（无 HTML 输出）；`epsilon` 新增。GUID 仅随内容集合变化，无身份漂移。
- 结论：**EXE-005/006/007 = PASS**。

## 7. 负向控制

| 控制 | 结果 | 说明 |
| --- | --- | --- |
| NC1-tampered-c1 | DETECTED | 篡改副本摘要不同 |
| NC2-tampered-fixture | DETECTED | SHA256SUMS 报告 FAILED |
| NC3-empty-term-sensitivity | DETECTED | 注入空 term 页使 OUT-0350 翻为 FAIL |
| NC4-base-prefix-sensitivity | DETECTED | 未加 base 前缀的 canonical 使 OUT-0405 翻为 FAIL |
| NC5-free-tag-sensitivity | DETECTED | free tag 被拒使 OUT-0347 翻为 FAIL |

## 8. 失败机理（绑定判定 + 派生探针归因）

1. **无隐式 taxonomy 回退（根因，OUT-0347）**：C1 对未注册 tag 直接报 `[TAXONOMY_UNKNOWN_TERM]` 并使构建失败。ICR-OD-06 选项 (a) 要求“可选注册表 + 隐式回退”，因此 OUT-0347 为硬失败。该失败同时阻断 4 个正向 fixture 的构建（multi-en-ja、multi-default-ja、base-blog、cjk-zh-ja），连带 OUT-0330/0335/0345/0355/0405 为 FAIL。派生探针（仅移除该单一变量）显示 base、default-ja、lang-base、tax-shared 机制本身均可 PASS —— 说明失败集中在回退缺失这一点。
2. **declaredId 无唯一性校验（OUT-0342）**：重复 declaredId 构建 exit=0，无任何诊断。
3. **term slug 无冲突/保留段校验（OUT-0348/0349）**：两个 term 共用 slug `ai` 时构建 exit=0 且只产出一个 `/tags/ai/` 页（静默合并）；term slug 命中保留段亦无诊断。C1 的保留段检查只作用于 post urlSlug 首段。
4. **空 term 仍渲染页面（OUT-0350）**：无 label 的 term 仍生成 `tags/empty-term/index.html`。
5. **保留段诊断信息不全（OUT-0344，PARTIAL）**：`[CONTENT_RESERVED_SLUG]` 正确拒绝，但诊断未携带 D-09 要求的保留列表。

## 9. 未验证 / 未声称

- 6 条构建断言标为 **NOT_VERIFIED**：因构建在 taxonomy 阶段失败，未产出 dist，相应“产物存在性”断言无法验证——按规则记录为 NOT_VERIFIED，未降级为 PASS。
- 派生探针结果**不**作为绑定 PASS，也未替换任何冻结 fixture。
- 未执行 Q-SP 扫描器（本任务不消费），仅记录其 SHA。
- 未对 C1 做修复、未提出或重开 Owner Decisions。
- 本证据不构成验收通过；GATE 结论为 FAIL，等待 Reviewer 复核。

## 10. 复现

```sh
# 依赖：冻结树已解包、C1 已校验并安装到各消费站点
bash evidence/sp-04/harness/run.sh all
# 或分阶段
bash evidence/sp-04/harness/run.sh frozen|rows|sites|outcomes|probes|transitions|controls|meta|aggregate
```

环境变量：`FIXTURE_DIR`（Q-FIXTURE 根）、`QPKG_DIR`（Q-PKG 根）、`WORK`、`OUT`（默认本目录）。站点矩阵 14 个 npm 站点 + 2 个 pnpm parity 站点；`SP04_SITES` / `SP04_PNPM_SITES` 可覆盖。

## 11. 文件索引

| 路径 | 内容 |
| --- | --- |
| `task-contract.tsv` | 任务/图节点/授权/冻结输入绑定 |
| `frozen-rows/` | 冻结行逐字副本 |
| `environment.json` | 运行时与基线 |
| `assertions.tsv` | 113 条断言（PASS/FAIL/PARTIAL/NOT_VERIFIED） |
| `commands.tsv` | 87 条实际命令、退出码、日志指针 |
| `logs/` | 87 份原始日志（已净化） |
| `mapping/` | fixture→SPEC 映射决策与产物摘要 |
| `inventories/` | 各站点 dist 路由清单与 pnpm parity 摘要 |
| `outcomes/` | 17 条绑定 outcome 的机器可读行 |
| `probes/` | 身份/分类探针 JSON 与派生探针 TSV |
| `transitions/` | v1/v2/v3 路由清单、连续性、feed 身份 |
| `controls.tsv` | 5 条负向控制结果 |
| `fixture-consumption.tsv` | 每个 fixture 的必需 surface、构建退出码、观测 |
| `gate-verdicts.tsv` / `summary.json` | 分组与总判定 |
| `SHA256SUMS` | 本目录全部证据文件摘要 |
