# Security Findings & Conflict Register（P11 最终版）

保留 R11 独立研究全部 `SEC-R11-*` 编号、证据等级与原始结论；本轮只做去重、最终归类与状态标注。分类词表：`CONFIRMED_DEFECT`（canonical 产品可复现缺陷）、`CONDITIONAL_RISK`（启用条件成立才存在）、`STATIC_CANDIDATE`（静态可证、未运行时复现）、`DESIGN_BOUNDARY`（已声明的设计边界）、`HARNESS_DEFECT`（研究/验收工具缺陷，已修）、`THEORETICAL`、`NOT_VERIFIED`。

## 1. 发现登记

| ID | 类别 | 严重度 | 一句话 | 证据 | 处置 | 承接 |
| --- | --- | --- | --- | --- | --- | --- |
| SEC-R11-01 | CONFIRMED_DEFECT | 高 | 受保护文章 `description` 为空时，首页/列表卡片回退渲染正文首段（明文） | VERIFIED_RUNTIME（PoC-A） | 单一 protected renderer；禁止 body fallback | #7 |
| SEC-R11-02 | CONFIRMED_DEFECT | 中 | VNDB 远端 `id` 可含 `..` 并写出 `public/vndb-covers/` 之外 | VERIFIED_RUNTIME（PoC-C1） | `path.basename`/白名单 + 真实 containment | #7 |
| SEC-R11-03 | CONFIRMED_DEFECT | 中（P11 维持） | 确定性 (key,IV) 跨版本复用 → GCM keystream 复用，两版密文 XOR = 两版明文 XOR | VERIFIED_RUNTIME（PoC-B/D6） | 内容绑定 IV（OD-05） | #7 |
| SEC-R11-04 | CONFIRMED_DEFECT | 低 | `new-post` argv 可穿越到内容目录之外 | VERIFIED_RUNTIME（PoC-C2） | argv 归一化 + 拒绝 | #7 |
| SEC-R11-05a/b/c | STATIC_CANDIDATE | 低 | JSON-LD / Calendar / TOC 的 HTML 转义面 | VERIFIED_STATIC | 逐点转义；运行时未复现 | #7 |
| SEC-R11-06 | CONDITIONAL_RISK | 中 | Memos/外部 `apiUrl` 的第三方 HTML 无消毒直入 `innerHTML`（启用时）；XSS 可读 `sessionStorage("pw:"+slug)` | VERIFIED_STATIC（数据流）；运行时 NOT_VERIFIED | 单一注入点接 `sanitize-html`，fail-closed | #7 |
| SEC-R11-07 | STATIC_CANDIDATE | 低 | CDN 脚本无 SRI / 版本 pin 语义未实测 | VERIFIED_STATIC | pin + SRI 或自托管 | #22 |
| SEC-R11-08a/b/c/d/e | STATIC_CANDIDATE | 低 | 配置/资产路径校验、`.gitignore` 未覆盖 `.env.*`、死 `MEILI_MASTER_KEY` 等 | VERIFIED_STATIC | 单点修复 + schema refine | #16/#22 |
| SEC-R11-10a/b | STATIC_CANDIDATE | 低 | 配置路径未做 resolve 包含校验 | VERIFIED_STATIC | §5.2 四步 containment | #5 |
| SEC-R11-11b/12b/12d | STATIC_CANDIDATE | 低 | 边缘路径/部署 pin 与文档不一致 | VERIFIED_STATIC | 逐条处置 | #22 |
| SEC-R11-12 | CONFIRMED_DEFECT（静态可证） | 中 | npm 包无 `files` 白名单、无发布防护；prior-art 包 60.76 MB | VERIFIED_STATIC | 打包契约 + 过渡 `private:true` | #8/#22 |
| SEC-R11-13 | CONFIRMED_DEFECT | 低 | 受保护相册页缺 `noindex`（文章页有） | VERIFIED_STATIC + RUNTIME | 1 行 meta | #7 |
| SEC-R11-14b/c/d | THEORETICAL / NOT_VERIFIED | 低 | 派生面防线有效但覆盖有限：177 二进制仅计数、OG PNG 视觉文本未验证、增量残留未验证 | VERIFIED_RUNTIME（已扫部分）+ NOT_VERIFIED（未扫部分） | 不做「整体 CLEAN」声明；门禁补覆盖 | #7 |
| SEC-R11-15 | CONFIRMED_DEFECT | 中 | 加密页面 ≠ 加密资源：相册 `urls.txt` 明文进 dist、封面在密文容器外、`_astro` 资产字节可直取 | VERIFIED_RUNTIME（PoC-D4） | manifest 移出 public/ 或加密；封面入密封容器；契约明示边界 | #7 |
| **SEC-R11-16（P11 新增）** | **HARNESS_DEFECT（已修）** | **高（工具层，非产品）** | **Scanner v2 CLI 入口判断写死 `scan-leaks.mjs`，实际文件名为 `scan-leaks-v2.mjs` → 文档化命令静默 exit 0、零输出（假 PASS）；且空 dist/全二进制/符号链接/缺必测产物均可 PASS** | VERIFIED_RUNTIME（P11 实测：修复前 `exit=0`、输出 0 字节；修复后 baseline=3、acceptance=1） | 入口按 `import.meta.url` 判定；新增 vacuous/symlink/`required_files` 门禁（退出码语义不变，仅收紧）；15/15 自检与门禁测试 | #7 |

