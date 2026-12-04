# 10 — Product Recovery Roadmap：最小可行 Suntory 产品交付恢复计划

本分册完成 **Audit K**，完全站在 **Suntory 真实产品交付（`suntory-theme`）** 视角重新排定优先级。原则：**绝不再造一套新的大规模治理体系作为产品开发前置；以最短、最稳、可逆的路径在 1 个工作日内恢复 W1 真实编码。**

---

## 一、全量工作项重新分类矩阵

| 分类 | 具体工作项 | 理由 |
| :--- | :--- | :--- |
| **1. 必须 Owner 裁决（解除 HOLD）** | `OD-AUDIT-01`（停 `THEB-46..48`/关 PR #45）、`OD-AUDIT-02`（批准 N7 等价勘误替换 LOCKFIX）、`OD-AUDIT-03`（确认最小 N5 Tier-2 路线） | 涉及已冻结授权边界与硬前置替换，必须 Owner 于 `#15` 显式签发 |
| **2. 必须立即处理（Critical Path，≤ 2 小时）** | ① 结束 5 个僵尸 `astro dev` 进程并恢复 `<TMPDIR>` 配额；② 升级 `BLK-07 L3a` Ruleset（PR + CI + `required_review_thread_resolution`）与 `L3b`（禁强推）；③ 提交 1 页 N7 Equivalence Erratum 退役 `checkpoint.mjs`/`koffi`；④ 补齐 `Sol Reviewer` 的 `omp-strict.yml` 或验真 `Codex (DevBox)` 直连路线（≤10 分钟） | 全部为真实阻塞 W1 启动与干净复测的最小确定性前提，零复杂开发 |
| **3. 可以与产品开发并行** | ① 清理 `<WORKSPACE_ROOT>` 中 ~17.8 GB 历史 worktree/逃逸目录与收紧 Multica GC TTL；② 拆分 DevBox 非 Admin Fine-grained PAT（`BLK-10` 长期治理）；③ 收口 `THEB-28/35/37` 看板状态；④ 在仓库内补充 30 行只读 PR Review Thread 门禁脚本 | 改善长期卫生与安全纵深，但不应阻塞 W1 第一个模块开工 |
| **4. 移出关键路径 / 延期** | ① `agy` `exit status 2` 隔离根因调查与上游 `#12002`/`#12015` 贡献；② Multica Squad `direct` handoff 与 7 套 pstack Multica Skill 导入；③ 通用编排可靠性研究（`#41`）；④ Agent 角色资格 Benchmark 套件（`#31`）；⑤ `Multica-MCP#4` OAuth/Lockfile 安全加固（独立仓库 `DEFERRED / TODO`）；⑥ UI/UX 专家子代理与 macOS GUI E2E | 均与 W1–W3 核心产品代码零耦合，严禁再反噬产品进度 |
| **5. 简化** | ① V3 角色模型简化为 **Builder + Independent Reviewer + Owner（合并者）**；② Acceptance Deck 简化为放在受保护测试目录/CI 的真实单测与负向安全测试；③ Recovery 规则简化为“同根因 2 次失败即停写 1 页 RCA，单 PR 最多 3 轮修复” | 保留全部安全与质量红线，砍掉 70%+ 仪式成本 |
| **6. 删除 / 废弃** | ① `THEB-38` / `THEB-48` 对本地共享可变 JSON 文件锁（`checkpoint.mjs` + `koffi` `flock(2)`）的修复链路；② 候选自授权的 `verify-head-n7.mjs`；③ Vol 17 独立常驻/事件驱动 `PR Review Steward` 角色及自建 GitHub Webhook Bridge | 自造复杂度、负 ROI、且平台原生不支持 |

---

## 二、最短产品恢复关键路径（Critical Path）

```mermaid
flowchart LR
    P0["Phase 0 (<=2h)<br/>Owner 批准 OD-01..03<br/>清 `<TMPDIR>` + 升 L3a Ruleset<br/>发 N7 勘误 + 验 N5 路线"] --> P1A["Phase 1A (W1 首批, WIP<=2)<br/>THEB-39 Config/Sec<br/>THEB-40 Tax/URN"]
    P1A --> P1B["Phase 1B (W1 第二批, WIP<=2)<br/>THEB-41 Surfaces/Feeds<br/>THEB-42 Pagefind<br/>THEB-43 Attachments"]
    P1B --> P2["Phase 2 (W2-W3)<br/>THEB-44 集成 poc.7/poc.8<br/>THEB-45 Q-PKG 资格"]
    P2 --> P3["Owner L3 冻结 poc.7 摘要<br/>进入 W4 验证"]
```

