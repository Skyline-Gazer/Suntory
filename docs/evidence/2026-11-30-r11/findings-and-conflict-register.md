# Security Findings & Conflict Register（P11 final，D3.2 完整性修订）

保留 R11 独立研究（`4911f220`）与 D1–D8 closeout 的**全部原始编号**（含 `SEC-R11-T1/T2`、`SEC-R11-08` 原编号、10c/d/e、11/11c、12c、14 及 14b/c/d）；不发明新编号。分类词表：`CONFIRMED_DEFECT`、`CONDITIONAL_RISK`、`STATIC_CANDIDATE`、`DESIGN_BOUNDARY`、`GOOD_PRACTICE`、`THEORETICAL`、`HARNESS_DEFECT`、`NOT_VERIFIED`。

## 1. 发现登记（原始编号全量，35 行）

| ID | 类别 | 严重度 | 一句话 | 证据 | 处置 | 承接 |
| --- | --- | --- | --- | --- | --- | --- |
| SEC-R11-01 | CONFIRMED_DEFECT | 高 | 受保护文章 `description` 为空时列表卡片回退正文首段 | VERIFIED_RUNTIME | 单一 protected renderer，禁止 body fallback | #7 |
| SEC-R11-02 | CONFIRMED_DEFECT | 中 | VNDB 远端 `id` 穿越写 `public/vndb-covers/` 之外 | VERIFIED_RUNTIME（PoC-C1） | 白名单 + 真实 containment | #7 |
| SEC-R11-03 | CONFIRMED_DEFECT | 中 | 确定性 (key,IV) 跨版本复用 → keystream 复用 | VERIFIED_RUNTIME（PoC-B） | 标准 AEAD + 随机 salt/nonce + 审查过的 KDF；加密产物豁免确定性（OD-05，D1 修正） | #7 |
| SEC-R11-04 | CONFIRMED_DEFECT | 低 | `new-post` argv 穿越内容目录 | VERIFIED_RUNTIME（PoC-C2） | argv 归一化 + 拒绝 | #7 |
| SEC-R11-05a | STATIC_CANDIDATE | 低 | JSON-LD `set:html` 未转义 `</script>` | VERIFIED_STATIC | 统一安全序列化 | #7 |
| SEC-R11-05b | STATIC_CANDIDATE | 低 | Calendar 模板串拼 title/id 入 innerHTML | VERIFIED_STATIC | createElement/textContent | #7 |
| SEC-R11-05c | STATIC_CANDIDATE | 低 | TOC heading/href 未转义入 innerHTML | VERIFIED_STATIC | `escapeHtmlAttr` | #7 |
| SEC-R11-06 | CONDITIONAL_RISK | 中 | Memos/外部 HTML 无消毒直入 innerHTML（启用时）；XSS 可读同 origin 解密态 | VERIFIED_STATIC（数据流）；运行时 NOT_VERIFIED | 单点 sanitize-html，fail-closed（OD-06） | #7 |
| SEC-R11-T1 | THEORETICAL / DESIGN_BOUNDARY | 无（作者信任域） | 作者原始 HTML 直通；解密后 `<script>` 重新执行 | VERIFIED_STATIC | 契约明示（§5.1）；不改代码 | #9 |
| SEC-R11-T2 | GOOD_PRACTICE | 无 | 19 个本地插件均 hast 节点注入；mermaid 自包含校验 | VERIFIED_STATIC | 契约保持 | #5 |
| SEC-R11-07 | STATIC_CANDIDATE | 低 | 第三方前端资源无 SRI/弱 pin（unpkg wildcard、esm.sh 无 pin 等） | VERIFIED_STATIC | pin + SRI 或自托管 | #22 |
| SEC-R11-08 | STATIC_CANDIDATE | 低 | 构建期/客户端 fetch 无超时（7 处） | VERIFIED_STATIC | 统一 timeout/重试上限 | #7 |
| SEC-R11-08b | STATIC_CANDIDATE | 低 | 外部响应无 schema 校验 | VERIFIED_STATIC | 调用点最小字段校验（zod 已在树） | #7 |
| SEC-R11-08c | STATIC_CANDIDATE | 低 | 外部失败语义不一致（降级 vs throw） | VERIFIED_STATIC | 与 R6 联合裁定 | #7 |
| SEC-R11-08d | STATIC_CANDIDATE | 低 | `.gitignore` 未覆盖 `.env.local`/`.env.*`；token 仅 build 期使用 | VERIFIED_STATIC + 扫描 | `.gitignore` 覆盖 `.env.*`（保留 example） | #22 |
| SEC-R11-08e | STATIC_CANDIDATE | 低 | `MEILI_MASTER_KEY` 死声明，误导密钥审计 | VERIFIED_STATIC | 删除声明 | #7 |
| SEC-R11-10a | STATIC_CANDIDATE | 低 | OG `loadImageAsArrayBuffer` 接受配置 `../` 路径 | VERIFIED_STATIC | schema 校验 + containment | #5 |
| SEC-R11-10b | STATIC_CANDIDATE | 低 | 字体 src / albumId `../` 逃逸 | VERIFIED_STATIC | 同上 | #5 |
| SEC-R11-10c | THEORETICAL | 低 | `check-doc-links` 相对链接可读 ROOT 外文件（作者本机工具） | VERIFIED_STATIC | 不单独处理；工具边界记录 | #7 |
| SEC-R11-10d | THEORETICAL | 低 | `quarantine-bad-posts` 跟随目录 symlink 递归 | VERIFIED_STATIC | 契约：内容树不含 symlink；构建期校验候选 | #5 |
| SEC-R11-10e | DESIGN_BOUNDARY / STATIC_CANDIDATE | 低 | loader base 固定字面量；`image` 纯 string 但下游 glob 查找 miss 即 null（无 fs 读） | VERIFIED_STATIC | 记录为非缺陷；R1 资产契约保持 | #5 |
| SEC-R11-11 | THEORETICAL（合规）/ GOOD_PRACTICE | 低 | 分析×4 与评论×5 默认全关，关闭态零请求零 DOM | VERIFIED_STATIC | 契约保持 opt-in | #5 |
| SEC-R11-11b | STATIC_CANDIDATE | 低 | 评论 `?path=` 客户端可覆盖 pageKey | VERIFIED_STATIC | 服务端/构建期校验 pageKey 集合 | #7 |
| SEC-R11-11c | GOOD_PRACTICE | 无 | referrerPolicy 域名清单 + `noopener noreferrer` 默认生效 | VERIFIED_STATIC | 契约保持 | #5 |
| SEC-R11-12 | CONFIRMED_DEFECT（静态可证） | 中 | 无 `private`/`files`/`publishConfig`，误发布会整树上传 | VERIFIED_STATIC | 打包契约 + 过渡 `private:true` | #8/#22 |
| SEC-R11-12b | STATIC_CANDIDATE | 低 | `allowBuilds` 仅 esbuild+workerd；lockfile 双文档结构；release-age 例外 | VERIFIED_STATIC | 打包/依赖审计时甄别 | #22 |
| SEC-R11-12c | STATIC_CANDIDATE | 低 | native 二进制走 lockfile integrity；`wrangler` 在 dependencies；check/satteri 等分类待甄别 | VERIFIED_STATIC | 依赖分类按实际 import 决定 | #22 |
| SEC-R11-12d | GOOD_PRACTICE / STATIC_CANDIDATE | 低 | CI SHA-pin、最小权限、无 `pull_request_target`；deploy 用 tag-pin 且绑定上游守卫 | VERIFIED_STATIC | 发布工作流沿用并收紧 | #22 |
| SEC-R11-13 | CONFIRMED_DEFECT | 低 | 受保护相册页缺 `noindex` | VERIFIED_STATIC + RUNTIME | 一行 meta | #7 |
| SEC-R11-14 | THEORETICAL（防线有效） | 低 | 已扫描文本/索引内 8 类标记 CLEAN（SEC-R11-01 例外）；不得宣称整体 CLEAN | VERIFIED_RUNTIME（137 文本 + 26 gzip）+ NOT_VERIFIED（177 二进制、OG 视觉） | 覆盖口径门禁；OCR/视觉另行 | #7 |
| SEC-R11-14b | DESIGN_BOUNDARY | 低 | 公开元数据（title/description/tags/cover）照常展示；加密仅覆盖正文与内嵌资源；dynamic 无 password | VERIFIED_STATIC | 文档明示（OD-02 政策） | #9 |
| SEC-R11-14c | THEORETICAL | 低 | 密文长度≈正文长度；`sessionStorage` 存明文口令（同 origin 脚本可读） | VERIFIED_STATIC | 契约注明；XSS 面由 SEC-R11-06 控制 | #9 |
| SEC-R11-14d | THEORETICAL / NOT_VERIFIED | 低 | 全量构建无跨构建残留；增量构建 stale 未验证 | VERIFIED_RUNTIME（全量）/ NOT_VERIFIED（增量） | 状态转换门禁 | #7 |
| SEC-R11-15 | CONFIRMED_DEFECT | 中 | 相册 `urls.txt` 明文进 dist、封面在密文容器外、`_astro` 资产字节可直取 | VERIFIED_RUNTIME（PoC-D4） | manifest 移出 public/ 或加密；封面策略 OD-02 | #7 |
| **SEC-R11-16** | **HARNESS_DEFECT（D2 后仍 OPEN，工具范围）** | 高（工具层） | Scanner 假 PASS 家族：CLI 入口不匹配（已修）、零字节必测文件、非法/空 marker 与未知引用、必测文件未实际扫描、正向标记仅在无关面、root symlink、required 路径逃逸、`allow_symlinks` 绕过、非法 mode、CLI 经符号链接调用、缺失 baseline 预期命中未报告 | VERIFIED_RUNTIME（P11 D2 负向测试；见 `scan-gates.test.mjs` 与 `scan-v2-results.log`） | 入口 realpath 判定；spec/路径 fail-closed 校验；per-surface 正向控制与扫描覆盖；baseline 预期缺失显式 INCOMPLETE | #7 |

