# 2026-11-29 统一规划最终报告（Gate 3 提交）

- **Status**: `REVIEW`（提交 Owner 批准）
- **Created / Updated**: 2026-11-29
- **Baseline**: Suntory `759853f8`（= `origin/main`）／Firefly 游标 `5de25c40cf3778451107dd2508e869536dac27ad`（ref `master`，零漂移）
- **Related**: `docs/analysis/2026-11-29-unified-defect-classification-analysis.md`（分类与前向移植映射）、`docs/specs/2026-11-27-unified-content-architecture-spec.md`（canonical SPEC）、`docs/analysis/2026-11-29-firefly-theme-architecture-decision.md`（ADR）、`docs/analysis/2026-11-28-baseline-remediation-report.md` §B/§E、`docs/analysis/2026-11-29-round2-final-report.md`、`docs/analysis/firefly-2026-11-28-findings-register.md`、`docs/analysis/firefly-2026-11-29-remediation-recheck.md`
- **Evidence**: `$EVIDENCE/`（`firefly-theme-track-b.patch`、`run.sh`、`browser.mjs`、`inventory.mjs`、`poc-artifacts.tsv`、`github-project-3-items.json`、`README.md`）

## 1. 结论

1. 本轮只交付**三件**产物：一份统一缺陷分类与前向移植映射、一份就地定稿的 canonical SPEC、一次独立规划评审；**零产品代码改动、零构建/安装/pack/publish、零部署、零 PLAN 写操作**。
2. 覆盖 **192 行**（F 126 / FF 46 / TB 20），迁移判定只用 6 值枚举且无空值；`Forward-port` **57** 行（FF 41 + TB 16，F 行 0），`Deferred` **17** 行且每行「承接任务」非空（分类文档 §4.2）。
3. 七类分布的权威表是分类文档 §4.3；`Confirmed Upstream Bug` 41 行**全部**落在 FF 行，Track B **0 个已确认的 Firefly 原生产品缺陷**（硬指标，详见 §4 与分类文档 §五）。
4. 披露按既有成文策略执行：真实漏洞条目**不进公开 PR 批次**，普通 bugfix 不被 Base Migration 阻塞；embargo 已不可达这一事实以 (A)/(B) 选项交 Owner 裁定（§11.3 项 5）。
5. 当前状态 = **Gate 3 待 Owner 批准**；Gate 4（实施）与 Gate 5（发布/部署）**未申请**（§10）。

## 2. canonical SPEC 路径与提交 SHA

- **路径**：`docs/specs/2026-11-27-unified-content-architecture-spec.md`（唯一 SPEC，就地定稿，不新建第二份）。
- **提交**：本次 `docs(planning): converge defect classification and finalize canonical SPEC` commit；字面 SHA 以 `git show --stat HEAD` 回读为准，并在 Gate 3 请求与 issue #15 评论中给出同一字面值。
- **Supersedes**：v1 SPEC `a249eec1d69559051e88ea5fe649161795b7c668`、Track-B 提案版 `621f5482e05bc28e3522ff18bc3f5ae724a63840`（旧正文不复制，依赖 Git 历史；SPEC 附录 A 记沿革）。
- **结构**：§0–§14 + 附录 A；§9 为判定分布与 TB 条款映射，§11.3 为 Gate 3 需 Owner 裁定事项，§13.2 为完整未验证清单。

## 3. 缺陷分类与前向移植映射汇总

来源文档：分类文档 §一（192 行逐行）、§4.2（判定直方图）、§4.3（七类）、§4.4（交叉关系）。

### 3.1 七类分布（192 行）

| 七类 | 行数 |
| --- | ---: |
| `Confirmed Upstream Bug` | 41 |
| `Suntory Integration Bug` | 74 |
| `Compatibility Issue` | 3 |
| `Architecture Limitation` | 12 |
| `Engineering Optimization` | 49 |
| `Product Decision` | 6 |
| `Verification Gap` | 7 |

### 3.2 迁移判定直方图

| 来源 | 行数 | Already Fixed | Forward-port | Duplicate | Deferred | Not Applicable | Regression Test Only |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| F（Suntory 基线） | 126 | 98 | 0 | 11 | 11 | 4 | 2 |
| FF（上游 Firefly） | 46 | 0 | 41 | 0 | 4 | 1 | 0 |
| TB（Track B PoC） | 20 | 0 | 16 | 0 | 2 | 1 | 1 |
| **合计** | **192** | **98** | **57** | **11** | **17** | **6** | **3** |

