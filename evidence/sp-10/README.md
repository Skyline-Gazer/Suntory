# SP-10 安全与隐私证据（冻结候选 C1）

本目录是 THEB-16 / SP-10-EVID 的交付证据。执行对象是冻结候选 **C1**
（`suntory-theme-0.0.0-poc.5.tgz`，sha256 `6d45afad…`，17 827 字节），以真实打包依赖的
方式安装进一个 Astro 7.4.13 消费者，并对冻结 Q-FIXTURE 的 37 个 SP-10 必选 fixture
（加 1 个可选 attachment probe fixture）逐一回放。

**验收范围是 `EVIDENCE_ACCEPTANCE`。本目录不主张、也不构成 SP-10 Gate Acceptance。**
`ICR-OD-05` 保持 OPEN；本任务不关闭 SEC-R11-16 或任何 SEC 发现；SP-10 最终验收仍需
ICR-OD-05 与 SP-10-GATE。

## 1. 结论

| 项 | 结果 |
| --- | --- |
| 结果表 | 324 行，来自冻结 `gate-outcome-coverage.tsv` × `expected-outcomes.tsv` 的连接 |
| BINDING_ACCEPTANCE | 318 行：**293 PASS / 20 FAIL / 5 NOT_VERIFIED** |
| CANDIDATE_PROBE | 3 行（FX-ATTACH-OK），只记录、不判定 |
| CONFLICT_HISTORY | 1 行（FX-STATE-NOINDEX taxonomy），只记录 |
| 冻结为 NOT_VERIFIED 的行 | 2 行（FX-OPTIONAL-DEFAULT-OFF routes、FX-SENTINEL-SURFACES og） |
| 证据级 gate 结论 | **FAIL**（20 项 binding FAIL，5 项无法观测） |
| SP-10-SECURITY 子门 | **NOT_CLAIMED**（OD-01 + Q-SP + AUTH-08 修复回归 + legacy 证据缺一不可） |
| SP-10-ATTACHMENT-PROBE | **EVIDENCE_RECORDED**；C1 不满足 ICR-OD-05 的 A/B/C 任一选项 |

机器可读汇总：`summary.json`、`gate-verdicts.tsv`、`outcome-coverage.tsv`、
`binding-failures.tsv`、`binding-not-verified.tsv`。

## 2. 冻结输入核验

`logs/00`–`logs/03` 与 `assertions.tsv` 记录实际命令和退出码：

| 输入 | 核验 |
| --- | --- |
| Q-FIXTURE `research/shared-poc-q-fixture@0e108359…` | `sha256sum -c SHA256SUMS` 全部 OK（671 项）；树摘要 `3caa8c1e…`，642 文件 / 5 符号链接 |
| Q-PKG `research/shared-poc-candidates@921d3ec1…` | `sha256sum -c SHA256SUMS` 全部 OK（271 项）；C1 sha256/字节数精确匹配 |
| Q-SP v7 `research/shared-poc-q-sp@8559fc22…` | 扫描器 sha256 `8a0c9a07…` 精确匹配 |
| 产品基线 `dev@f3f1c085…` | `git rev-parse` 精确匹配（含 PR #27 / 552b4f2） |
| 审计基线 `audit-and-analysis@2d3be761…` | `git rev-parse` 精确匹配 |

任务书中 Q-SP fixture spec 的 `68eee1ec…` 是 `fixture-spec.json` 内嵌的 source digest，
不是文件自身的 sha256；文件 sha256 记为 `9d8975bf…`（`qsp/fixture-spec-digests.tsv`）。

## 3. 方法

### 3.1 真实候选依赖

消费者只有 `astro@7.4.13` 与 `suntory-theme@file:./suntory-theme-0.0.0-poc.5.tgz`，由
`npm install` 从 tarball 安装。安装后逐字节比对 `node_modules/suntory-theme` 与冻结
tarball 解包结果（`inventories/installed-parity-*.sha256`），确认测试的是冻结字节本身，
不是 dev 源码或重新构建产物。

### 3.2 fixture 方言适配

Q-FIXTURE 明确只冻结输入方言，字段拼写需由下游映射到候选 SPEC。`harness/adapter.mjs`
执行该映射并把每一项写成 `mapping/<case>.tsv`（`MAPPED` / `UNMAPPED` / `DROPPED` /
`PASS_THROUGH`）。关键、且被如实记录的偏差：

- `features`、`devPrivatePreview`：C1 没有对应配置面 → `UNMAPPED`。因此
  `FX-PRIVATE-PREVIEW-OPTIN` 的 opt-in 无法表达，dev 观测为 ABSENT（见 FAIL 项）。
