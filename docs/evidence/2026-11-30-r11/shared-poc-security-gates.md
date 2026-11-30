# Shared PoC Security Gates（P11 最终版）

适用对象：后续 Shared PoC、Integrated Content Contract 验收、#7 工程质量门禁、#8 发布门禁。原则：**fail-closed**；错误不得降级为 warning；不得缩小扫描范围、删除失败夹具或跳过必测面来取得 PASS。所有 PoC 必须在**新建、私有、受控**目录（`mktemp -d`）执行；不得对调用者提供的目录做递归删除；所有命令失败必须传播。

## 1. 截图 / 证据完整性

| 门 | 内容 | 通过条件 |
| --- | --- | --- |
| G-P11-01 | 证据可校验 | 每个证据目录有 `SHA256SUMS`；`sha256sum -c` 全 OK；记录生成命令与工具版本 |
| G-P11-02 | 证据不自证 | 报告中的运行时断言必须能由证据文件复核；不得以「测试脚本自检」代替扫描 |

## 2. Scanner v2 门禁（已实现，见 `scan-leaks-v2.mjs` / `scan-gates.test.mjs`）

| 门 | 内容 | 通过条件 |
| --- | --- | --- |
| G-P11-10 | 退出码语义 | `0=PASS`、`1=FAIL`、`2=INCOMPLETE`、`3=BASELINE`；语义不变 |
| G-P11-11 | 非空转 | dist 不存在/不可读、0 文件、0 文本 → **2**（不得 0） |
| G-P11-12 | 必测产物 | `required_files` 缺失 → **1** 并点名缺失项 |
| G-P11-13 | 覆盖口径 | 文本/解包/二进制计数/读取失败/解包失败全部计入 `coverage.accounted_files`；二进制仅计数并标 NOT_VERIFIED |
| G-P11-14 | 符号链接 | dist 内出现 symlink → **2**（除非 spec 显式 `allow_symlinks`） |
| G-P11-15 | 正向标记 | `must_appear` 标记缺失 → **1**（防止标记名漂移导致假 CLEAN） |
| G-P11-16 | 负向自测 | 每个门有独立负向夹具（空目录、全二进制、缺文件、坏 gzip、不可读、越界命中），预期失败原因明确 |
| G-P11-17 | CLI 回归 | `node scan-leaks-v2.mjs …` 必须真实执行并返回语义退出码（P11 修复：入口按 `import.meta.url` 判定） |

当前实测：自检 9 项 + 门禁 6 项 = **15/15 PASS**；固定构建 baseline=`3`、acceptance=`1`（SEC-R11-01 未修），`missing_required=0`、`vacuous=false`。

## 3. 内容面门禁

| 门 | 内容 | 通过条件 |
| --- | --- | --- |
| G-P11-20 | 受保护正文零泄漏 | 在 HTML/列表/feed/llms/镜像/索引/OG 描述中零出现正文标记；每状态独立标记 |
| G-P11-21 | 受保护元数据 | 按 OD-02 裁决逐项断言（标题/日期/标签/封面/摘要） |
| G-P11-22 | 资源边界 | 受保护附件、相册 manifest、封面按裁决断言；不得把「HTML 密文」当作资源机密 |
| G-P11-23 | 状态转换 | public→protected、protected→public、删除、改名：全量与增量构建后旧明文产物必须消失（`dist` 与 pagefind 分片） |
| G-P11-24 | 多 locale + base | `base=/blog/` 下每个 locale 的 sitemap/feed/llms/镜像/搜索隔离；跨 locale 查询零命中 |
| G-P11-25 | 二进制与图片 | OG PNG 视觉文本要么 OCR 断言，要么显式 NOT_VERIFIED；不得宣称整体 CLEAN |

## 4. 配置与密钥门禁

| 门 | 内容 | 通过条件 |
| --- | --- | --- |
| G-P11-30 | R3 秘密边界负向测试 | 故意从页面 import 主题 server-only 模块 → 构建必须**以具体原因失败**；任意构建失败不算通过 |
| G-P11-31 | R3 正向测试 | 合法消费者路径（client 投影、`astro:env`）构建成功且值正确 |
| G-P11-32 | 输出/诊断扫描 | 合成 secret 在 dist（HTML/JS/JSON/feed/llms/sourcemap）、构建日志、错误信息中零出现 |
| G-P11-33 | 配置解析 | YAML 别名/多文档/自定义 tag 被拒绝；未知键诊断含文件+键路径；密码类值永不回显 |

## 5. 打包与消费者门禁

| 门 | 内容 | 通过条件 |
| --- | --- | --- |
| G-P11-40 | tarball 白名单 | `npm pack --dry-run` 文件集 == 白名单；无 `src/`/template 全量、无 lifecycle 脚本 |
| G-P11-41 | 双管理器 | npm 与 pnpm 干净安装、build、check、preview 全部成功；engines 与文档一致 |
| G-P11-42 | 升级/回滚 | 0.1.x→0.1.y→回滚；用户内容/配置哈希不变；force 路径有备份 |
| G-P11-43 | 真实消费者 | 仅在真实 `suntory-theme` 发布后执行；在那之前 target packed consumer 保持 NOT_VERIFIED（不得用 Shirone 模拟包替代） |

## 6. 运行时与缓存门禁

| 门 | 内容 | 通过条件 |
| --- | --- | --- |
| G-P11-50 | 解密态不残留 | 解密后导航离开：DOM 无解密正文、`sessionStorage` 无口令、前进/后退不重放 |
| G-P11-51 | 预取边界 | protected/unlisted 不在预取图中；请求预算有上限 |
| G-P11-52 | 缓存生命周期 | 缺失→冷构建；版本/config/lockfile 不符→冷构建；损坏注入（截断/半写/并发）→失败或恢复，不得静默产出错误页面 |
| G-P11-53 | 构建日志 | 失败路径日志含路径与原因，不含 secret/口令/正文 |

## 7. 工作目录与命令纪律（针对 R1 `run-all.sh` 已知问题）

- 禁止任意 `WORKDIR` 参数；禁止在验证包含性之前 `mkdir`；禁止对调用者目录 `rm -rf`。
- 每个 PoC 用 `mktemp -d` 自建目录并登记归属；结束只删自己创建的目录。
- 所有 `cd`、`cp`、`grep`、`curl` 的失败必须传播（`set -euo pipefail` 或显式检查），不得把「读取失败」当成「不存在」。
- 测试夹具在断言前必须 `test -f`；缺失即 INCOMPLETE。