`Forward-port` 全部来自上游与 PoC 侧；F 行 0 行，因为 Suntory 侧发现已在 `origin/main` 处置完毕，本轮的映射对象是**行为规则**而非补丁（`0/102` 条 verdict 路径在 `5de25c40` 逐字存在，见分类文档 §三 R4）。

### 3.3 `Deferred` 承接表（17 行，逐行有承接）

| ID | SPEC 条款 | 承接任务 |
| --- | --- | --- |
| F-7 | §9 | §5.5（R2 URL 契约待定项） |
| F-14 | §9 | §6.2 `files`（M2） |
| F-15 | §9 | §13 + §5.6（M4） |
| F-20 | §5.5（N-4） | TD-2 → §6.5 文档收敛（M3） |
| F-53 | §9 | §5.2 词汇统一（M4） |
| F-64 | §6.4 | §6.4 懒加载默认值（M3） |
| F-67 | §5.5（N-4） | §10 a11y（Owner 取向） |
| F-88 | §5.2/§5.3 | TD-3 → §6.5 死样式清理（M3） |
| F-90 | §5.4/§5.6 | TD-4 → §6.5 favicon 资产（M3） |
| F-91 | §6.5/§6.4 | §13 资产策略（Owner） |
| F-104 | §5.4/§5.6 | §12 CI 依赖策略（M2） |
| FF-19 | §6.5/§13 | issue #50（Owner 决策） |
| FF-23 | §13 | issue #48（Owner 决策） |
| FF-24 | §13 | issue #48（Owner 决策） |
| FF-31 | §6.5/§13 | issue #50（Owner 决策） |
| TB-15 | §11/§13 | Gate 3 Owner 决策（含资产许可复核） |
| TB-19 | §13/§12 | M2 matrix-9（安装矩阵） |

### 3.4 交叉关系与例外口径

- FF ↔ F：`register:105` 交叉表 23 个 F 行 ↔ 13 个 FF 行（FF-1、4、5、6、7、12、13、15、18、20、25、30、34）。
- §E 特例统一口径：`DUPLICATE` → `Duplicate`；`INVALIDATED`（F-1、F-42、F-69）→ `Not Applicable` + Verification Gap；`EXTERNAL`（F-96）→ `Not Applicable`；`VERIFIED_NO_DEFECT`（F-43、F-75）→ `Regression Test Only`。
- **R2b 更正**：计划文本记「35 个修复类」，实测 **34**，差值 = F-44（§E 判 `DUPLICATE`，折入 F-27 的修复，round2 批次 #34@`0ac3487d`）；SPEC §9.2 与分类文档 §3.1 均已按 34 陈述。

## 4. 关键技术决策（N-1…N-10）

状态标签逐条取自 SPEC §12.2 状态总表；「候选」= 机制面已验证而条款未实施，实施前必须 spike。

| 决策 | 状态 | 要点（细节见 SPEC 条款，不在此复述） |
| --- | --- | --- |
| N-1 封面与正文媒体解析 | **候选** | 正文相对媒体两模式已验证（回归锚点）；主方案 = 函数式 schema + 原生 `image()`，`image` 字段名与语义不变；原生在 `glob()` 集合对缺失值静默（源码已验证），故诊断自研；`cover` 仅为记录在案的备选 |
| N-2 重复 ID fail-fast | **候选** | 主方案 = 原生 `prerenderConflictBehavior: "error"`（`glob.js:104-131`，位于 `store.set` 之前）＋ `generateId` 包装补漏；`getContentEntryIdAndSlug` 的 slugify 规则未验证，镜像规则须 spike 校准 |
| N-3 缺失资产构建期诊断 | **候选** | loader 无「写库前」钩子、存储层 last-writer-wins 已验证；自研存在性校验未验证 |
| N-4 URL 稳定性与重定向 | **候选** | 写入顺序与冲突面已验证；重定向实际产物未验证 |
| N-5 升级不覆盖用户内容 | **候选** | PoC 集成只 `cpSync(public)` + `injectRoute`、不写站点内容根（已验证）；跨版本升级/回滚未验证 |
| N-6 依赖分层 | **候选** | 解析机制（Vite 根解析、astro-icon 站点 `package.json` 发现、`spawnSync("pagefind")`）已验证；干净安装结果未验证 |
| N-7 扩展点最小集 | **已验证** | 仅保留有 PoC 实证需求的槽；泛型 `overrides` 注册表因无需求证据而删除 |
| N-8 `_` 前缀路由规则 | **未验证** | 仅 PoC 观察，须官方文档确认 |
| N-9 配置深合并 | **候选** | 语义作为作者契约成立；实现与消费面未验证（TB-13） |
| N-10 站点根／内容根／`publicDir`／配置路径 | **候选** | 14 处命中清单（7 原生 + 7 PoC）已验证；改造后解析结果未验证 |

