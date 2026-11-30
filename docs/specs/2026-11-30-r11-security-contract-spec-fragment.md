# Security & Trust Boundary Contract — R11 Fragment（提案 v0.1，2026-11-30）

> 状态：**提案，未获 Owner 批准**；不是统一 Content Contract SPEC，不是实施授权。供 Integrated Cross-Review 与统一 SPEC 引用。来源：R11 独立研究 + P11 跨研究复审（`research/r11`，基线 `4911f220`）。证据等级沿用 `VERIFIED_STATIC / VERIFIED_RUNTIME / INFERRED / NOT_VERIFIED`。

## 0. 适用范围与效力

- 约束对象：主题包（`suntory-theme`）、主题构建链（integration/scripts）、内容与配置契约、派生输出面、打包与分发。
- 不约束：站点作者在自己内容中写入的任意 HTML/脚本（等同直接编辑页面源码）；宿主平台自身的访问控制。
- 与 R1–R10 的关系：资格矩阵、身份契约、导出契约、导航契约由各维度冻结报告定义；本片段只补充**安全不变量**与验收门禁。冲突以 Owner 裁决为准（见 `owner-decision-register.md`）。

## 1. 信任边界与主体等级

| 边界 | 信任等级 | 说明 |
| --- | --- | --- |
| 用户内容仓库 | 可信（站点作者全权） | 作者 Markdown/MDX/HTML 等同源码；主题不承诺 sanitize |
| 主题 npm package | 可信但需校验 | 发布者身份、tarball 内容、provenance；安装期零脚本 |
| 本地构建环境 / CI | 可信执行、不可信输入 | 构建可读全部内容；日志与缓存是潜在泄漏面 |
| 配置与环境变量 | 分级 | 公开配置可投影到客户端；secret 仅构建期，永不进产物 |
| 构建缓存 / 发布历史 | 不可信残留 | 旧密文、旧明文、旧索引都可能长期可达 |
| 公开 dist | 完全不可信 | 任何进入 dist 的字节都视为公开 |
| 第三方外部服务 | 不可信 | memos/评论/统计/资产；HTML 必须消毒，请求必须超时与 schema 校验 |
| 浏览器运行时 | 不可信 | 同 origin 脚本可读 storage；解密态不得跨页残留 |

**不变量 S-1**：`noindex`、`robots.txt`、sitemap 排除、unlisted 均**不是保密机制**；它们只影响发现性。
**不变量 S-2**：进入 HTML/DOM 的明文字节即公开；静态加密只能保护「未持有口令者无法直接读取正文」，不保护仓库、构建环境或已部署资源。
**不变量 S-3**：任何「秘密」一旦能被消费者页面 import 并渲染，就必须视为可泄漏；不得声称隔离。

## 2. 内容执行契约

1. 作者原始 HTML/`<script>` 为站主全权内容；主题不 sanitize，文档必须明示。
2. 主题 remark/rehype 插件禁止产生 `{type:"raw"}` 节点或字符串拼 HTML；一律 hast/text 节点。
3. **任何第三方内容源**（memos、外部 JSON/HTML、评论导入、协作内容）必须先经 sanitizer（复用 `feed-utils` 白名单；禁 script/iframe/on*；fail-closed）才能进入 `innerHTML`。
4. 解密后内容恢复 `<script>` 为既定设计；变更需同步内容文档与威胁声明。
5. 诊断/日志/错误消息不得回显正文、口令或 secret；失败路径同样适用。

## 3. 发布资格（引用矩阵，不重复定义）

三谓词分离（R7）：`publicationEligible`（HTML 是否存在）、`searchEligible`、`llmExportEligible`。逐面策略见 `docs/evidence/2026-11-30-r11/security-surface-matrix.*`（49 行，18 列）。安全侧硬约束：

- 受保护条目：正文永不进入 HTML 明文、列表摘要、feed 正文、llms-full、Markdown 镜像、JSON-LD、搜索正文。
- 受保护条目的标题/日期允许公开；标签/分类/封面**待 OD-02 裁决**；附件**永不发布**。
- 受保护条目的资源（相册 manifest、封面、`_astro` 资产）不得被当作「已加密」；契约必须显式声明资源边界（SEC-R11-15）。
- `noindex` 与 `unlisted` 只影响发现性；其在 feed/llms 的极性待 OD-03。

## 4. 文件系统 containment

