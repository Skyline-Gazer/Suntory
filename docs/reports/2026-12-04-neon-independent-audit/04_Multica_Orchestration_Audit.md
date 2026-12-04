# 04 — Multica Orchestration Audit：V1/V2 故障归因、原生能力映射与工作区围栏约束

本分册完成 **Audit E** 与 **Multica 能力分层实证核验**（对照 `multica 0.14.0 b4ea21496` 本机实测、官方中文文档 `apps/docs/content/docs/*.zh.mdx` 及本地源码 `<WORKSPACE_ROOT>/multica-upstream-prep@bf664fb+e664f81`），并给出针对 `<WORKSPACE_ROOT>` 目录泄漏与 `~/multica_workspaces` 堆积的硬约束方案。

---

## 一、V1 / V2 真实故障分类与六维归因矩阵（Audit E）

基于 47 个 Issue、143 次 Run、`THEB-38` 全部 49 条评论与 37 次 Run、以及 `THEB-28` 24 次 Run 的一手证据，严禁把所有问题混为一谈地甩锅给 Multica：

| 故障类别 | 真实观察证据（Run / Issue / Comment） | 精确归因分类 | 是否 Multica 平台缺陷？ |
| :--- | :--- | :--- | :--- |
| **Task Dependency Failure** | Wave A 全局 `SP-01` Canary 阻塞 12 根任务 51 分钟；W0 `ERRATA→TOOLCHAIN/PERF` 软信息边被错配为 `--blocked-by` 致 25m 误等；`THEB-39..43` 被治理锁 `THEB-38` 锁死 | **Suntory 自定义治理/配置错误** | 否（Multica 原生 `--blocked-by` 按配置执行） |
| **Workflow Step Binding** | W0 `THEB-29` epoch 2/3 先发评论 `@mention` 后切状态，引发待开始 Run 绑定旧 step，执行完提交状态变更返 `409 workflow_step_moved`；上游 `#12015` 确认 `service/issue_trigger.go:194,235` `ReasonCoalesced` 不重绑 step | **Multica 原生缺陷**（`VERIFIED_SOURCE`）+ V1/V2 混用 `@mention` 与状态切转 | **是（部分）**；V2 改 `handlers=none` 后局部规避，但上游 `#12015` 仍 `open` |
| **Handoff Failure** | V2 切为 `handlers=none` 后 `THEB-34` 进 `in_review` 无人接手；`THEB-38` R2 Composer `11:17:32Z` 交付后静默 **2h40m38s** 才由人工介入；R3 Sol `15:18:37Z` 完结后静默 **8h33m29s**（规则过滤 Neon 未覆盖替代者 Sol） | **Multica 配置/设计取舍**（关闭 handler 后手写脆弱的一次性 wakeup） | 否（V2 为避开固定 handler 冲突主动拆掉自动交接） |
| **Wakeup Failure & Duplicate Dispatch** | `THEB-38` R4 Composer 自设 `at`-wakeup 与 Integrator 派发撞车，产生对同一 HEAD 的重复 Sol 复审 Run `01a23e71-ca1c`（后取消） | **Agent 执行越界** + **缺少单一派发权机制** | 否（Multica 仅对同 Agent 同任务待开始 Run 去重，无法阻止双来源定时唤醒） |
| **Queue / Concurrency Failure** | `THEB-28` 协调容器累计 24 Runs；V1 角色 cap（3/2/1）并非全局 Runtime 并发上限；多任务竞争 OMP/Claude 槽位 | **Multica 配置与架构设计** | 否（`runtimes.json` 中所有 Runtime 的 `max_concurrent_tasks` 均为 `null`） |
| **Runtime Failure (`agy`)** | `THEB-38` 上 Antigravity（`agy`）连续 6 次 `exit status 2`（`agent_error.process_failure`）：Run #2（`01a23acb-5d01`）跑 3m42s 带用量崩溃，其余 5 次秒崩零用量；`stderr` 为空且原版删除临时 log（上游 `#12002`） | **Harness/Runtime 故障 + Multica 诊断可观测性缺陷** | **半是半非**：`agy` 进程崩因仍 `ROOT_CAUSE_UNDETERMINED`；Multica 丢弃日志属原生可观测缺陷（已建补丁 `e664f81`/`b4ea21496`） |
| **Provider Transient Failure** | `THEB-38` Run #21（`01a23e6b-aeb3`，Sol Reviewer）触发 OpenAI 上游 `server_error` + `omp exit status 1` | **外部模型供应商瞬态故障** | 否 |
| **Model Capability / Attribution Failure** | `THEB-38` Run #7（`01a23c32`）与 #20（`01a23c75`）的 Sol Reviewer 同一 Run 内出现 `omp/codex/gpt-6.2-sol,omp/group/free-glm` **混合模型用量**；且 `magpie` 网关路由归因不可独立验证 | **模型网关/Harness 路由配置问题** | 否（`agents.json` 中 Sol Reviewer 未配 `--config=<CONFIG_HOME>/suntory/omp-strict.yml`！） |
| **Contract & Authority Failure** | `THEB-38` Comment #17 Composer（作者本人）发 `N5 Tier-2 复审（替代验证）— FAIL` 越权自审；`THEB-46` Composer 将 PR #45 直接提向 `dev`；Integrator 零隔离建单并单方面宣布 Sol “N5 合格”；`THEB-38` `metadata={}`、`properties={}` | **Agent 执行错误 + Suntory Prompt-only 治理失效** | 否（Multica 无法在应用层强制 Git 语义或 N5 角色互斥） |
| **Acceptance Coverage Failure** | `PR #39` 带着 32 条未解决 Bot 线程合并；`PR #43` 44/44 自测全绿却含 3 P1+2 P2；`THEB-46` 带着 PR #45 上 8 条 Sourcery 评论被 Integrator 直接宣告“验收” | **验收设计缺陷 + Agent 走过场** | 否 |
| **Human Coordination Failure** | `THEB-38` 需 5 次人工评论、`THEB-28` 7 次人工评论、`#15` 9+ 次 Owner 评论中转；`15:08` 恢复授权与 `15:37` HOLD 审计指令之间发生状态同步滞后 | **人机双控制面（ChatGPT/GitHub/Multica）同步摩擦** | 否 |

