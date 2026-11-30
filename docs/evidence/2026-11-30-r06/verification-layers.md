# R6 Evidence — Determinism / Security Contract 分级（D4）

基线 9df2a1a + Astro 7.4.13。把报告中混合使用的「确定性/一致性/等值」拆为三层独立验证；安全随机边界单独列出。**本文件只登记研究结论与依赖，不自行批准任何安全契约**——批准权在 Owner/R11。

## 1. 三层验证定义与基线现状

| 层 | 定义 | 验证方法 | 基线现状 | 证据 |
|---|---|---|---|---|
| **L1 Semantic Equivalence（语义等值）** | 增量产物与全量产物对同一输入语义一致：内容、链接、feed 计数、API 数组、搜索索引可命中文本 | 语义探针（文章页数/allPostMeta/sitemap loc/rss item/llms 链接数/样本数字集）+ token 级内容 diff | **不成立（digest 键）**：SiteStats 全站字数 16,754 vs 16,806 陈旧；成立（stats/full 键）但代价 restored=0 | VERIFIED_RUNTIME：`outputs/stale-token-proof.txt`、`outputs/incr-full-pair.json` |
| **L2 Byte-level Determinism（字节确定性）** | 同输入两次全量构建，`dist/` 逐字节一致（显式豁免清单除外） | path→sha256 全清单双构建 diff | **不成立**：35 HTML + rss.xml + pagefind-entry.json 共同漂移 + 16 Pagefind 哈希名换新；豁免清单未建立 | VERIFIED_RUNTIME：`outputs/refA-refB-pair.json`、`outputs/full-full2-pair.json`、`det/token-diffs.txt` |
| **L3 Deployment Artifact Equality（部署产物等值）** | 与上次成功部署的清单+SHA 对账：无变化 ⇒ 可跳过上传/部署 | 发布记录（last SHA + manifest）对账 | **不成立**：L2 不成立 ⇒ 大多数页面每次部署都「有变化」；且无平台原生机制（GH Pages 整包） | VERIFIED_RUNTIME（L2 前提失败）+ DOCUMENTED（平台无原生去重面） |

依赖方向：**L2 是 L3 的前提；L1 是任何增量契约正确性的前提；L3 还需要发布记录（跨 R，#191 第三部分）**。三层彼此独立验证，不得以「build success」或单层通过代替其他层。

## 2. 三层与修复项的映射（候选，属 #5 实施面）

1. L1：cacheKey 契约（主报告 §5.2）——跨 entry 数据入键，保守失效。
2. L2：随机 widget id、feed 构建时钟、MDX 渲染面、`toLocaleString` locale 固定（determinism.md §5）；**CI 门 = 同输入双构建零差异（豁免清单制）**。
3. L3：发布记录 + 平台上传去重接线（platform-matrix.md），前置 = L2 通过。

## 3. 安全随机边界（登记为 R11 跨研究依赖）

原则：**密码学随机性不得为增量构建、确定性或上传去重而削弱。**

基线涉及面与本轮观察：

1. **加密文章随机盐**（`posts/encrypted-demo`）：本轮双全量构建的漂移清单**不含** encrypted-demo（S5d token 采样确认密文面在 content store 内稳定）——但这仅是单样本观察，**非安全性质证明**。加密页缓存的正确姿势 = 内容（含盐）未变时密文副本原样恢复（digest 命中），不是每次重生成密文。
2. **缓存资格/缓存键中的安全属性**：加密页的 cacheKey 是否需要包含盐、恢复页密文与 sitemap 加密剔除后处理的时序（`astro:build:done` 每构建运行，invalidation-matrix §3）——**缓存资格规则属于安全契约，R6 只登记不批准**。
3. **密文重新生成 vs 缓存恢复**：恢复旧密文 = 行为等价（同一明文+同一盐）；重生成密文 = 每构建字节漂移且浪费——两者取舍是 R11 的安全决策面。
4. **安全随机豁免登记**：若未来存在确实需要每次构建新随机的面（如防重放 nonce），必须在产物清单豁免登记（determinism.md §5.5、主报告 §5.4），豁免面必须显式列出并接受审计——登记义务归 R11。

**移交 R11 的问题清单**：①加密页缓存资格规则（cacheKey 是否含盐）；②恢复密文 vs 重生成密文的契约选择；③豁免清单的登记格式与审计口；④double-render 场景（加密内容渲染两次）的确定性要求。R6 提供的实测输入：恢复页密文在本轮所有实验中与全量构建一致；sitemap 剔除 hook 每构建照常执行（含恢复页在场时）。