## 2. 冲突登记（需收敛，非缺陷）

| ID | 冲突 | 双方 | 处置建议 | 状态 |
| --- | --- | --- | --- | --- |
| C-01 | 字节确定性 vs 密码学随机 | R6 §4.4/§5.4 ↔ R11 SEC-R11-03 | 内容绑定 IV：同文 byte-identical、异文 IV 变；加密产物进显式豁免清单；禁止随机 IV | 建议已给，待 Owner 批准（OD-05） |
| C-02 | noindex 在 feed/llms 的收录极性 | R1 D7（现值：feed/llms 收录、sitemap 排除）↔ R8 §8（feed 排除） | 统一为一条：noindex = 可达 + 不发 sitemap/llms，feed 是否保留由 Owner 定（建议排除） | 待裁决（OD-03） |
| C-03 | 加密条目在 LLM 面是否保留标题 | R7 §4.2 硬闸（title 也不得进入）↔ R8/R11 现行（llms.txt 标题+链接、摘要空） | 二选一：降级标题（现状、与 feed 掩码一致）或完全排除；llms-full/镜像必须整条排除 | 待裁决（OD-04） |
| C-04 | 零负担默认关闭 vs 启用后无第三道防线 | R11 零额外负担规则 ↔ SEC-R11-06 | 保持默认关闭；启用路径单点 `sanitize-html`；不新增依赖（已在依赖树） | 建议已给（OD-06） |
| C-05 | 「server virtual module 隔离」叙述 vs 实测 | R3 §5.4/§8 ↔ RH-33.5 | 撤销「隔离」表述；取消不必要的 server 模块；保留负向守卫 + 正向用例 | 建议已给（OD-01） |
| C-06 | 列表摘要规则 vs 受保护状态 | R1 §3.3 卡片规则 ↔ SEC-R11-01 | protected 分支独立渲染，禁止 excerpt 回退 | 缺陷修复，非设计冲突 |
| C-07 | 内容 fallback rewrite vs 逐条目保护 | R2 §2.3（原生能力）↔ R11 保护边界 | 默认禁止内容 fallback；保护/资格逐条目，不继承 | 建议已给（§5.1 契约） |
| C-08 | 预取/路由状态 vs 解密态残留 | R10 §6/§7 ↔ R11 §2.7 | 预取排除 protected；根状态重放不含解密态/口令；切页清理解密 DOM | 契约化（不需新 PoC） |

## 3. 与既有台账的关系

- RH-29（R11 confirmed findings）、RH-30（static candidates）、RH-31（scanner/coverage）、RH-32（crypto/history）已在 Ledger v2 登记；本表为其 P11 最终分类，不新增重复 Issue。
- B5③ 与 SEC-R11-12b 同源去重；B1–B8 保持原状。
- 所有 `NOT_VERIFIED` 项保持：OG PNG 视觉文本、sanitize-html 默认白名单、Pagefind 整页索引行为、CDN SRI 可行性、增量状态转换、target packed consumer、canonical ClientRouter parity。