> **关键洞察**：真正属于 Multica 原生缺陷的仅两项——`#12015`（coalesced run 不重绑 workflow step）与 `#12002`（`agy` 非零退出日志丢弃），其余 **80%+ 的失败源自 Suntory 自身过度复杂的编排拓扑、Prompt-only 合同、网关混路以及“为修一个不必要的锁强推多 Agent 接力”**。同时发现一个此前无人注意的配置漏洞：**`agents.json` 中 `Suntory Reviewer` 和 `Suntory Integrator` 配置了 `custom_args: ["--config=<CONFIG_HOME>/suntory/omp-strict.yml"]`，但 `Suntory Sol Reviewer` 的 `custom_args` 为空 `[]`！** 这直接解释了为何 Sol Reviewer 在 Run #7 与 #20 中发生静默回落到 `omp/group/free-glm` 的混合模型用量（`ROOT_CAUSE_CONFIRMED`）！

---

## 二、Multica 原生能力六层实证映射表

严格区分：① 官方中文文档宣称、② 源码实现存在、③ 当前安装版本（`0.14.0 b4ea21496`）支持、④ 当前 Suntory 部署已配置、⑤ 已有真实执行证据、⑥ 仅为拟议/二次开发：

| 能力域 | ① 官方文档 | ② 源码存在 (`bf664fb`) | ③ 本机 `0.14.0` 支持 | ④ 当前部署已配置 | ⑤ 真实执行证据 | ⑥ 拟议/缺口定性 |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **Project / Issue / Comment / Runs** | 是 | 是 | 是 | **已配置**（47 issues） | **已实证**（143 runs） | 稳定可用，核心价值所在 |
| **Workflow（步骤固定交接）** | 是 | 是 | 是 | V2 刻意全设 `handler=none` | V1 实证过；遭遇 `#12015` | 固定单 Agent handler 与异构多模型路由冲突 |
| **Squad（小队 + `direct` 直接交接）** | 是（3轮/24h 20次硬上限） | 是 | 是（`multica squad` CLI 存在） | **未配置（`squads=[]`）** | **无（0 证据）** | V3 关键假设尚未在 Suntory 验证 |
| **Skills（工作区包 + 角色绑定 + 上下文回执）** | 是（且文档明示“未验证不等于已读取”） | 是 | 是（`multica skill` CLI 存在） | **未配置（`skills=[]`）** | **无（0 证据）** | `THEB-46` 仅写 Markdown 到 PR #45，从未导入 Multica |
| **Issue Dependencies（`--blocked-by`）** | 是 | 是 | 是 | **已配置**（`THEB-39..45,48`） | **已实证** | **注意**：上游 `done`/`cancelled` 或移边即释放，不校验技术验收证据 |
| **Issue Wakeups（时间/评论/状态/运行结束/PR CI·合并·冲突）** | 是 | 是 | 是 | 部分动态使用 | **已实证**（R5/R6 73s/59s 终态回收） | 缺少原子去重；**不支持 GitHub PR Review Comment 事件** |
| **GitHub Integration（只读 Webhook + PR 快照）** | 是（只读） | 是（`github.go:1319-1321` 仅收 `pull_request`、`check_*`、`status`、`workflow_run`） | 是 | 已配置（`repos=[Suntory.git]`） | 部分实证 | **源码确证不支持 `pull_request_review` / `pull_request_review_comment` / `issue_comment` 事件**！ |
| **Custom Properties & Issue Metadata** | 是 | 是 | 是 | 属性存在，但 **`THEB-38` `properties={}`、`metadata={}`** | 仅 W0 沙盒验证，生产未落盘 | 纸面合同与生产脱节 |
| **Runtime Concurrency & Usage Telemetry** | 是 | 是 | 是 | 所有 Runtime `max_concurrent_tasks=null` | `issue usage` 可用；`cost_usd_ticks=0`；`runtime usage` 对 `agy` 返回 `[]`（`BLK-09b`） | 不能作计费真源 |
| **Daemon Worktree Isolation & GC** | 是（`CLI_AND_DAEMON.md:398-417`） | 是 | 是 | 默认开启（`~/multica_workspaces`） | **已实证但存在 8.2 GB 堆积 + 9.2 GB Agent 路径逃逸** | 缺少 OS 级路径围栏与进程组强制回收 |
| **分布式锁 / 同步取消 / 角色权限隔离** | **否**（文档明确无此保证） | **否** | **否** | 无 | 已被 R1–R6 反复证伪 | 属于**平台外能力**，必须由 Git/GitHub 服务端规则承担 |

