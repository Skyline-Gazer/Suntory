---
name: comment-setup
description: 选择并接入评论系统（Twikoo/Waline/Artalk/Giscus/Disqus）
---

# 评论系统接入

适用：选择评论后端、填接入参数、开关文章级评论。权威文档：`docs/features.md` §评论、`docs/configuration.md`。

## 步骤

1. 读 `src/config/commentConfig.ts`：`type` ∈ `twikoo | waline | artalk | giscus | disqus | none`。
2. 填对应后端参数（server URL / repo /ClientId 等，见配置内注释）。
3. 对应组件在 `src/components/comment/`；无需改组件代码。
4. 单篇文章关闭：frontmatter `comment: false`。
5. 不想暴露的部署密钥放后端侧，不进本仓库（`rules/safety.md`）。

## 验证

```bash
pnpm build && pnpm preview   # 文章页目测评论区加载；type: none 时确认无第三方脚本请求
```
