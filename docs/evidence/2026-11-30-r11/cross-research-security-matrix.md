# Cross-Research Security Matrix（P11，R1–R10 逐项复审）

每个维度按冻结 SHA 的报告原文复审；Verdict 只表示「该维度的安全契约与 R11 威胁模型是否一致」，不改变其研究冻结状态。安全要求落点见 `security-surface-matrix.*` 与 `docs/specs/2026-11-30-r11-security-contract-spec-fragment.md`。

| 维度 | 冻结 SHA | 安全相关契约主张（原文要点） | Verdict | R11 要求 / 处置 | 承接 |
| --- | --- | --- | --- | --- | --- |
| **S1 / R1 Content** | `181722bb` | 状态语义：draft/scheduled/expired 仅 dev；unlisted 可达不发现；noindex 可达+meta；protected 掩码页+noindex；`noindex/unlisted/robots ≠ 保密`；派生面只出提示语或空摘要；重复 id 静默且胜者漂移；附件 copy 未实现 | **ALIGNED**（状态语义与「非保密」表述一致）；**GAP**（附件无产物、重复 id 非 fatal）；**DEFECT**：protected 卡片 excerpt 回退正文（SEC-R11-01）不在其矩阵内 | 受保护卡片必须走单一 protected renderer；附件 copy 必须跳过 protected；重复身份 fatal；六元组身份（id/slug/URL/translationKey/GUID/cacheKey）与加密身份解耦，cacheKey 不含口令 | #5/#7 |
| **S2 / R2 i18n** | `34b4670c` | 内容 fallback 默认禁止（`rewrite` 静默混合语言）；UI 字典 canonical 缺 key 静默回退 zh_CN（缺陷）；每 locale 严格过滤聚合/搜索/feed/sitemap/llms；翻译身份 `translationKey` / 中性 ID；不生成替身页 | **ALIGNED**（隔离契约）；**CONFLICT**：Astro 原生 `fallbackType:'rewrite'` 可在目标 locale URL 渲染另一语言全文 → 若受保护内容存在跨语言翻译，会绕过「按条目保护」 | 内容 fallback 默认关闭；保护与资格**逐条目**、不随翻译继承；语言切换为整页导航；hreflang 仅真实翻译对，protected/noindex 不入簇 | #5/#7 |
| **S3 / R3 Config** | `93b08710` | `CLIENT_WHITELIST` 是数据投影；server virtual module 无 importer 侧隔离；**PoC 实测**：故意 import server 模块的消费者页把合成凭据渲染进 HTML；YAML 需 parser 硬化；secrets 不得进提交的 YAML；env schema 属用户 astro.config | **CONFLICT（已确认限制）**：不得声称隔离已实现 | 见 `owner-decision-register.md` OD-01：**reject**「隔离」表述；**adopt** 取消不必要的 server virtual module（integration 在 Node 内直接读有效配置）；保留 client 投影 default-deny；负向守卫须给出具体拒绝原因 + 正向允许用例；`astro:env` 用于用户自有 secret | #5/#7/#22 |
| **S4 / R4 AI Authoring** | `3fe0da7a` | 校验器只读、隔离不删除、拒绝覆盖；password 哨兵三形态零回显（R4-D4）；「内容是数据非指令」；walk 需 fs 包含规则（symlink 逃逸）归 R11 | **ALIGNED**（脱敏/只读）；**GAP**：walk 的 containment 语义未定义 | 复用 §5.2 四步 containment（realpath 边界、拒绝而非改写）；诊断中不得回显 secret；agent 自动修改内容/配置必须有前置备份与显式确认边界 | #16/#5 |
| **S5 / R5 Taxonomy** | `0c4e09d7` | canonical 自引用、query 剥离；hreflang 仅真实等价；robots 是抓取指令；percent encoding；rename/alias 与历史 URL | **ALIGNED**；**GAP**：protected 条目在 taxonomy/archive/分页的呈现策略未定义（与 SEC-R11-01 同一渲染路径） | 受保护条目的 term/archive/分页仅允许标题，禁止正文/摘要；alias 存根不得携带原正文；URL 改名不改加密身份 | #7/#5 |
| **S6 / R6 Build** | `b5e4a658` | 全量构建**非字节确定性**（37 文件漂移）；cacheKey 需覆盖任何进入 HTML 的跨条目数据；删除/改名全量可清理；增量状态转换 NOT_VERIFIED；「密码学随机不得为增量/确定性削弱」移交 R11 | **CONFLICT（C-01）**：产品当前用确定性 (slug,password)→(salt,IV) 换 byte-identical，导致跨版本 keystream 复用（SEC-R11-03） | 密码学安全优先：标准 AEAD + 安全随机 salt/nonce + 审查过的 KDF；**加密产物明确豁免 byte-identical**；确定性构造仅作独立待审候选；cacheKey/缓存按口令、内容、算法版本、加密状态失效；public→protected 与删除的增量转换作为发布门禁 | #7/#8 |
| **S7 / R7 LLM Export** | `629ca2ac` | 三谓词分离（publication/search/llm）；LLM 硬闸：加密的 title/description/tags/passwordHint/OG/附件**不得进入任何 LLM 产物**；排除为整条目、不留空壳/悬空 rel；per-locale；无构建时间戳 | **CONFLICT（C-03）**：与 R8/R11 现行「加密条目保留 title+link、摘要空」不一致 | Owner 裁决：**降级标题**（现状，与 feed 掩码一致）或 **完全排除**（R7 原文）。无论哪种，llms-full/镜像必须整条排除 | #3/#5 |
| **S8 / R8 Publishing** | `5456ee8a` | 资格矩阵三态严格区分；加密页 sitemap 排除、feed 掩码、JSON-LD 不发、head `noindex,noarchive`；robots 非保密；JSON-LD 转义；OG locale 格式；base 硬编码 `/`；无 post 级 noindex 能力 | **ALIGNED**（掩码/排除语义）；**GAP**：noindex 状态未实现；`/_astro/` 屏蔽影响未评估；base 缺陷 | 以 R8 矩阵为统一资格基线；补 post 级 noindex（仅元数据面）；robots base-aware；加密资源（封面/相册 manifest）不得被误当作「受保护 HTML 的一部分」 | #17/#5 |
| **S9 / R9 Distribution** | `413d15d3` | `files` 白名单；禁止安装期脚本；dependencies/peer/optional peer 切分；engines 与文档一致；升级/回滚零覆盖（prior-art 验证）；target packed consumer NOT_VERIFIED | **ALIGNED**；**GAP**：目标包未验证，`shirones` 60.76 MB/626 文件与 `engines >=26` 是反例 | 打包门禁：manifest==白名单、零生命周期脚本、engines 与文档一致、SRI/pin 策略；真实消费者验收保持 NOT_VERIFIED | #8/#22/#24 |
| **S10 / R10 Frontend** | `be145156` | ClientRouter 仅为候选（未批准替换 Swup）；根状态重放清单；事件桥；不得把用户内容字符串注入 innerHTML/eval；`password:decrypted` 流程与两案兼容；预取 21 请求/6.78MB；canonical B/C/D parity NOT_VERIFIED | **ALIGNED（契约层）**；**NOT_VERIFIED（实现）** | 导航方案无关的安全契约：解密态与口令不进入重放/持久化；切页清理解密 DOM；预取排除 protected；事件桥退役条件 | #7/#5 |

## 汇总结论

- **ALIGNED**：R1 状态语义、R2 隔离、R4 脱敏、R5 canonical、R8 掩码矩阵、R9 打包原则、R10 契约方向。
- **CONFLICT（需裁决或按 R11 规则收敛）**：R3 RH-33 隔离表述；R6 确定性 vs 密码学（已给方案）；R7 与 R8/R11 的加密 LLM 资格；R1 excerpt 与 protected（缺陷，非设计冲突）。
- **GAP（需新增契约，不改变研究结论）**：附件产物、重复身份 fatal、post 级 noindex、protected taxonomy 呈现、fs containment、目标包验收。
- **NOT_VERIFIED**：增量状态转换、OG PNG 视觉文本、sanitizer 白名单细节、Pagefind 全页行为、CDN SRI 可行性、真实消费者（target packed consumer）。