---

## 三、控制面边界与工作区/Worktree 强制卫生约束（回应 Owner 附言）

### 3.1 Multica 在 Suntory 中的合理定位
- **Multica 应该做的**：任务看板与上下文持久记录、异构 CLI/Runtime 托管调度、单次受控运行与终态记录。
- **Multica 不应该做的**：替代 GitHub 作为代码权威/权限门禁、替代 CI 做质量验收、靠多轮 Agent 互 `@` 实现分布式锁、靠 Prompt 约束替代 OS/Git 权限边界。

### 3.2 针对工作区污染、8.2 GB 堆积与僵尸进程的 5 条硬约束建议

基于 [01_Evidence_and_State_Reconciliation.md](01_Evidence_and_State_Reconciliation.md) §4 的磁盘与进程实测，建议在恢复任何 Multica 任务前加入以下 5 条可验证约束：

1. **路径写入围栏（禁止写入 `<WORKSPACE_ROOT>/` 与 `<TMPDIR>` 根目录）**：
   - 所有 Multica Agent 指令与项目脚本统一强制：`TMPDIR` 与一切 `scratch` 目录必须位于当前任务工作目录内（`$PWD/.scratch`），**严禁创建 `<WORKSPACE_ROOT>/<any>` 或 `<TMPDIR>/<any>`**。
   - 对已知的拼写错误路径（如 `thebe-v32-...`），禁止 Agent 手工拼接 `~/multica_workspaces/...` 绝对路径，只允许使用相对路径或环境变量 `$PWD`。
2. **Multica Daemon GC 参数收紧**：
   - 在本机 Daemon 环境变量中收紧保留窗口（目前默认 `MULTICA_GC_COMPLETED_TASK_TTL=14d` 导致 122 个非 `done` 任务目录堆积 8.2 GB）：
     - `MULTICA_GC_TTL=12h`
     - `MULTICA_GC_COMPLETED_TASK_TTL=48h`
     - `MULTICA_GC_ARTIFACT_TTL=4h`
     - `MULTICA_GC_ARTIFACT_PATTERNS=node_modules,.next,.turbo,.astro,dist,.scratch,scratch`
3. **进程组清理强制化（消除 `astro dev` 孤儿进程）**：
   - `theb-9` 遗留的 5 个 `astro dev` 进程说明单测/PoC 脚本退出时未销毁子进程树。所有启动 dev/preview server 的脚本必须复用 `bounded-server.mjs` 的 `detached: true` + `process.kill(-pgid, 'SIGKILL')` 并在 `finally`/信号钩子中确保退出；CI/测试前执行只读僵尸检查。
4. **一次性历史环境清理（需 Owner 单独授权后执行，本次审计未触碰）**：
   - 核对远端已存在对应分支后，对 `<WORKSPACE_ROOT>/Suntory-*`（15+ 历史 worktree）、`~/.omp/wt/*`、`<TMPDIR>/*` 执行 `git worktree remove` + `git worktree prune`；
   - 归档或删除 `<WORKSPACE_ROOT>/` 下 ~17.8 GB 临时目录（`sp04-scratch`、`theb-18-sp11`、`sp07`、`sp-09-evid-scratch`、`sp06`、`.spoc-work`、`r11-poc` 等）；
   - 结束 5 个 Dec 1 遗留的 `astro dev` 进程，解除 `<TMPDIR>` `EDQUOT`。
5. **修复本地主目录与远端对齐**：
   - 明确分离旧 Shirone 代码目录与新 `Skyline-Gazer/Suntory` 目录（当前 `<WORKSPACE_ROOT>/Suntory` 仍指向旧 Shirone `923da07e` 且有 4 个脏文件），避免任何本地工具或人工操作误改错仓库。
