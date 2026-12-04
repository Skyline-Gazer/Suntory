# 12 — Multica-MCP：只读控制面、部署、认证与操作手册

独立社区项目 [Skyline-Gazer/Multica-MCP](https://github.com/Skyline-Gazer/Multica-MCP)，读取 README（blob ff350e8dbbbf2e55cb94548bc5b4c97eb6666f5b）与 [Auth0/ChatGPT runbook](https://github.com/Skyline-Gazer/Multica-MCP/blob/main/docs/chatgpt-integration.md)；当前 README experimental v0.3.1。不是官方 Multica 服务。用户曾计划 KV/Markdown，但**当前实现 stateless fresh reads，不使用 KV/D1/R2/DO**。适合可信 single-user 部署；不宣称多租户安全认证。

```mermaid
flowchart LR
 A[ChatGPT / other MCP client] -->|Streamable HTTP| W[Cloudflare Worker]
 S[REST scripts] -->|Bearer GET| W
 O[External OAuth Auth0] -->|access token| A
 W -->|validate JWT or bearer / scoped GET| M[Multica Cloud API]
 M --> H[Existing daemons and runtimes]
```

原生 CLI/API 已够用的 client 优先直连；网关为 MCP 兼容、独立 downstream token、project scoping、短响应与引用交付。Worker 使用独立 upstream PAT，不将 OAuth token 转发 upstream。不负责 scheduler、模型调用、写入、状态事件订阅。

**范围裁决（2026-12-04）：** OAuth 客户端隔离与可复现部署加固已转入 [Multica-MCP #4 — DEFERRED / TODO](https://github.com/Skyline-Gazer/Multica-MCP/issues/4)。属于独立适配器项目，不是 Suntory V3 本轮审核、试点或产品交付的新硬前置。风险仍开放，以下限制只约束适配器自身的部署与资格，不授权修改现有连接。

## 1. 部署与密钥

**部署安全限制（PR #44 审查补充，未修复适配器代码）：** 适配器固定 commit `b48e560ac921f37d2a62cac0ef287bd4a34e34ff` 的 README 将 committed dependency lockfile 列为未完成，Git tree 未见锁文件。因此现有 deploy button / mutable main / npm install 仅作历史或无真实凭据的开发说明，不作为可信生产部署流程。新部署或更新前，先在适配器独立仓库审查并固定不可变源码 commit，生成并审核、提交 lockfile，验证依赖来源及 integrity；在干净环境用 `npm ci` 强制锁文件，运行 package.json 中的 test/build/test:runtime/test:mcp-runtime，确认实际部署对应已审查 SHA 与构建产物。只有这些前置满足后才允许配置真实 secret 和发布；缺锁文件、完整性或来源不明则停止。现有部署不重建或覆盖密钥；本报告不授权新部署。四个必需 secret：

| Name | Purpose |
|---|---|
| MULTICA_PAT | 专用、可过期 upstream PAT |
| MULTICA_WORKSPACE_ID | 允许的 workspace UUID 或 slug（README v0.3.1 文档；早期 slug 不可用不代表当前已实证） |
| MULTICA_PROJECT_ID | 唯一允许 project UUID |
| MCP_ACCESS_TOKEN | 独立 64 hex 字符 random bearer；openssl rand -hex 32 |

不要提交、打印或在参数历史中暴露真实密钥。固定 HTTPS Worker origin；使用 secret manager；client 不持 upstream PAT。GET-only allowlist、fixed upstream HTTPS/no redirects、12s timeout、512 KiB cap、issue membership 双检查；PAT 可能有账号级权限，检查非原子且 project move 存在竞态；任意评论敏感数据无法完全脱敏。公开报告只放占位符。

## 2. REST / MCP

以下示例仅适用于已核验的固定 HTTPS Worker origin 与私下读取的 64 hex bearer；关闭 shell tracing，不导出 token 给子进程。通过 shell builtin 与 stdin 提供 curl 配置，不在 curl argv 中展开 bearer。不能防御同一用户或已受控宿主机；不要在共享或不可信环境使用。

```sh
set +x
# GATEWAY_URL is the verified fixed HTTPS origin.
# Read MCP_ACCESS_TOKEN privately into a non-exported shell variable.
gateway_get() {
  case "$MCP_ACCESS_TOKEN" in
    ''|*[!0123456789abcdefABCDEF]*) return 2 ;;
  esac
  [ "${#MCP_ACCESS_TOKEN}" -eq 64 ] || return 2
  printf 'header = "Authorization: Bearer %s"\n' "$MCP_ACCESS_TOKEN" |
    (unset MCP_ACCESS_TOKEN; curl -q --config - --proto '=https' -fsS "$GATEWAY_URL$1")
}
gateway_get '/api/v1/projects'
gateway_get '/api/v1/issues?limit=20&fields=id,identifier,title,status'
gateway_get '/api/v1/diagnostics?probe=upstream'
```

| GET route | MCP tool / purpose |
|---|---|
| /api/v1/projects | list_projects |
| /api/v1/issues | list_issues limit 1–50 offset 0–100000 |
| /api/v1/project-snapshot | REST page counts，非全局 |
| /api/v1/issues/{uuid} | get_issue |
| /api/v1/issues/{uuid}/comments | get_issue_comments |
| /api/v1/issues/{uuid}/runs | get_issue_runs |
| /api/v1/issues/{uuid}/usage | get_issue_usage |
| /api/v1/issues/{uuid}/active-task | get_active_task；空 [] 不证明无 queue/old writer |
| /api/v1/diagnostics | config / optional upstream probe；REST |
| /openapi.json | authenticated schema |
| signed relative resource | fetch_resource |

REST 默认 compact JSON；MCP legacy default full、某 OAuth client compact status；显式指定 view=compact/full、format=json/md/txt/tsv、delivery=inline/reference、compact allowlisted fields。full 与 fields 互斥；snapshot compact only；limit/offset 的上游分页完整性未认证。长评论用 full，不用截断摘要判 PASS。

```sh
ref=$(gateway_get '/api/v1/issues?view=full&format=md&delivery=reference' | jq -er '.resource.url') || exit 1
case "$ref" in
  /*) gateway_get "$ref" ;;
  *) exit 1 ;;
esac
```
reference issuance 不获取 upstream 数据，15 分钟签名、需同一 bearer、redeem 重跑查询，内容为新读而非持久快照，scope/credential 改变失效。文档中的 txt/TSV/Markdown 是显示格式，不是 lossless interchange；全量读取仍消耗上下文。未实测 token 节约比例。

MCP bearer 客户端示例（按实际 client schema）：
```json
{"mcpServers":{"multica":{"url":"https://your-worker.example/mcp","headers":{"Authorization":"Bearer YOUR_MCP_ACCESS_TOKEN"}}}}
```
Streamable HTTP。ENABLE_MCP=false 可关闭兼容 endpoint；其他客户端需要实际支持 header 和 transport。浏览器 Origin 请求拒绝，Inspector 用受控本地 proxy，不用匿名绕过。

## 3. Auth0 + ChatGPT OAuth

已在 12-02 单 Owner 初次连接成功，refresh/revoke/full reference 等尚待完整资格。以 [独立 runbook](https://github.com/Skyline-Gazer/Multica-MCP/blob/main/docs/chatgpt-integration.md) 为实际细节，UI 标签可能变动。
- 确认 ChatGPT actual Plugins/custom MCP server 支持 OAuth；不能用时不弱化认证。
- Auth0 dedicated API Identifier 精确为 Worker HTTPS origin + /mcp/oauth，RS256，scope multica:read；user delegated access per-app grant，client credentials denied。建议短 access token TTL（runbook 900s），offline/rotation 视需求与资格。
- Tenant resource compatibility profile 允许 RFC8707 resource，静态 Native/public client（本次 tested flow），Auth Code + PKCE S256、token endpoint auth none；不用公开 client secret。Native UI 可能隐藏字段，不凭空断言界面位置。DCR/CIMD 对该静态方案不需要；不影响其他应用。
- Auth0 创建/选定应用登录用户，确保 database connection enabled；真实 callback 使用 ChatGPT 显示 URI 或 OAuth redirect_uri，不使用猜测或 wildcard。
- Worker ENABLE_OAUTH=true（完成配置后）、OAUTH_RESOURCE 精确 URL、OAUTH_ISSUER issuer discovery（尾斜杠精确）、OAUTH_JWKS_URL 同 HTTPS origin、OAUTH_SUBJECT exact user_id secret。Gateway 校验 issuer/audience/signature/subject/time/read scope，但固定源码 src/oauth.js 实读确认未限制发起授权的客户端身份。**OPEN_SECURITY_FINDING：** 其他获同一用户及 API scope 授权的客户端可能被接受；subject/audience 不能替代 client allowlist。此限制未修复、未实测攻击或现有 tenant grant。不得扩展到其他客户端/多租户；在独立 Multica-MCP 安全修复中按实际 issuer token claim 语义验证允许的 client ID/authorized party（缺失/不匹配拒绝），对允许/不允许 client、同 subject/audience/scope 做正负测试；此前不得宣称具备客户端级隔离或完成新 OAuth 部署资格。现有连接须由 Owner 审查实际 Auth0 grants、令牌与暴露范围，必要时暂停/撤销，不由本报告擅自修改。
- ChatGPT 添加 /mcp/oauth，OAuth static client ID/public，授权登录、选择插件。验证 discovery /.well-known/oauth-protected-resource/mcp/oauth；未认证 POST 应 401 + challenge。401/403 分别检查 audience/issuer/JWKS/subject/expiry 和 scope。实际 refresh/revocation 行为须另测，JWT 可能至过期有效。

官方参照：[OpenAI connection requirements](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)、[Cloudflare deployment](https://developers.cloudflare.com/workers/platform/deploy-buttons/)、[MCP specification](https://modelcontextprotocol.io/)、[Auth0 docs](https://auth0.com/docs)。真实 client/tenant/credential 不纳入公开报告。

## 4. 故障历史与操作规范

早期 v0.2.x：503 service_not_configured（credential format）、configured=false、upstream probe account/projects PASS 后出现 502 project/snapshot，随后修复；历史 UUID 可用，不能据早期状态宣称当前 slug 实测。当前 README 0.3.1 diagnostics 默认只检查本地配置；?probe=upstream 最多两个 GET 检查 account/projects；VALID_FORMAT 不证明 access。401 wrong bearer、503 config、403 origin、upstream HTTP/transport/timeout/JSON 分类；不打印 raw response。scope mismatch/unknown shape fail-closed。

实际使用：先 list_issues compact 查询，针对关键 issue 取 full comments/runs/usage，交叉 GitHub PR exact SHA；结果有 observed_at，不能当实时 push 或写入成功证明。12-04 06:27 UTC 实读 44 项及 THEB-38 usage；这是 live read 能力证据，不证明全部分页、规则 inventory、写入或推送。报告阶段只读。未来写入/订阅须另立安全设计：真正 native support、permission、idempotency、审计、event delivery、HOLD/approval，不在当前实现范围。