## 5. 未验证项清单（SPEC §13.2 十七项）

1. peer 解析语义：matrix-8 用 `--legacy-peer-deps` 安装、`npm pack --ignore-scripts` 打包，从未行使 `scripts` 生命周期或 peer 求解 → §6.3 分层机制正确、结果未验证。
2. pnpm / yarn 的 peer 语义：仅 npm（RFC 0025/0030）有依据。
3. 默认 `contentRoot` 分支：`defineFireflyCollections()` 无参路径从未执行（TB-19）。
4. `exports` 指向裸 TS：`./collections` 未编译产物的可解析性。
5. draft 在 dev 模式的行为：dev/build 差异未验证。
6. matrix-9 中的 dynamic 页面存在性：`/dynamic` 与 `/api/dynamic.json` 未覆盖。
7. Pagefind UI 子包：packed 树内无 `@pagefind/*/ui-index` → 站点侧搜索 UI 完整可用性。
8. `image()` 混合取值：同字段裸字符串与 `{src,width,height}` 未实测（TB-17）。
9. `getContentEntryIdAndSlug` 的 slugify 规则：`github-slugger@2.0.0` 已装但调用与否未验证 → N-2 的 `generateId` 镜像规则为候选。
10. 远程 URL 资产存在性：可达性与 OG 一致性。
11. README 资产计数矛盾：声称 15 个 AVIF，实测演示图片 16 个 / 1,259,558 B，差异原因未验证（§6.5 以实测为准）。
12. 跨版本升级与回滚：`suntory-theme` 版本升级、游标前进/回退的内容契约兼容性。
13. `site.json` 类型化契约：除 `FooterConfig.html` 外其余键的类型与消费面（TB-13）。
14. FF-6 / FF-16 / FF-13：证据不足，未进入分类结论，属 Gate 2 缺口。
15. 45 个未提及 id 中 34 个修复类行的 PR 证据：来源为 §E / round2 表，未逐条回 PR 页面复核（R2 口径）。
16. N-8：Astro 对 `_` 前缀路由文件的忽略规则需官方文档确认。
17. N-6 的 cloudflare/wrangler 可选化前置：动态 import 改造后的实际求解结果。

## 6. 披露与安全处置

- **策略出处（引用，不重写）**：`firefly-2026-11-29-remediation-recheck.md:122-128`（SEC 轨道细节不进公开 Issue/PR 正文）、`2026-11-28-baseline-findings-triage-analysis.md:30`（coordinated disclosure，公开证据不含敏感材料）、`2026-11-28-upstream-tracking-analysis.md:92`（不公开敏感复现数据）、closed issue #9 正文（先私下协同上游，不公开复现载荷）。
- **机制路由**（细节与 file:line 见 SPEC §7.4）：FF-1 = `memos-adapter.ts:59,65,206` 未净化 sink；FF-2 = `crypto-utils.ts:27-35` 确定性 salt/iv 导致 GCM nonce 复用；FF-4 = `EncryptedContent.astro:87,188,196` 明文密码驻留 `sessionStorage`；FF-10 = `toc-shared.ts:115-135` 属性注入。FF-1 × FF-4 构成凭据窃取链式，修复顺序与隔离要求写在 §7.4。
- **暴露事实**：`markd3ng/Suntory` 为 public，且 `audit-and-analysis` 已公开上述四行的 file:line 级细节 → 追溯性 embargo 不可达。SPEC §7.4 与 §11.3 项 5 以 **(A) 视为已披露、修复优先、不再扩散** / **(B) 改写或剥离相关历史** 两个选项呈现，本轮不做默选。
- **不阻塞**：真实漏洞条目与公开 PR 批次分离；其他独立 bugfix 走常规流程（含 CodeRabbit），**不被 Base Migration 阻塞**。
- **PoC 载体审计**：孤儿根提交仅 2 文件；四项内容审计（第三方美术二进制、可利用漏洞细节、凭据与私有 Project id、私有 issue 引用）全部 0 命中 → 既有载体保留即可，未新建永久 PoC 分支（指令 6）。

