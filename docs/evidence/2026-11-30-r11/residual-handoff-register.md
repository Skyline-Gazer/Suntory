# Residual Handoff Register（P11 最终版，RH-01–RH-33）

规则：保留全部 RH 编号；本轮只追加**最终分类/处置/承接**，不关闭任何条目。关闭条件写成可验证断言。承接 Issue 是「谁负责验收/决策」，不是实施授权。

## A. RH-01–RH-21（Ledger v1，保持 OPEN）

| ID | 摘要 | P11 处置 | 关闭条件 | 承接 |
| --- | --- | --- | --- | --- |
| RH-01 | packed theme 单语言开销 | NOT_VERIFIED 保留；安全上无额外面 | 同内容产物路径/字节/JS 对照通过 | #7 Shared PoC |
| RH-02 | Pagefind 多语言、跨 locale 切换 | NOT_VERIFIED 保留；新增 G-P11-24 跨语言零命中 | 真实浏览器 + 多 locale 索引断言通过 | #7 Shared PoC |
| RH-03 | 任意 Astro i18n 组合未承诺 | 保留；文档需列不支持形态 | 支持矩阵写入文档并实测 | #9 |
| RH-04 | 编辑器 GUI 校验 | NOT_VERIFIED 保留 | GUI 实测通过 | #7 |
| RH-05 | 干净机器安装（npm/pnpm/glibc/musl） | 保留；并入 G-P11-41 | 双管理器 + 真实 CI 通过 | #18/#24 |
| RH-06 | alias/301 宿主行为 | 保留；alias 存根不得携带正文（新增） | 真实宿主跳转与循环测试 | #17 |
| RH-07 | 真实爬虫/hreflang 解释 | 保留；发布前验收 | Search Console/IndexNow 实测 | #8 |
| RH-08 | 身份契约（id/slug/URL/translationKey/GUID/cacheKey） | 保留；新增「cacheKey 不含口令、加密身份与之解耦」 | 契约冻结 + 改名/删除等价性用例 | #5 |
| RH-09 | ≥300 篇规模 PoC | 保留 | 分段计时 + 九类失效矩阵 | #7 Shared PoC |
| RH-10 | 缓存损坏注入 | 保留；G-P11-52 覆盖 | 截断/半写/并发注入通过 | #7 |
| RH-11 | 平台缓存端到端 | 保留 | 平台实测 | #8 |
| RH-12 | 确定性缺陷（随机 ID、构建时钟等） | 保留；与 SEC-R11-03 的豁免清单合并 | L1/L2/L3 三层门禁 | #7 |
| RH-13 | 加密页缓存资格/盐/nonce | **D1 修正后方案（OD-05，待批准）** | 标准 AEAD + 随机 salt/nonce + 审查过的 KDF；加密产物豁免 byte-identical；缓存按口令/内容/算法版本/加密状态失效；豁免清单不含明文摘要/口令派生标识 | #5/#7/#8 |
| RH-14 | 各输出面资格 | **本轮矩阵化（`security-surface-matrix.*`）**；OD-02/03/04 待裁决 | 矩阵逐行 acceptance 通过 | #3/#5 |
| RH-15 | robots `/_astro/` 与 query disallow | OD-08 待裁决 | base-aware + 渲染影响证据 | #17 |
| RH-16 | R8 验证器 fail-closed | 保留；G-P11-01…17 覆盖同类要求 | 断言夹具存在 + 负测 + 跨文件重复检测 | #7 |
| RH-17 | XSD/阅读器/JSON-LD 外部验证 | 保留 | 外部验证器通过 | #8 |
| RH-18 | 单一内容根/配置契约 | 保留 | 契约冻结 + 迁移诊断 | #5 |
| RH-19 | 真实 Agent/llms-full 消费 | 保留 | 真实消费端 + 不静默截断 | #7 Shared PoC |
| RH-20 | 附件缺口/路径逃逸/受保护附件 | **本轮定契约方向（§5.2 + SURF-050/051）**；实现未做 | 附件 copy 跳过 protected + containment 断言 | #5/#7 |
| RH-21 | pnpm/Windows/多 locale 配置/450 键迁移/密钥脱敏 | **密钥边界转 OD-01**；其余保留 | 各平台与迁移实测 | #18/#22 |

## B. RH-22–RH-32（Ledger v2）

| ID | 摘要 | P11 处置 | 关闭条件 | 承接 |
| --- | --- | --- | --- | --- |
| RH-22 | 重复 slug 静默/未知键剥离/缺内容根仅警告 | 保留；错误分级（重复=fatal，未知键=可行动诊断） | 负向夹具在 packed consumer 通过 | #5/#7 |
| RH-23 | base 硬编码 `/` | 保留；SURF-004/092 引用 | base 全链路测试 | #17 |
| RH-24 | 目标包 npm 安装/构建 | 保留；G-P11-41/43 | 真实 target 通过 | #24 |
| RH-25 | 升级/回滚/迁移契约 | 保留；SURF-098 | 哈希断言 + 双包管理器 | #19 |
| RH-26 | 旧树 prior-art 结论 | **研究层已由 P10 冻结**；底层缺陷/B5/#742 仍 OPEN | canonical 复现证据 | #4/#7 |
| RH-27 | ClientRouter parity/状态重放 | NOT_VERIFIED 保留；SURF-080 | canonical B/C/D parity 实测 | #5/#7 |
| RH-28 | WebKit/Firefox/真机/SR/CWV | NOT_VERIFIED 保留 | 跨引擎与真机证据 | #7 Shared PoC |
| RH-29 | R11 confirmed findings | **本登记册最终分类**；未修 | 每项定向正/负回归通过 | #7/#5/#8 |
| RH-30 | R11 static candidates | 保留；条件与去重记录在 `findings-and-conflict-register.md` | 逐项 verify 或显式处置 | #3/#4/#7/#9 |
| RH-31 | scanner 覆盖 + 6 项输出面冲突 | **D2 扩展**：CLI 入口已修，剩余假 PASS 家族已补负向测试；SEC-R11-16 **保持 OPEN（工具范围）**；冲突 C-01…C-08 + 矩阵已登记 | Shared PoC 按 G-P11-10…17 与 D2 新增门禁执行 | #7 |
| RH-32 | 加密方案与历史披露 | **方案建议（OD-05，D1 修正）**；历史 harness 处置待 Owner（未重写历史） | Owner 决定 + 实现验收；**受控部署可清理自有历史，但第三方归档/镜像/爬虫副本不可保证撤回**（契约明示） | #5/#7/#8 |

## C. RH-33（R3 server module isolation，P3 冻结时移交 R11）

| 子项 | 内容 | P11 最终处置 | 关闭条件 | 承接 |
| --- | --- | --- | --- | --- |
| RH-33.1–4 | harness 正确性（root 相等、哈希时序、grep 误判、dev 断言） | 接受为 scoped 研究证据；纳入 `shared-poc-security-gates.md` §7 纪律 | Shared PoC 用同一纪律重跑 | #7 |
| RH-33.5 | 无 importer 侧隔离；合成凭据可被渲染进消费者页 | **确认限制（VERIFIED_RUNTIME）**；**不承认隔离已实现**；建议 OD-01 方案 A+C，B 作回归门 | 负向 import 以具体原因失败 + 正向用例通过 + 全输出扫描零 secret | #5/#7/#22/#24 |

## D. 保持不变

E1–E9、B1–B8、G3-U1–G3-U10 原样保留；B5③ 与 SEC-R11-12b 同源去重；不新增重复 Issue。
