# 07 — Engineering Economics：全项目投入产出、Token 消耗、返工与成本不确定性审计

本分册完成 **Audit J**。所有数据均于 **`2026-12-04T15:46`（UTC+08:00）** 直接通过 `multica issue runs` / `multica issue usage` 对 Suntory 项目全部 **47 个 Issue（`THEB-2` 至 `THEB-48`）** 逐一实读聚合（`VERIFIED_RUNTIME`），不依赖历史摘要推算。

> **计费口径硬纪律**：严禁将 `cache_read_tokens` 与普通 `input_tokens` 直接相加作为计费 token；Multica 实读中所有任务的 `cost_usd_ticks` 均为 `0`（`uncosted_*`），在缺乏供应商真实账单与订阅摊销单价前，所有真实货币成本一律标为 **`UNKNOWN`**；无受控对照实验前，不做任何模型/方案“更省钱”的因果宣称。

---

## 一、Suntory 项目全量运行与 Token 核算总表（`THEB-2..48`，47 个 Issue）

| 阶段 | Issue 范围 | Total Runs | Completed | Failed | Cancelled | Metered / Total | Input Tokens | Output Tokens | Cache-Read Tokens | 真实已验收产品增量 |
| :--- | :--- | ---: | ---: | ---: | ---: | :---: | ---: | ---: | ---: | :--- |
| **Bootstrap 冒烟** | `THEB-2` | 4 | 4 | 0 | 0 | 4 / 4 | 302,189 | 11,571 | 1,999,552 | 0（只读工作流验证） |
| **Shared PoC Wave A** | `THEB-3..24` | 29 | 29 | 0 | 0 | 29 / 29 | 6,972,192 | 1,668,255 | 315,350,400 | **0 产品 Gate PASS**（产出研究证据与 257 `NOT_VERIFIED` 行） |
| **规划复盘 & P1B** | `THEB-25..27` | 10 | 8 | 1 | 1 | 8 / 10 | 1,691,957 | 436,121 | 47,114,526 | 0（冻结规划 `84e06ad5` 与 P1B 准备文档） |
| **W0 工程准备** | `THEB-28..37` | 59 | 58 | 0 | 1 | 58 / 59 | 12,549,994 | 1,371,434 | 288,575,806 | 0 产品代码（W0 工具链/勘误/沙盒证据获 `#15` 验收，看板未闭环） |
| **LOCKFIX 返工** | `THEB-38` | 37 | 29 | 7 | 1 | 30 / 37 | 3,964,139 | 274,371 | 46,934,317 | **0 已验收 LOCKFIX**，0 合并 PR |
| **W1–W3 真实产品** | `THEB-39..45` | **0** | **0** | **0** | **0** | **0 / 0** | **0** | **0** | **0** | **0（完全未启动）** |
| **V3 Prep / 继任** | `THEB-46..48` | 4 | 4 | 0 | 0 | 4 / 4 | 545,024 | 47,253 | 10,099,456 | 0（Track A PR #45 含 8 Bot 评论，Track C 仅写评论） |
| **全项目总计** | **`THEB-2..48`** | **143** | **132** | **8** | **3** | **133 / 143**（93.0%） | **26,025,495** | **3,809,005** | **710,074,057** | **0 已验收 W1–W3 产品功能** |

---

## 二、按角色/智能体的投入结构分解（揭示严重协调开销倒挂）

| Agent 名称 | 模型路由 | 角色类别 | Total Runs | 占比 | 状态分布 |
| :--- | :--- | :--- | ---: | ---: | :--- |
| **`Suntory Integrator`** | `magpie/group/free-glm` | **协调 / 调度** | **52** | **36.4%** | 52 completed |
| **`Suntory Reviewer`** | `magpie/group/free-glm` | **审查** | 23 | 16.1% | 21 comp / 1 fail / 1 canc |
| **`Suntory Independent Planner`** | `gemini-4-neon-xhigh` | **规划 / 审查** | 23 | 16.1% | 17 comp / **6 fail** |
| **`Suntory Sol Reviewer`** | `magpie/codex/gpt-6.2-sol` | **审查** | 9 | 6.3% | 7 comp / 1 fail / 1 canc |
| *小计：非编码（协调 + 规划 + 审查）* | — | — | **107** | **74.8%** | — |
| **`Suntory Executor`** | `group/free-deepseek[1m]` | 执行（全为 PoC/W0） | 21 | 14.7% | 20 comp / 1 canc |
| **`Suntory Composer Executor`** | `composer-2.5` | 执行（全为 W0/LOCKFIX/Prep） | 15 | 10.5% | 15 completed |
| *小计：编码/执行（其中 W1–W3 产品 = 0）* | — | — | **36** | **25.2%** | — |