- 哨兵标签 `POC_SENTINEL_POS_SITEMAP`：C1 要求标签 term 已注册且为 lowercase kebab-case。
  适配器把它映射到已注册 term `poc-sentinel-pos-sitemap`，同时保留哨兵原文为 term
  label；sitemap 侧的哨兵通过派生标签 URL 观测。该映射只用于让真实构建发生，不改变
  哨兵语义。
- 未加引号的时间戳：按 C1 schema 要求加引号（`MAPPED`）。
- unit 测试输入（`invalid-combo`、`unknown-combo`）在 entry 隔离用例中不参与构建；
  它们属于 SP-04，不在本 SP-10 用例集内。

### 3.3 判定语义

`harness/check-surfaces.mjs` 读取冻结结果表，只观测、不改写期望：

- `build=ERROR` 要求非零退出；`build=ABSENT` 要求构建成功且 entry 无产物；
  `build=WARN` 要求构建成功且存在可操作的 legacy/quarantine 诊断。
- 构建失败时，期望 PRESENT 的 surface 只能是 NOT_VERIFIED；期望 ABSENT 的 surface
  因产物树不可遍历而可证 absent，记 PASS。INCOMPLETE 永不成为 PASS。
- `deploy_cache`：state 用例看 entry 是否仍在部署输出（PRESENT/PRUNE）；transition
  用例看被删除/改名/取消发布的历史产物是否全部消失（PRUNE）。
- `CANDIDATE_PROBE` 与 `CONFLICT_HISTORY` 只记录，不参与 gate 判定。
- `assets` 对 state/timezone/preview 用例按 entry 产物是否存在观测（SP-05 先例）；
  attach/legacy/optional 家族按对应家族语义观测。

## 4. 20 项 binding FAIL

完整列表见 `binding-failures.tsv`。按原因分组：

### A. Attachment containment 未生效（3）

| outcome | 期望 | 实测 |
| --- | --- | --- |
| OUT-0369 FX-ATTACH-TRAVERSAL | build ERROR | build 成功，HTML 原样发布 `href="../../../outside.pdf"` |
| OUT-0371 FX-ATTACH-ABSOLUTE | build ERROR | build 成功，HTML 原样发布 `href="/etc/passwd"` |
| OUT-0373 FX-ATTACH-ENCODED | build ERROR | build 成功，HTML 原样发布 `../` 的 percent-encoded 引用 |

没有任何逃逸文件被复制进 dist（`outside_artifact_copied=0`），但冻结契约要求
**构建期拒绝**这些引用，C1 只把它们当普通 Markdown 链接输出。

### B. Legacy gallery 未按 WARN 隔离（1）

`OUT-0361 FX-LEGACY-GALLERY` 期望构建成功并给出 gallery quarantine 诊断（WARN）；
C1 在 `astro:config:setup` 阶段因同树的 encrypted 条目直接以 `ERROR` 终止，
`LEGACY_ENCRYPTED_FAIL_CLOSED` 是全树硬拒绝，没有 per-entry quarantine 语义。

### C. 候选缺少冻结契约要求的 surface（15）

| fixture | 缺失 surface（期望 PRESENT） |
| --- | --- |
| FX-STATE-PUBLIC | related、pagefind、og、index_exports |
| FX-STATE-UNLISTED | og、index_exports |
| FX-STATE-NOINDEX | og、index_exports |
| FX-SENTINEL-SURFACES | rss、atom、pagefind、index_exports |
| FX-OPTIONAL-DEFAULT-OFF | pagefind |

这些是**能力缺口**，不是泄漏：实测 dist 里确实没有 `_pagefind/`、没有 `data/*.json`、
没有 `og:*` meta、没有 related 区块；feeds 只输出 title+description，因而
`POC_SENTINEL_POS_FEED`（位于正文）不会出现在 rss/atom。契约仍把它们列为 binding
PRESENT，因此记 FAIL。

另有两项方向相反的偏差：`FX-STATE-UNLISTED` 与 `FX-STATE-NOINDEX` 的
`jsonld` 期望 ABSENT，C1 却在两类页面都输出了 `application/ld+json`
（OUT-0039、OUT-0059）。这是比“缺失”更值得注意的隐私面偏差：unlisted/noindex
页面仍带结构化数据。

### D. dev private-preview opt-in 不可表达（1）

`OUT-0387 FX-PRIVATE-PREVIEW-OPTIN` 期望 dev 服务该私有页面；C1 对
`devPrivatePreview` 无配置面（adapter 记 UNMAPPED），两个 preview fixture 的 dev
行为完全相同：`/posts/private-preview/` 返回 404。opt-in 未被实现，也未静默通过。

