# R5 执行检查点（Closeout Correction 后；上下文压缩后重读）

## 状态：研究 + D1–D8 修正完成，待 Owner 合同/范围裁决（STOP）

- 规范 worktree：`/home/ian/workspace/Suntory-research/r05`；分支 `research/r05`；远端 `canonical` → Skyline-Gazer/Suntory；冻结 base `a1732e98`；冻结产品基线 `9df2a1a`（经 D1 复核 = canonical 当前 main）。
- 首次交付 commit `2229df6d8fb7a5cf77c07409f23a34595fa94ded`；本次 closeout 在其上追加提交。
- Gate A（D8）：Owner Acceptance 存在，issue #3 评论 7267208979 @ 2026-11-30T02:40:17Z。

## Closeout 关键事实

1. D1：`923da07e` = 历史 markd3ng（Shirone 血统）谱系，非 canonical main；“main 回归”判定已撤回；9df2a1a 在全新隔离目录重建验证：canonical query 剥离、robots Disallow、无 term 路由、archive 单页、sitemap 32 URL 全部成立。
2. D2–D5/D7：`closeout/poc-astro-v2`（pinned lockfile，完整源码）断言 35 PASS / 0 FAIL；identity≠slug≠label、locale 三路严格隔离、NFC/NFD、碰撞非零失败、alias base-aware、query redirect 不覆盖 archive。
3. D6：R2/R8/R11 五项契约冲突已登记（R2 不强制 i18n 配置；R8 serialize 用真实翻译图；robots 不得宣称无渲染影响；加密资格归 R11；分页 hreflang 基于真实等价）。
4. D5：Hugo 5 轮碰撞输出 `closeout/hugo-collision-5rounds.txt`（观测 5 次、切换 1 次）；SHA256SUMS 已生成（236 文件）。
5. RECONSTRUCTED：astro/hugo/seo 三份 docs 证据已标头说明来源/重建/核验方法。
6. NOT_VERIFIED：宿主 HTTP 301（归 R9）；真实引擎抓取（无部署）；`translationKey` 对 Hugo term（未文档化）。

## 复现

```
cd <worktree>/docs/evidence/2026-11-30-r05/closeout
bash run-all.sh <work-root-with-poc-dirs>   # 35 PASS / 0 FAIL，失败非零
sha256sum -c SHA256SUMS                     # 在 evidence/2026-11-30-r05 目录内
```
