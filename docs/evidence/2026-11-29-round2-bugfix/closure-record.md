# Round 2 Bugfix 收口记录（Owner 批准 2026-11-29，有条件收口）

> 关联：`docs/analysis/2026-11-29-round2-final-report.md`（本记录同时驱动其勘误）、`ports/upstream-ports.md`、`engineering-tech-debt.md`。
> 约束：不启动 Round 3、不发布 Release、不打 Tag、不部署、不新增 Shirone 全量审计；本分支为工作文档分支（rules/project-rules.md §13）。

## 1. 基线差异核验

- 最终 main HEAD = `759853f8`；四门验证基线 = `443ab39f`。
- `git diff --stat 443ab39f..759853f8` = 单文件 `docs/content-separation/README.md`，+1/-1：为 `tests/content` 测试命令补充「本地运行须加 `--test-concurrency=1`（串行）」说明。
- 与 Owner 侧复核结论一致，无需重跑全量测试。

## 2. PR #30 / #37 / #38 审查证据与流程例外

GitHub 实测（markd3ng/Suntory，2026-11-29）：

| PR | 合并 SHA | reviewThreads | 正式 review 事件 | CodeRabbit 产物 | CI（merge commit） |
|----|----------|---------------|-------------------|------------------|---------------------|
| #30 docs 组 | `159c86d5` | **0** | 0 | Walkthrough 评论存在（ai-generated:v1 标记，~13.6K 字符），无行内 finding | 全绿 |
| #37 sitemap fail-fast | `2d22d327` | **0** | 0 | Walkthrough 评论存在（~11.8K 字符），无行内 finding | 全绿 |
| #38 test 命令文档 | `759853f8` | **0** | 0 | Walkthrough 评论存在（~10.5K 字符），无行内 finding | 全绿 |

**流程例外（如实记录，非通过记录）**：其余 PR 的 97 个 CodeRabbit 行内审查线程全部 resolved 已由 Owner 确认；但这三个 PR 未产生 CodeRabbit 行内审查/终局 review 结论，仅有 walkthrough 自动摘要，合并依据为 CI 全绿 + Owner 复核。Round 2 终局报告中「每个 PR 经 CI 全绿 + CodeRabbit 终局审查后合并」对上述三项已加例外勘误。三个 PR 各自评论区已补挂本证据评论。

## 3. 8 项暂缓发现映射（均为暂缓，非已修复）

canonical register 基座：`docs/audits/2026-11-28-baseline-quality-audit.md` 对应条目 + `outcomes/10–13.md` 的 DEFERRED 行（登记列已补指任务号）。映射到既有 Issue，未新建任务：

| F-ID | 内容 | 既有承接 |
|------|------|-----------|
| F-7 | permalink 分类原文入 URL（URL 契约） | **#3**（R2 Consolidate Content Schema Design） |
| F-15 | export 缺失 throw 契约（产品契约决策） | **#3**（R2） |
| F-53 | 可见性双词汇 `is-hidden`/`is-page-hidden` vs `hidden` | **#4**（R3 Review Assets, Data & Configuration） |
| F-64 | music 默认开启 + 每页 `client:load` | **#4**（R3，配置面） |
| F-91 | 正文/网格图无 srcset、demo 资产 10.98 MB（内容/资产管线策略） | **#4**（R3，资产面） |
| F-67 | 触控目标 40→44 px（AAA 增强，设计口径） | **#7**（R6 Produce SPEC, ADR & Research Report） |
| F-14 | npm `files` 白名单/包形态 | **#6**（R5 Evaluate Unified Content Architecture，outcomes/12 原注即「R5 #6 redesign」） |
| F-104 | Actions 固定 SHA/dependabot 治理（外部依赖策略） | canonical register（audit §5 工程门禁域 + `outcomes/13.md`）+ 技术债台账条目，待 Owner 产品决策；无既有开放 Issue 承接，按「不重复建任务」不新建 |