1. 合法输入：schema refine 拒绝 NUL、绝对路径、URL scheme、驱动器前缀、`..` 段（输入过滤，不是包含保证）。
2. 真实包含：`root=realpath(允许根)`；`target=resolve(root,candidate)`；`relative(root,target)` 非空、不以 `..` 开头、非绝对；存在时 `realpath` 复验未逃逸；不存在时检查最近存在祖先。
3. **拒绝而非静默改写**：`path.basename` 截断合法嵌套路径不是可接受的唯一缓解；失败必须 fail-closed 并给出路径诊断。
4. 边界分类：内容根、`public/`、dist、cache/临时目录各自独立；禁止任意 `root + 用户输入` 拼接。
5. 符号链接：内容目录不以 symlink 为契约前提；构建期校验为诊断候选；scanner 遇 symlink 视为 INCOMPLETE。
6. 附件 copy（若实施）：只复制条目内非图片附件；跳过 protected；目标路径必须 containment；同名碰撞 fatal。

## 5. 加密契约

1. **威胁声明**：静态加密防「随手查看」，不防仓库读者、构建者、部署者、平台运营者；不得写作源码隐私或访问控制。
2. **Nonce**：禁止以 (slug, password) 直接派生固定 IV。采用内容绑定 IV：`IV = HMAC(pw, "iv:"+slug+":"+sha256(html))[:12]`；同文重建 byte-identical，异文 IV 变化；帧格式不变。
3. **确定性豁免**：加密产物列入显式豁免清单（页面路径、算法、IV 派生输入摘要）；公开产物仍按 R6 全局确定性门验收。**密码学安全优先于逐字节确定性**。
4. **缓存**：cacheKey 必须包含加密状态与内容摘要；缓存中的页面副本只能是密文；恢复不得跳过重新加密判定。
5. **客户端**：口令仅存当前 tab 的 `sessionStorage`（或更短生命周期）；切页清理解密 DOM；前进/后退不重放；不影响其他 slug。
6. **历史产物**：删除/改名/公开→受保护转换后，旧明文产物必须从 dist、pagefind 分片与部署快照中消失；增量构建必须验证该转换（当前 NOT_VERIFIED）。

## 6. 配置与密钥

1. `suntory.yaml` 可提交、可审阅、**不含 secret**；YAML 解析拒绝别名爆炸、自定义 tag、多文档（解析硬化）。
2. 客户端投影 default-deny 白名单；**取消不必要的 server virtual module**（OD-01 建议 A）；若保留，必须配构建期守卫（import 即带具体原因失败）与正向允许用例。
3. 用户自有 secret 走 `astro:env`（client/server × public/secret 类型化）；主题只读构建期 env，不写入任何产物。
4. 未知配置键必须产生可行动诊断（文件+键路径）；不得静默剥离；安全相关错误不得降级为静默成功。
5. 日志、诊断、`inspect` 类命令输出必须脱敏；`.env.*` 被忽略（保留 `.env.example`）。

## 7. 供应链与分发

1. tarball 使用显式 `files` 白名单；默认排除 `src/`、模板全量、测试、内容。
2. 发布包**零生命周期脚本**（preinstall/prepare/postinstall）；仓库守卫留在 devDependencies 的脚本中。
3. 依赖分类：运行时 import 的进 `dependencies`；`astro`/渲染器进 `peerDependencies`；`sharp`、`@astrojs/check` 进 optional peer 并在文档写明缺省行为。
4. `engines.node` 与文档一致；`packageManager` 不写死消费者。
5. 第三方运行时资产：版本 pin + SRI 或自托管；不得以 `latest` 运行。
6. 发布需记录 tarball 摘要与 provenance（npm provenance/trusted publishing 为候选）；lockfile 变更需说明。

## 8. 运行时

1. 导航方案无关的安全契约：根状态重放只含表现层；解密态、口令、正文不得进入重放、缓存或 history。
2. 预取排除 protected/unlisted；请求预算有上限。
3. 第三方脚本（评论/统计）懒加载、可选、可关闭；关闭时零请求零 DOM。
4. 事件桥（Swup↔astro:*）不得把内容字符串注入 `innerHTML`/`eval`；桥有退役条件。

## 9. 验收

以 `docs/evidence/2026-11-30-r11/shared-poc-security-gates.md` 为准（G-P11-01…53）：scanner 非空转、必测产物、覆盖口径、状态转换、多 locale/base、R3 秘密边界负/正向、tarball、双包管理器、缓存损坏、工作目录纪律。

## 10. 非目标

- 不新增安全框架、不引入服务端访问控制、不做内容加密之外的隐私承诺。
- 不修改 R1–R10 冻结契约；不与统一 SPEC 竞争。
- 不批准 Gate B、不实施产品修复、不发布、不合并。