## 7. GitHub Project #3 状态

- 2026-11-29 实时读取：Project `Suntory Development`（`public:false`）共 **29 个 item**；Status 为单选字段，选项 `Todo` / `In Progress` / `Done`。
- **本轮零状态写入**：#15 对应 item **已经是 `In Progress`** 且 issue `OPEN` → 计划中的状态写操作为 no-op（指令 7 所指的「唯一不一致」在实时数据中不存在）。
- **勘误**：早期规划笔记的「17 个 item」「#15 issue open 而 item 标 Done」两项说法作废；错误来自过期本地快照，已在 SPEC §11.2 记为勘误。
- **#35 / #36**：均 `open` / `In Progress`；#35 关闭判据 = coverage 与 evidence review 完成；#36 交付物含「revised SPEC/ADR **and implementation PLAN proposal**」，而本轮无 PLAN 且 Gate 3 未批准 → **两项保持 open**，仅追加证据评论（分类文档 + SPEC 提交 SHA）。
- **隐私**：因仓库 public 而看板 private，任何 node id / item id / field id / option id 均不写入提交内容（指令 6）；落盘的读回文件已去 id，见 `$EVIDENCE/github-project-3-items.json`。
- 本轮不新建卡片、不新建 issue、不关闭 issue。

## 8. 独立评审记录