## 2. 冲突登记（D1 修正后）

| ID | 冲突 | 双方 | 处置建议 | 状态 |
| --- | --- | --- | --- | --- |
| C-01 | 字节确定性 vs 加密安全 | R6 §4.4/§5.4 ↔ SEC-R11-03 | **不要求加密产物 byte-identical**；标准 AEAD + 安全随机 salt/nonce + 审查过的 KDF；加密产物显式豁免确定性；确定性构造仅作独立待审候选；缓存按口令/内容/算法版本/加密状态失效；豁免清单不含明文摘要/口令派生标识 | 建议（OD-05），未批准 |
| C-02 | noindex 在 feed/llms 的极性 | R1 D7 ↔ R8 §8 | 统一一条；建议排除 | OD-03 |
| C-03 | 加密条目在 LLM 面是否保留标题 | R7 §4.2 ↔ R8/R11 现值 | 降级标题（默认）或完全排除（可选）；llms-full/镜像必排除 | OD-04 |
| C-04 | 零负担默认关闭 vs 启用后无第三道防线 | 零额外负担规则 ↔ SEC-R11-06 | 默认关闭保持；启用路径单点 sanitize | OD-06 |
| C-05 | 「server module 隔离」叙述 vs 实测 | R3 §5.4/§8 ↔ RH-33.5 | 撤销「隔离」表述；取消不必要的 server 模块；守卫作回归门 | OD-01 |
| C-06 | 列表摘要规则 vs 受保护状态 | R1 §3.3 ↔ SEC-R11-01 | protected 分支独立渲染 | 缺陷修复 |
| C-07 | 内容 fallback rewrite vs 逐条目保护 | R2 §2.3 ↔ R11 | 默认禁止；逐条目保护不继承 | 契约 |
| C-08 | 预取/路由状态 vs 解密态残留 | R10 §6/§7 ↔ R11 | 预取排除 protected；重放不含解密态 | 契约 |

## 3. 完整性比对（D3.2）

原始报告 `4911f220` 的编号集合：`01,02,03,04,05a,05b,05c,06,07,08,08b,08c,08d,08e,T1,T2,10a,10b,10c,10d,10e,11,11b,11c,12,12b,12c,12d,13,14,14b,14c,14d,15`（34 项）。本表全部保留，逐项有类别与处置；新增仅 `SEC-R11-16`（P11 工具缺陷，已在报告中声明为新增）。**未使用** `08a` 等自造编号（前版登记册的 `08a` 已撤销，回到原 `SEC-R11-08`）。

## 4. 与既有台账的关系

RH-29/30/31/32 承接本表；B5③ 与 SEC-R11-12b 同源去重；B1–B8、E1–E9、G3-U1–U10 保持。所有 NOT_VERIFIED 项保留。