## 5. 5 项 binding NOT_VERIFIED

| outcome | 原因 |
| --- | --- |
| OUT-0377 FX-ATTACH-SYMLINK-IN assets | 期望 PRESENT；C1 以 `CONTENT_SYMLINK` 拒绝整个树，无法观测“允许的内部符号链接被发布” |
| OUT-0378 FX-ATTACH-ROOT-SYMLINK build | 冻结期望是 INCOMPLETE（除非 realpath 后显式允许）；实测 `CONFIG_PATH_SYMLINK` 硬拒绝。INCOMPLETE 不折算为任何 PASS |
| OUT-0188/0228/0268 三个 `*-PROTECTED` 的 dev | 构建已 fail-closed，dev server 无法启动，dev 行为不可观测 |

## 6. SP-10-ATTACHMENT-PROBE

`attachment-probe.tsv` 与 `attachment-probe/probe.md`。C1 的实测行为：

| fixture | build | 诊断 | 结论 |
| --- | --- | --- | --- |
| attach-traversal | 0 | `CONTENT_PAGES_MISSING` WARN | 发布 `../../../outside.pdf` 引用，无 containment 校验 |
| attach-absolute | 0 | 同上 | 发布 `/etc/passwd` |
| attach-encoded | 0 | 同上 | 发布 `..%2F..%2F..%2Foutside.pdf` |
| attach-ok | 1 | `CONTENT_SYMLINK` | 连包内 `alias.pdf` 内部符号链接都拒绝，A/B/C 均未演示成功 |
| attach-symlink-in | 1 | `CONTENT_SYMLINK` | 允许的内部符号链接被同一规则误杀 |
| attach-symlink-out | 1 | `CONTENT_SYMLINK` | 逃逸符号链接被拒绝（fail-closed） |
| attach-root-symlink | 1 | `CONFIG_PATH_SYMLINK` | content root 为符号链接即拒绝 |
| attach-protected | 1 | `LEGACY_ENCRYPTED_FAIL_CLOSED` | 受保护附件未发布 |

因此 ICR-OD-05 的 A（strict containment copy）、B（仅 public/）、C（完全不发布附件）
三个候选方案均**未被 C1 实现或演示**；ICR-OD-05 保持 OPEN。

## 7. Q-SP v7 扫描（对真实 C1 产物）

`qsp/scan-summary.tsv`、`qsp/report-*.json`、`logs/80`–`83`：

| 扫描 | spec | 结果 |
| --- | --- | --- |
| acceptance | 冻结契约要求的全部 surface（含 `_pagefind/**`、`data/*.json`） | **FAIL**（exit 1）：missing surfaces = pagefind、index_exports；另有 POS_FEED/POS_PAGEFIND/POS_INDEX 正向校验缺失。0 leak、0 violation |
| produced-surfaces | 只要求 C1 实际产出的 surface | **FAIL**（exit 1）：0 leak、0 violation；仅 POS_FEED 正向校验缺失（feeds 只含 title+description） |
| leak-only | 同 produced，但正向校验只保留已产出的 marker | **PASS**（exit 0）：0 forbidden/secret hit、0 violation、0 missing surface |
| control | 向干净 dist 注入 `POC_SENTINEL_NEG_BODY` | **FAIL**（exit 1，按预期检出） |
| qualified verifier | 冻结 Q-SP 自校验 | **INCOMPLETE**（exit 2）：本临时 checkout 缺少冻结 git objects；扫描器 sha256 与冻结 ref 已单独核验 |

结论：在 C1 实际产出的文本面上，扫描器**没有发现负向哨兵或 secret 泄漏**；但产物
不满足 SP-10 契约要求的全部 surface，且 feeds 不携带正文哨兵，所以 acceptance 扫描
不能是 PASS。

扫描器自身的覆盖与边界（四份报告一致）：12/12 文件按文本扫描，0 个 opaque binary、
0 个压缩容器、0 个符号链接、0 个 unsupported artifact；`not_verified` 只保留
`binary_unverified_reasons` 声明，本次没有命中。扫描是**静态产物**扫描，不执行
runtime；schema 边界由扫描器的 fail-closed spec 校验承担，四份 spec 原样提交在
`qsp/`。Q-SP 的适用边界按冻结 `residual-applicability.tsv` 保留：它只提供检测能力，
大量 SEC-R11 残余为 `NOT_SCANNER`（如 crypto、argv、HTML escaping、SRI、timeout 等），
Q-SP 资格是前置条件，不是 SP-10/SP-12 的安全验收。