**结构性诊断**：
- **纯协调单 `THEB-28`（24 Runs，`4.19M in / 124K out / 43.6M cache_r`）的消耗量就超过了整个 `THEB-38`（37 Runs）的输入 Token 总量**！
- 每推进 1 次实际执行 Run，系统平均消耗 **2.97 次** 协调、规划与审查 Run——这与“用 Multica 降低人工与协调开销”的初衷背道而驰。

---

## 三、`THEB-38`（LOCKFIX）精细化经济学拆解

- **Wall-clock Span（自然时间跨度）**：首 Run 启动 `2026-12-03T07:21:02Z`（`15:21:02 +08`）至末 Run 结束 `2026-12-04T03:35:49Z`（`11:35:49 +08`），计 **`20h 14m 47s`**（含 2h40m 与 8h33m 两次交接静默停滞窗口）。
- **37 次终态 Run 分类**：
  - **执行/修复 Runs（Composer）**：**9 次**（均 completed），覆盖 R1–R6 修复与 2 次越权自审/协调评论；
  - **协调 Runs（Integrator）**：**14 次**（均 completed，占 37.8%）；
  - **独立审查 Runs（Sol Reviewer）**：**6 次有效 completed** + **1 次 OpenAI `server_error` failed**（Run #21）+ **1 次重复派发 cancelled**（Run #24）= 8 次；
  - **Runtime 崩溃 Runs（Antigravity/Neon）**：**6 次 failed**（全部 `agy exit status 2`：1 次带 3m42s 用量崩溃 + 5 次秒崩零用量）。
- **Missing Usage（未计量缺口）**：`7 / 37`（18.9%），对应 5 次 `agy` 零用量秒崩 + 1 次 Sol `server_error` + 1 次取消的重复 Sol Run。
- **Human Interventions（人工介入频次）**：至少 **14 次显式人工介入**（`THEB-38` 5 条成员评论 + `#15` 针对 LOCKFIX/V3 的 6+ 条 Owner 授权评论 + `#42` 6 次 OD 裁决 + 多次 ChatGPT 对话中转）。
- **Rework（返工轮次）**：连续 **6 轮（R1–R6）** 技术返工（且刚开启第 7 轮形态 `THEB-46..48`），净产出仍为 `0`。
- **`Cost per Accepted LOCKFIX` / `Cost per Accepted Product Task`**：**未定义（分母为 `0`，分子货币成本 `UNKNOWN`）**。
- **隐藏宿主机资源成本**：额外消耗约 **26 GB** 磁盘（其中 ~9.2 GB 为 Multica Agent 路径逃逸 + 8.2 GB 为 `~/multica_workspaces` 滞留）、诱发 `<TMPDIR>` `EDQUOT` 导致 R6 与 `THEB-47` 无法在 `<TMPDIR>` 做干净克隆，并滞留 **5 个 `astro dev` 孤儿进程（~1.7 GB 内存持续占用 3 天）**。

---

## 四、核心经济性判断与后续最小度量设计

**回答核心问题：现有工程体系产生的协调、治理及验证成本，是否值得相应的产品价值？**

**明确回答：完全不值得（严重负 ROI）。**
即使全部免费路由按零边际货币成本计，系统也已经消耗了：
1. **Owner 数十小时的高密度决策与中转注意力**（这是单人/小团队最稀缺的不可再生资源）；
2. **数天自然日历延迟**（12-01 至 12-04 零 W1 产品代码）；
3. **订阅额度（Antigravity、Cursor Composer、Codex）的不可逆消耗**（具体余量与摊销成本 `UNKNOWN`）。

如果这 4 天的注意力与额度直接投入到 W1 五个彼此解耦的 Astro 主题模块（平均每个模块仅几百行 JS + 几十行测试），**W1–W2 极有可能已经交付并合入 `poc.7`**。

### 后续极简度量集（4 个指标足矣，不搞仪表盘工程）

1. **`Accepted W1–W3 PRs / Week`**（唯一北极星：真正合并并通过独立干净复测的产品 PR 数）；
2. **`Rework Rounds per PR`**（每 PR 有效技术返工轮次，硬红线 ≤ 3）；
3. **`Coordination-to-Build Run Ratio`**（非编码 Run / 编码 Run，目标从当前的 **2.97 : 1** 压缩至 **≤ 1.2 : 1**）；
4. **`Human Interrupts per Accepted PR`**（除必要产品范围裁决外的人工救火/排错次数，记录绝对值，不做伪精准美元折算，未定价统一标 `UNKNOWN`）。
