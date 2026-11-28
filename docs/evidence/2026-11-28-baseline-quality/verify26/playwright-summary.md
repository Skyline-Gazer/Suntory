# Playwright — Node 26.13.0 + Chrome 158.0.8127.88

`pnpm exec playwright test` in `/home/ian/workspace/Suntory-verify-26` (detached `923da07`, `node_modules` 已安装, `dist` 已构建)。

| 指标 | 值 |
| --- | --- |
| 收集 | 517 tests (1 worker) |
| 执行 | 513 |
| 通过 `✓` | 452 |
| 失败 `✘` | 12 |
| 跳过 `-` | 49 |
| 终止 | `SIGTERM`：作业 60 分钟上限；末 4 个用例（`waline.spec.ts` / `layout-stability.spec.ts` 尾部）未执行 |
| 退出码 | 无（被杀），`ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL` |

12 个失败全部是 `tests/site/visual.spec.ts:112`（首页 / 首页-网格 / 归档 / 动态 / 关于 / 文章页 × light+dark）：
干净 worktree 没有本地基线（`tests/site/__screenshots__` 被 `.gitignore` 忽略），Playwright 首次运行写出基线并把该用例判失败。

基线生成后单独重跑 `tests/site/visual.spec.ts`（`playwright-visual.log`）：**10 passed / 2 failed (2.0m)**，仍失败的是 `文章页` light+dark：

```
Error: expect(page).toHaveScreenshot(expected) failed
Timeout: 5000ms  Timeout 5000ms exceeded.
  - waiting for fonts to load...
  - fonts loaded
  - Timeout 5000ms exceeded.
```

即整页截图在 5 s 内无法稳定（不是像素差异超限），`maxDiffPixelRatio: 0.01` 从未参与比较。结论：视觉门禁即使补上基线，文章页也会随机超时——测试装置缺陷，不是产品回归（发现 71）。
