# R4 PoC 快照（可独立复现）

本目录是 `research/r04` 归档的完整一次性 PoC 源码树（非生产）。仅凭本快照即可复现：

```bash
REP=$(mktemp -d)/r04-repro && mkdir -p "$REP" && cp -a ./. "$REP"/ && cd "$REP"
rm -f selfcheck-output.log posts.schema.json content-index.json validator-diagnostics-sample.json reproduction-output.log README.md
npm ci                # 安装期需 npm registry 访问；运行期工具零网络
npm run selfcheck     # 期望：SELF-CHECK PASSED（26/26 断言）
```

环境：node >=22.23.4（实测 v24.22.3）、npm 11.x。依赖精确 pin：astro 7.4.13 / ajv 8.20.0 / ajv-formats 3.0.1 / yaml 2.9.1。

lockfile 备注：本机 `npm install` 因 libc 选择性解析未在 lockfile 记录 `@img/sharp-linuxmusl-x64@0.35.6`，导致 `npm ci` EUSAGE（npm 11.19.1 已知行为）；快照 lockfile 已按官方 registry 元数据补齐该 optional 条目（glibc 主机不会安装它；本机镜像滞后故 resolved 指向 registry.npmjs.org）。

复现判据：26 条 PASS 行 + `determinism: fresh content-index.json byte-identical to archived copy` + `exit=0`。

冻结产物：`posts.schema.json`（`astro sync` 原生派生）、`content-index.json`（构建输出）、`validator-diagnostics-sample.json`（6 个无效 fixture 的诊断）、`selfcheck-output.log`（原目录运行）、`reproduction-output.log`（全新目录复现）。