- **轮次**：1 轮。评审席位独立于撰写（全新上下文，未参与 SPEC/分类撰写）。总体判定：**需修订后批准**；修订后 3 个阻塞全部关闭，8 个必答项 7 PASS + 1 FAIL（已关闭）。
- **阻塞 1（§2.3 路径存在性论断）**：原句「verdict 缺陷路径 0 个在游标逐字存在」被实测反例推翻 → 重写为「去重路径实测 556（verdict 侧）/ 1029（游标侧）、同路径交集 103（`src/` 内 73）」，并逐条列出 29 个逐字存在文件（`schema-image.ts`、`rss.xml.ts`、`Layout.astro`、`src/config/*Config.ts`、`setting-utils.ts`、`src/styles/main|markdown|fancybox-custom.css` 等，均为 Fuwari 血统），结论改为「同路径 ≠ 同机制，映射必须行为锚定」；`schema-image.ts` 从「Firefly 无」清单移除。**关闭**。
- **阻塞 2（`firefly.config.mjs` 路径锚点）**：原引 `:52/:86/:124/:287/:341/:358/:363` 全部不符（`:52` 是 `import { rehypePlantuml }`、`:341` 是 `className: ["anchor"]`）。实测全文 `process.cwd` **0 命中**，真实包根锚点为 `:158`（`iconDir`）、`:243`（svelte `configFile`）、`:365`（`createRequire().resolve`）、`:367`（`import.meta.resolve`）；全补丁唯一 `process.cwd` 在 `theme.mjs:59` 的 dev 白名单 `fs.allow`。PoC 侧「新增站点路径缺陷」的论断因此撤销。**关闭**。
- **阻塞 3（13 行 `已经修好` 却写等价位置 `无`）**：判定本身正确（缺陷模式在游标侧不存在），问题在读数口径。新增 **R6 读数口径**：`Firefly 行为等价位置 = 无` 指**无异路径**等价；若 Suntory 缺陷文件在游标逐字存在，等价位置即该路径。逐行列出 F-13/49/64/65/66/68/70/86/88/90/110/116/118，并给出对位锚点（`Layout.astro:166-189`、`:283-305`、`rss.xml.ts:11-30`、`musicConfig.ts:45-62`、`setting-utils.ts:110-132`）。表格单元格不改。**关闭**。
- **必答项**：1（192 行与分布）、2（判定推导规则）、3（N-1/N-2 机制原文核对）、4（依赖分层与 8 个图标集）、5（41 个上游已确认缺陷全部来自 FF 轨）、6（披露链与 FF-1/2/4/10 锚点）、7（无 PLAN 写任务、无 12 Issue 清单、无 Gate 3 前 Project 写）= **PASS**；8（§5.7 的 14 行）原为 **FAIL**：PoC 侧 7 行引用了与唯一存在副本不符的 file:line，导致「14 处即完整清单」不成立 → 改为「7 处原生 + PoC 侧 1 处 dev 白名单」，追加**本表覆盖口径**（脚本级站点不计入、`og/[...slug].ts:179` 归 OG 链路、`theme.mjs:4` 的 `tsImport` 归 Suntory），§9.3 同步。**关闭**。
- **非阻塞项处置**：采纳并修正 —— 图标集口径（8 个 `@iconify-json/*`，7 个 collection）、`run.sh` 行号（`:19` pack / `:31` install / `:85`/`:108` build）、SakuraEffect 标 `未验证（候选）`、§12 N-7 改为「4 类扩展点 / 2 个覆写槽」、§13.1 TB-19 与分类 TB-19 的分工交叉引用（统一到 matrix-8）、FF-2 注释锚点 `:15-19`、FF-10 `data-heading-id` `:121`、附录 A 的 29 item 实测值。
- **非阻塞项未采纳（附理由）**：①77 个 `Already Fixed` 行改 `Not Applicable` —— 拒；`Already Fixed` 表达「上游该缺陷已正确、移植不得回退」，`Not Applicable` 表达「与本次迁移无关」，二者不等价，改动会弱化 D1/D3 的防回退语义（R6 已解决可核对性）。②F-67 引 `gallery-utils.ts`、F-64/F-66 引 `musicConfig.ts:52` 的质疑 —— 部分不成立：F-67 行实际锚点为 `IconButton.svelte:23`；`src/utils/gallery-utils.ts` 在 Suntory 树 `759853f8` 不存在（`git show` 报 path does not exist），它是游标侧文件，只在 TB-7/R5 作为**上游**锚点出现；`759853f8:src/config/musicConfig.ts:52` 实测为 `enable: true`（Suntory 侧缺陷位置），与游标的同名文件属不同树。③「185 个去重路径 / 29 个逐字存在」的总数 —— 提取式不同易再生歧义，改为逐条反例 + 无总数表述。

## 9. 需 Owner 批准的内容（Gate 3 批准文本）

**批准对象** = canonical SPEC `docs/specs/2026-11-27-unified-content-architecture-spec.md` 的本次提交 SHA（字面值见 §2）。

批准即表示确认以下四项：

1. **方向与边界**：D1–D4（vendored 单一主题包 `suntory-theme`、Option A 基线并入机制、`r3/firefly-theme-base` 切自实施当时 `origin/main`）与 C1–C7（含 C1 方向反转：把 Suntory 有效修复移植到 Firefly 基线）继续有效；本轮 10 条修订指令已逐条落实（SPEC §1.4）。
2. **条款状态**：N-1…N-10 按 §12.2 的状态标签执行——标 `候选`/`未验证` 者在实施前必须 spike，不得当作已定行为；§13.2 十七项同理。
3. **§11.3 五项裁定**（未裁定即保持现状、继承 Suntory 语义）：资产与页面所有权模型／`link:` 受限模式取舍／重复 slug 是否硬失败／封面是否只允许 `public/` 静态文件／上游采纳范围与 SEC 披露路线 (A)/(B)。
4. **资产许可知情**：随包分发的演示美术与音频合计 **8,075,519 B**（packed 安装副本口径），授权范围 `NOT_VERIFIED`；SPEC §6.5/§8.4 已把「授权核实或剔除」写为 Gate 5 发布门禁硬条件，不构成发布授权。

## 10. Gate 4 / Gate 5 未申请声明

- **Gate 4（实施授权，含 PLAN 派生）未申请**：本轮无 PLAN、无实施 Issue、无 Base Migration、无产品代码改动。
- **Gate 5（发布/部署）未申请**：本轮零构建、零 `pnpm install`、零 `npm pack`、零 publish、零部署；C7 全文适用——SPEC 内任何技术选型都不构成实施或发布授权。