### Phase 0：解阻与最小确定性护栏（耗时 ≤ 2 小时，零新架构工程）
- **最小必要实施资产（仅 4 件，总计 < 150 行变更）**：
  1. **GH `#15` Owner 恢复与勘误指令**：停 `THEB-46..48`、关 PR #45、批准 N7 等价勘误、释放 `THEB-39..43`；
  2. **GitHub Ruleset 配置更新**：`BLK-07 L3a` 增加 `pull_request`（`required_review_thread_resolution: true`）+ 必需 CI；`L3b` 增加 `non_fast_forward`；
  3. **30 行只读脚本 `scripts/check-pr-ready.mjs`**：通过 `gh api graphql` 检查目标 PR 的 `headRefOid`、所有未解决 `reviewThreads`（必须为 0）、全部 `check_runs`（必须无 failure）；
  4. **环境卫生一键恢复**：结束 `theb-9` 5 个僵尸 `astro dev` 进程、恢复 `<TMPDIR>` 可用空间、确认 N5 Tier-2 可归因直连路线（1 次 ≤10m 实测）。
- **Phase 0 验收标准**：
  - 负控测试证实：使用当前 DevBox 凭据尝试直接 `git push` 到受保护 `r2/*` 规范分支被 GitHub 服务端拒绝；
  - `<TMPDIR>` 可正常完成 `git clone` 与 `pnpm test` 无 `EDQUOT`；
  - `THEB-39..43` 依赖已安全指向已验收的 N7 勘误，无任何残余对 `THEB-38`/`THEB-48` 的阻塞。

### Phase 1：W1 五个真实产品包交付（目标 2–4 个工作日）
- **基线锁定**：严格基于 `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`（遵守 `BLK-01=A`，不嫁接 `dev`）。
- **执行节拍（WIP ≤ 2，Review First）**：
  - **第一批（2 并行）**：`THEB-39`（Config 诊断/安全默认，`OUT-0488`）+ `THEB-40`（Taxonomy Registry + 统一 Feed URN `BLK-02=A`）；
  - **第二批（2–3 滚动，等第一批至少 1 个合并后再启）**：`THEB-41`（公开面资格矩阵/Feeds/llms）、`THEB-42`（Pagefind 多语言/CJK）、`THEB-43`（Attachment `realpath` 严格包含）。
- **每包极简交付闭环（仅 4 步）**：
  1. Builder 在独立分支 `attempt/<wp>/e1-<id>` 上实现代码 + 补齐对应 `*-selftest.mjs`（含安全/边界负例），仅在 `$PWD/.scratch` 下做临时构建，推送并开 PR；
  2. 等待 CI 与 Review Bot（Sourcery/Devin）完成（短静默窗口 3–5 分钟）；
  3. Independent Reviewer 在干净检出复跑全部 selftest、核查全量 Bot 线程（运行 `check-pr-ready.mjs`），在 PR 上发布精确到 `headRefOid` 的独立 Review 结论并逐条核销线程；
  4. Owner 复核独立结论与全绿检查后执行 PR Merge（完成规范晋升）。
- **强制路径与进程卫生约束**：所有 W1 脚本必须使用相对 `$PWD/.scratch`、禁止写入 `<WORKSPACE_ROOT>/*` 或 `<TMPDIR>/*`、任何子服务必须带 PGID 退出清理。

### Phase 2：W2–W3 候选集成与资格（目标 1–2 个工作日）
- 5/5 W1 PR 全部独立验收并晋升后，由单一执行者集成生成 `poc.7` / `poc.8`（`THEB-44`）并运行 npm + pnpm 外部消费者 `Q-PKG` 资格套件（`THEB-45`），产出精确 SHA-256 摘要交 Owner 执行 `L3` 冻结。

---

## 三、失败退出条件与硬止损条件（Stop-Loss Criteria）

为彻底防止重演 R1–R6 的沉没成本螺旋，设定三条**无条件触发的硬止损线**：

1. **单 PR 返工止损**：同一 PR 针对同一根因修复 **2 次**未通过 → 强制停修，输出 1 页前提反证 RCA；单 PR 累计技术返工达到 **3 轮** 仍未通过 → `TERMINAL_BLOCKED`，移交 Owner 裁决是否拆分或人工接管，**严禁第 4 轮自动盲修**。
2. **Multica 编排 48 小时硬止损（核心止损）**：自 Phase 0 完成启动 W1 起 **48 小时自然时间内**，若通过 Multica 编排未能实现 **≥ 2 个 W1 产品 PR 独立验收并合并**，或再次发生重复派发/交接停滞 > 2 小时/忽略 Bot 评论误验收 —— **立即停止使用 Multica 自动编排 Suntory**，全面切换至 **Option D（Owner 人工协调 + 单一受控本机 Coding Agent + 独立 Reviewer + GitHub PR）** 直至交付完 W1–W3。
3. **禁止“V4 立项”硬约束**：在 Suntory 完成 W1–W3 交付并产出可运行的 `poc.7` 消费者包之前，**严格禁止启动任何“V4 编排架构设计”或新治理基础设施研发**。一切编排能力演进必须排在真实产品里程碑之后。