对应承接 Issue 已各挂一条映射评论（#3、#4、#6、#7）；#39–#50（Firefly）与本批无关，不受影响。

## 4. tests/content 并行竞态 → 工程技术债

登记为已知工程技术债（`engineering-tech-debt.md` TD-1）：`tests/content/*.test.ts` 以 glob 并行跑（默认口径）状态面互踩、结果不稳定；**有效口径 = 串行 `--test-concurrency=1`**（CI 固定口径，main `759853f8` 已在产品 README 明示）。本轮不修复、不扩大范围。

## 5. 上游移植统计对账（56 / 19 / 23 口径统一）

台账权威：`ports/upstream-ports.md`（与 Issue #15 2026-11-28 23:59 评论一致）。

- **移植 56 项**成立 = 50 全量（#201 8：F-8/9/10/48/50/121/123/124；#202 11；#203 8；#204 9；#205 8；#206 6）+ F-125 局部（前半）+ #207 5 项 CLI 复核（F-2/13/19/59/62）。终局报告 #201 行原漏列 F-10（致 F-ID 加总 55 ≠ 56），已勘误补入。
- **带记录跳过 19 项** = 18 项完整 F-ID 跳过（F-35、F-54、CLI 组 F-57/58/60/61、docs 组 F-20/66/87/88/89/92/93/94/101/102/103/106）+ F-125 后半（Suntory integration 页面桩机制独有）。
- **「docs/CLI 组共 23 项带记录跳过」为误述**：23 = 两组发现原始总数（#30 行 13 项含 F-90 + #26 行 9 项 + F-68），其中移植 6（F-68→#206、CLI 5→#207）、完整跳过 16、F-90 因 src 修复未落地（DEFERRED_TO_SIBLING）无移植对象、不入跳过数。
- 附：F-20/F-88/F-90 的 src 部分未落地事实一并登记技术债（TD-2..TD-4），其「修复」计数的 docs 部分不受影响。

## 6. Issue #15 追踪入口

#15 保持 open（2026-11-29 已按「长寿命双上游追踪入口」重开），作为 Shirone PR #201–#207 持续追踪唯一入口；上游合并与否不阻塞 Suntory 后续工作。Firefly 镜像发布（DEFER_PUBLICATION）与 base 切换决策同样归口 #15。**未经 Owner 授权不得切换产品 Base。**

## 7. GitHub Project #3 对齐

现状核对（2026-11-29）：#1/#8/#9–#14 Done（issue 已关闭）✓；#2/#3/#6/#7、#35/#36、#39–#49 In Progress ✓（#40–#49 有「upstream PR open」阶段证据，#39 为本地修复完成待披露）；#4/#5/#50 Todo ✓。

**唯一不一致**：#15 在看板为 Done 而 issue 已重开 → 按 Issue #15 收口评论要求改为 **In Progress**（已执行）。已完成/延期/上游追踪三类事项状态以本表为准。

## 8. 收口发布记录（2026-11-29 执行完毕）

- 本记录 + `engineering-tech-debt.md` + 终局报告勘误提交于 `audit-and-analysis @ 6a8cf2e0`（已推送 origin）。
- 评论已发布：PR #30/#37/#38（流程例外证据，walkthrough comment id `RBCD_6413a57c40c84a2d30a53654b994267d` / `RBCD_5083e108951d2c5e2441529d4a37f896` / `RBCD_234d83554d578f2ec75a523ae4309bfd`）；Issue #3/#4/#6/#7（§3 映射）、#13（TD-1 + 台账指针）、#15（追踪入口 + §5 口径 + 看板更正）。
- Project #3 #15 Status → In Progress 已核验（optionId 47fc9ee4）。
- Round 2 bugfix 阶段据此收口：不开 Round 3、不发 Release/Tag、不部署；后续按 Owner 优先级转 Firefly 审计与产品适配研究（Issue #35/#36）。
