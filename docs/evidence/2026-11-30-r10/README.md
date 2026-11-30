# R10 Evidence Index — 2026-11-30

Issue #15 / R10（Frontend Architecture & Runtime Experience）。本目录只含 R10 独占证据；共享矩阵与冻结 Brief 未改动。

## 通道

1. **静态源码审计（VERIFIED_STATIC）**
   - `static-audit-suntory.md` — **旧树（prior-art）`923da07e`**（Shirone 血统；RH-26 后不作产品级结论）：Swup 集成/选项/插件/钩子、islands、localStorage/事件、监听器与泄漏候选、Pagefind、主题/语言/导航状态、motion、focus/a11y、payload、历史 finding 复核。
   - canonical 产品基线 `9df2a1a`（Firefly 血统）静态事实：`static-audit-firefly-stage2.md`（Firefly 5de25c40 与 Stage 2 逐行等价，9df2a1a 为后代）+ 报告 §2.2（六容器配置、scripts-plugin、astro:\* 垫片、守卫清单、a11y 缺口）。
   - `static-audit-firefly-stage2.md` — Firefly `5de25c40` 与 Stage 2 `1585aabf`：同维度对照 + Stage 2 delta（Swup 架构相同，媒体资源被裁切导致播放器默认 404）。
   - `native-capability-web-research.md` — Astro latest stable 7.4.13 / `<ClientRouter />`、原生跨文档 VT 浏览器矩阵、Swup 4.10.0、Pagefind 1.6.0、WCAG 2.2，全部带 URL/版本/日期。
   - 输入：`docs/evidence/2026-11-29-g3-cross-audit/ACCEPTANCE-matrix-v2.md`（Matrix v2 Owner Acceptance，第 4 轮 PASS）、`v2/G3-Matrix-v2.md`（82 行 Feature ID）。

2. **隔离 PoC（VERIFIED_RUNTIME / INFERRED）**
   - `poc/README.md` — 环境、端口、夹具、补丁、复现命令、设备模拟、未覆盖清单。
   - `poc/patches/*.patch` — 3 个变体相对 `923da07e` 的完整 patch。
   - `poc/scripts/*.mjs` — Playwright/CDP 脚本；`poc/results/*.json` — 原始数值。
   - 旧树 A–D 关键数值（prior-art）：首载 61 请求 / JS 580–594KB；A 导航 HTML 双取、document 监听器 8 循环 62→94；B 监听器基本稳定但 `<html>` dataset 守卫在 swap 后失效（post 循环 click 9→17）；MPA/VT 监听器零增长；原生 VT forward/back 均触发、reduced-motion 下不触发；四方案 axe 0 违规、无 JS 可读、Pagefind 19 结果；4× CPU 导航 median A/B 580/575ms vs C/D 912/1114ms。
   - **canonical `9df2a1a` closeout 复测（产品基线）**：首载 55 请求 / HTML 370KB / JS 439KB；hover+click `/archive/` HTML 只取 1 次（双取不复现；hover 预取 21 请求/6.78MB）；document 监听器 8 循环 post↔archive 73→249、home↔archive 76→268（CDP 归因 5 个无守卫内联脚本）；列表返回滚动 0px；axe color-contrast 92/114 节点；4× CPU 导航 in-page ≈1178ms；主题/无 JS/键盘焦点通过。原始数据：`poc/results/results-canonical-*.json`，方法：`poc/README.md`「Canonical closeout rerun」。

3. **报告**：`docs/analysis/2026-11-30-r10-research.md`。

## 验证等级

- `VERIFIED_STATIC` — 读源码/规范/registry/release 得到。
- `VERIFIED_RUNTIME` — 本地构建浏览器实测得到（均使用临时目录/独立端口/独立 context）。
- `INFERRED` — 基于静态+实测的机制归因，未直接观测。
- `NOT_VERIFIED` — 未能验证（Safari/WebKit、Firefox 引擎、真机、SR 实操、加密/评论/播放器开启态、Lighthouse、可压缩传输字节的 gzip 实测）。

## 再生成命令

见 `poc/README.md`；所有脚本在对应变体 checkout 内运行（`node .r10-poc/<script>.mjs`）。