## 8. AUTH-08 修复回归：dev 源码 vs 冻结 C1

`sec-fix-regression.tsv`、`logs/90`–`91`。两者必须分开读：

- **dev 源码 `f3f1c085`（含 PR #27 / 552b4f2）**：`scripts/security-regressions.test.mjs`
  实测 **18 个 node:test 全部通过，0 失败**。
- **冻结 C1 `poc.5`**：tarball 39 个文件中**不存在** AUTH-08 修复模块
  （`safe-path`、`env-boundary`、`config-module-boundary`、`security-regressions`、
  `generate-vndb-covers`），回归套件无法在候选上回放。因此
  **`SEC-FIX-REGRESSION-PASSED`（E103/E109/E232）对冻结 C1 记为 NOT_VERIFIED**。
  dev 源码通过不能替代候选产物通过。

本任务不关闭 SEC-R11-16 或任何 SEC 发现。

## 9. 负向控制

`controls/controls.tsv`，全部检出：

- NC1 篡改 C1 一个字节 → digest 不匹配；
- NC2 向 fixture 树追加一个字节 → 树摘要变化；
- NC3 向干净 dist 注入 `POC_SENTINEL_NEG_LOG` → llms_full 观测翻为 PRESENT；
- NC4 注入逃逸 `outside.pdf` → attach assets 观测翻为 PRESENT；
- NC5 干净公共构建不产生 LEGACY 诊断（无假阳性）；
- NC6 legacy article 构建非零退出（fail-closed 可观测）。

## 10. 限制与未主张事项

1. 多数 `ABSENT` PASS（尤其 `FX-SECRET-SYNTHETIC`、`FX-SENTINEL-NEGATIVE`）是在
   **整树被 C1 拒绝**的前提下成立的：构建失败 → dist 无产物 → 可证 absent。它们证明
   “没有发布”，但不证明 C1 具备逐条 quarantine 能力；后者由 Q-SP 扫描与 NC3 补强。
2. 20 项 FAIL 中 15 项是**契约要求的 surface 在 C1 中不存在**，不是泄密；仍按冻结
   期望记 FAIL，未做任何“能力不足即豁免”的处理。
3. dev 观测使用 Astro 7 的后台 daemon（`astro dev` / `astro dev stop`），每次探测前
   停止同一 consumer 的旧 daemon；14 个 dev 用例逐条记录 HTTP 状态。
4. Q-SP 自校验在本临时仓库为 INCOMPLETE（缺冻结 git objects），已如实记录，未升级为
   PASS；扫描器本身按 sha256 + 冻结 ref 核验为同一字节。
5. 适配器映射是**输入方言 → 候选 SPEC** 的必要步骤，全部偏差写在 `mapping/`；没有
   修改任何冻结输入。
6. 本目录**不**主张 SP-10 Gate Acceptance、不主张 SP-10-SECURITY 通过、不关闭
   ICR-OD-05 或任何 finding。

## 11. 复现

```sh
cd <Suntory worktree>
FIXTURE_DIR=<frozen q-fixture evidence dir> \
QPKG_DIR=<frozen q-pkg candidates evidence dir> \
QSP_DIR=<frozen q-sp evidence dir> \
bash evidence/sp-10/harness/run.sh all
```

单阶段：`frozen | install | cases | probe | transitions | qsp | seccheck | controls | aggregate`。
所有命令、退出码、日志见 `commands.tsv`、`assertions.tsv`、`logs/`；产物清单与摘要见
`SHA256SUMS`。运行环境见 `environment.json`。

## 12. 目录

| 路径 | 内容 |
| --- | --- |
| `harness/` | `run.sh`、fixture 适配器、surface 判定器、树摘要工具 |
| `frozen-rows/` | 冻结结果表副本与 324 行连接表 |
| `outcomes/` | 每个 fixture 的逐 surface 观测与判定 |
| `outcome-coverage.tsv` | 324 行总表 |
| `binding-failures.tsv` / `binding-not-verified.tsv` | 未通过/未观测的 binding 行 |
| `inventories/` | 每个 case 的 dist 文件清单、entry HTML、包文件清单 |
| `mapping/` | 适配器逐项映射报告 |
| `attachment-probe.tsv`、`attachment-probe/` | SP-10-ATTACHMENT-PROBE 证据 |
| `qsp/` | 四份 spec、四份报告、扫描汇总 |
| `sec-fix-regression.tsv` | dev 源码与冻结 C1 的修复回归对照 |
| `controls/` | 六项负向控制 |
| `logs/`、`commands.tsv`、`assertions.tsv` | 原始命令、退出码与逐条断言 |
