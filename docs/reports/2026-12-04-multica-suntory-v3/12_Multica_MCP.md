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

## 1. 部署与密钥

使用仓库 README 的 Cloudflare deploy button（部署到自己的 Cloudflare account/repo），或 Node.js 22+：clone adapter、npm install/test/build/test:runtime/test:mcp-runtime，按 README 验证 lockfile 与 live qualification；Wrangler login / secret put 后 npm run deploy。已有部署更新实际 connected repo，不重建 Worker 或覆盖密钥。四个必需 secret：

| Name | Purpose |
|---|---|
| MULTICA_PAT | 专用、可过期 upstream PAT |
| MULTICA_WORKSPACE_ID | 允许的 workspace UUID 或 slug（README v0.3.1 文档；早期 slug 不可用不代表当前已实证） |
| MULTICA_PROJECT_ID | 唯一允许 project UUID |
| MCP_ACCESS_TOKEN | 独立 64 hex 字符 random bearer；openssl rand -hex 32 |

不要提交、打印或在参数历史中暴露真实密钥。固定 HTTPS Worker origin；使用 secret manager；client 不持 upstream PAT。GET-only allowlist、fixed upstream HTTPS/no redirects、12s timeout、512 KiB cap、issue membership 双检查；PAT 可能有账号级权限，检查非原子且 project move 存在竞态；任意评论敏感数据无法完全脱敏。公开报告只放占位符。

## 2. REST / MCP

```sh
# GATEWAY_URL and MCP_ACCESS_TOKEN set privately
curl -fsS -H "Authorization: Bearer $MCP_ACCESS_TOKEN" "$GATEWAY_URL/api/v1/projects"
curl -fsS -H "Authorization: Bearer $MCP_ACCESS_TOKEN" "$GATEWAY_URL/api/v1/issues?limit=20&fields=id,identifier,title,status"
curl -fsS -H "Authorization: Bearer $MCP_ACCESS_TOKEN" "$GATEWAY_URL/api/v1/diagnostics?probe=upstream"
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
ref=$(curl -fsS -H "Authorization: Bearer $MCP_ACCESS_TOKEN" "$GATEWAY_URL/api/v1/issues?view=full&format=md&delivery=reference" | jq -er '.resource.url')
curl -fsS -H "Authorization: Bearer $MCP_ACCESS_TOKEN" "$GATEWAY_URL$ref"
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
- Worker ENABLE_OAUTH=true（完成配置后）、OAUTH_RESOURCE 精确 URL、OAUTH_ISSUER issuer discovery（尾斜杠精确）、OAUTH_JWKS_URL 同 HTTPS origin、OAUTH_SUBJECT exact user_id secret。Gateway 校验 issuer/audience/signature/subject/time/read scope，未独立 pin client ID，故 Auth0 grant 重要。
- ChatGPT 添加 /mcp/oauth，OAuth static client ID/public，授权登录、选择插件。验证 discovery /.well-known/oauth-protected-resource/mcp/oauth；未认证 POST 应 401 + challenge。401/403 分别检查 audience/issuer/JWKS/subject/expiry 和 scope。实际 refresh/revocation 行为须另测，JWT 可能至过期有效。

官方参照：[OpenAI connection requirements](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)、[Cloudflare deployment](https://developers.cloudflare.com/workers/platform/deploy-buttons/)、[MCP specification](https://modelcontextprotocol.io/)、[Auth0 docs](https://auth0.com/docs)。真实 client/tenant/credential 不纳入公开报告。

## 4. 故障历史与操作规范

早期 v0.2.x：503 service_not_configured（credential format）、configured=false、upstream probe account/projects PASS 后出现 502 project/snapshot，随后修复；历史 UUID 可用，不能据早期状态宣称当前 slug 实测。当前 README 0.3.1 diagnostics 默认只检查本地配置；?probe=upstream 最多两个 GET 检查 account/projects；VALID_FORMAT 不证明 access。401 wrong bearer、503 config、403 origin、upstream HTTP/transport/timeout/JSON 分类；不打印 raw response。scope mismatch/unknown shape fail-closed。

实际使用：先 list_issues compact 查询，针对关键 issue 取 full comments/runs/usage，交叉 GitHub PR exact SHA；结果有 observed_at，不能当实时 push 或写入成功证明。12-04 06:27 UTC 实读 44 项及 THEB-38 usage；这是 live read 能力证据，不证明全部分页、规则 inventory、写入或推送。报告阶段只读。未来写入/订阅须另立安全设计：真正 native support、permission、idempotency、审计、event delivery、HOLD/approval，不在当前实现范围。
