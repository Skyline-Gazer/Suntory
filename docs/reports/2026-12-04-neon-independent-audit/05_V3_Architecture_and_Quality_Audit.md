# 05 — V3 Architecture, N5 Qualification & Prior Art Audit：V3 增量审查、N5 复审资格与外部借鉴评估

本分册合并完成 **Audit F（V3 架构挑战）**、**Audit G（N5 独立复审资格）** 与 **Audit H（Skills、pstack、PyBot、Legion 借鉴审查）**，直面最尖锐的核心问题：**相比 R6 已经拥有的机制，V3 究竟增加了多少真正非 Prompt 的确定性强制能力？**

---

## 一、Audit F：V2 实际能力 vs V3 拟议能力逐项挑战

### 1.1 回答核心拷问：R6 已有独占 Integrator、独立 Reviewer、精确 SHA、干净环境、不变量矩阵和有界恢复，V3 到底新增了什么确定性机制？

**客观答案：几乎为零——截至 `2026-12-04 15:45 +08:00`，V3 方案中超过 80% 的增量停留在“更长的 Prompt、更多逻辑角色名、更多 Markdown 文档与未验证的原生功能假设”层面；而在 `15:12–15:29` 刚进行的首次现场 V3 Track A/B/C 试运行中，连设计纸面上最基本的 3 条约束（隔离项目、导入 Skill、审查 Bot 评论与验证 N5 归因）都立刻被打破。**

| V3 组件 / 机制 | R6 已实际具备？ | V3 拟议增量 | 真实强制执行位置 | 依赖的平台/权限能力 | 实证/可证伪判断 | 建议处置 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Control / Execution / Evidence / Governance 四平面** | 概念已有（Multica/DevBox/Git/GH） | 术语化抽象 | 无新增运行时强制 | 仅文档分层 | **纯概念包装**，无新增代码门禁 | **`SIMPLIFY`**（保留 GitHub=权威、Multica=执行两分法即可） |
| **Steward / Builder / Reviewer / Architect / Integrator（3+2 角色）** | R6 已有 Integrator + Composer + Sol（3 角色） | 把 Integrator 拆为 Steward + 按需 Integrator + 按需 Architect | **仅 Prompt**（`THEB-46..48` 现场仍全部由旧 `Suntory Integrator` 一肩挑） | 同宿主同一宿主机用户 + 同 `markd3ng` 凭据 | **无物理权限隔离**；更多角色只增加交接延迟与协调 Run 占比 | **`SIMPLIFY`**（日常仅保留 Builder + Independent Reviewer；Owner/极简脚本做准入） |
| **Lane-based Delivery** | W1 DAG 本身已按 5 个不相交目录分片 | 改名为 Lane，加 G0–G4 逻辑状态 | 仍依赖人工/Prompt 遵守 | Git 分支 + PR | 与 W1 原有 5 个不相交 WP 本质等价，换壳增重 | **`SIMPLIFY`**（直接按 W1 的 5 个 WP 走标准 Feature Branch PR） |
| **Independent Acceptance Deck（先于实现）** | R6 仅有 prose brief，无独立可执行负控脚本 | 由 Reviewer/Architect 先写独立可执行测试与基线复现 | **可确定性强制（若放受保护 ref + CI 执行）**；但 `THEB-47` 仅把脚本贴在 Multica 评论里，**未锁定到 Builder 不可改的受保护 ref**！ | 独立受保护 Git ref + GitHub Actions CI | **唯一有价值的真实技术增量**（正向：新候选 PASS；负向：旧基线 FAIL 且 Builder 篡改测试被 CI/Ruleset 拒） | **`KEEP`（大幅轻量化）**：仅用于高风险安全/回归项，且必须通过 GitHub CI 加载受保护测试，不靠评论文本 |
| **Role Skill Injection（pstack Trim+Adapt）** | 无（`skills=[]`） | 导入 7 套角色 Skill 包到 Multica | **纯行为提示（非安全门禁）**；Multica 官方文档 `skills.zh.mdx:107` 明确“送达不等于读取或执行” | Multica Workspace Skills | `THEB-46` 甚至未导入 Multica，且 PR #45 产出的 `verify-lockfix/SKILL.md` 本身含 6 条 Sourcery Medium 缺陷 | **`DEFER`**（W1–W3 直接用短小仓库 `AGENTS.md` + CI 脚本，不搞 7 套 Skill 包工程） |
| **Native Squad (`direct` handoff) / Workflow** | V2 用 `handlers=none` + 手动 wakeup | 建隔离 V3 Project + Squad direct handoff | Multica 服务端路由 | 需新建项目/工作流/小队并验证无 `#12015` | `THEB-46..48` 现场实测 `squads=[]`，Integrator 直接跳过未建！且 Squad 上限固定（3轮/20次） | **`DEFER` / `NEEDS_VALIDATION`**（不要把它放进 Suntory 产品交付关键路径） |
| **Review First & Bounded Recovery** | R6 已有有界单次重试与终态 blocked | 强调优先消化待审、2 次同前提失败触发 Architect | **仅 Prompt / 人工 WIP 控制** | 无原生跨 Issue 队列优先级强制 | 有价值的工程纪律，但靠人为控 WIP=1–2 即可低成本实现 | **`KEEP`（降格为人工/WIP 纪律）** |
| **非 Prompt 强制链（独立权限 + 单一 Promoter CAS）** | R6 `verify-head-n7.mjs` 存在自授权漏洞 | 要求独立权威、受保护 ref、不可绕过 CI | **GitHub Rulesets + 独立凭据/CI** | 需升级 `BLK-07 L3a` 阻断直推 + 分离 Agent 凭据（`BLK-10`） | **正向**：受保护 PR+CI 通过后由 Owner/Promoter 合并；**负向**：Agent 直推规范分支被 GitHub HTTP 403/reject 阻断。当前尚未落实！ | **`REPLACE`**（用 GitHub 服务端 Ruleset + PR Merge 替代自研 N7 CLI，见 Vol 08） |
| **PR Review Steward（Vol 17 提案）** | 无 | 拟设专业角色/事件驱动追踪全部 PR 评论 | Multica 源码已证伪原生不支持 PR review comment webhook | 需自建 GitHub Actions Bridge | 新增维护面，且在低并发（1–2 PR）下完全过度设计 | **`REMOVE` / `DEFER`**（见 Vol 06） |

**Audit F 结论**：V3 唯一值得保留的确定性增量是**“安全关键模块的可执行负向测试先于实现 + 由 GitHub 服务端 Ruleset/CI 强制执行”**；其余绝大部分（5 角色、7 套 Skill 包、隔离 V3 Project/Squad 仪式、PR Review Steward）均属**以更多流程与更长 Prompt 掩盖基础架构过重**，应当果断裁剪（`SIMPLIFY`）。

---

## 二、Audit G：N5 独立复审资格深度审计（`N5_QUALIFICATION: NOT_VERIFIED`）

必须严格拆解六个互相独立的维度，防止再次出现 `THEB-47` 那样把“模型能发现 bug”直接偷换为“满足 N5 全部合同”：

| 评估维度 | `Antigravity / Neon`（Multica 内） | `Antigravity / Neon`（本次独立会话） | `Sol Reviewer`（`omp` + `magpie/codex/gpt-6.2-sol`） | `Suntory Reviewer`（`omp` + `magpie/group/free-glm`） |
| :--- | :--- | :--- | :--- | :--- |
| **1. Reviewer Technical Competence** | 历史上在 `THEB-26` 展现出强架构规划与缺陷发现能力 | 已证明（本独立审计本身） | **强（`VERIFIED_RUNTIME`）**：R1–R6 连续击穿 44/44 绿灯，精准定位 LF-01..05 | 中等（曾漏检部分机制级竞态） |
| **2. Runtime Availability** | **`BLOCKED`**：`THEB-38` 6 次 `exit status 2`（Run #2 带用量跑 3m42s 后崩；Runs #3/#4/#11/#13/#34 秒崩零用量）；新二进制 `b4ea21496` 仅含诊断增强，**尚未触发过真实 `agy` Run** | 正常（交互式会话，**严禁冒充 Multica Daemon `agy -p` 集成已修复！**） | 可用（偶发 1 次 OpenAI `server_error`，Run #21） | 可用 |
| **3. Model Attribution** | `VERIFIED_TERMINAL_USAGE`（`THEB-26` 与 `THEB-38` Run #2 实报 `antigravity/gemini-4-neon-xhigh`） | 直接已知 | **`UNVERIFIED` 且存在混路污染**：走 `magpie` 代理别名；且因 `agents.json` 未配 `omp-strict.yml`，Run #7（`01a23c32`）与 #20（`01a23c75`）实际产生了 **`omp/codex/gpt-6.2-sol,omp/group/free-glm` 混合用量**！ | `GATEWAY_ALIAS_UNVERIFIED`（`magpie/group/free-glm`） |
| **4. Provider Independence** | 独立于 Cursor（Composer）与 DeepSeek | 独立 | **未证实**（`magpie` 网关后端路由不可独立审计） | 与 Integrator（同为 `free-glm`）**不独立** |
| **5. Evidence Independence** | 历史支持干净检出 | 独立只读实读 | 存在 `<TMPDIR>` `EDQUOT` 干扰（`THEB-47` 改用 detached worktree） | 受同机环境约束 |
| **6. Quota Availability** | `UNKNOWN`（订阅制，无余额读回） | 当前可用 | `UNKNOWN`（Codex/OMP 同池风险） | 免费别名池（未知限流） |

### 最小必要复审资格机制（拒绝再搞大规模 Benchmark）

无需重启 `#31` 大型 Benchmark 或无限资格测试，仅需 **3 条极简可执行准入规则**：
1. **立即修补配置缺陷**：为 `Suntory Sol Reviewer` 补齐 `--config=<CONFIG_HOME>/suntory/omp-strict.yml`（先等 Owner 授权变更），彻底杜绝复审中静默回落到 `free-glm`。
2. **Tier-1（常规 W1 模块：`THEB-40`、`THEB-41`、`THEB-42`）**：只需满足“不同模型家族 + 不同 Agent + 在干净检出中独立复跑真实测试与 CI”，可用直连或已披露路由完成，无需卡死在 `agy`。
3. **Tier-2（安全关键与集成：`THEB-39`、`THEB-43`、`THEB-44`、`THEB-45`）**：执行 **1 次 ≤10 分钟最小路线验真**——任选以下之一即可解锁：① 直接使用本机已认证的 `Codex (DevBox)` 原生直连 Runtime（`6e31b58b`，绕开 `magpie` 别名，1 次真实只读测试确认 `usage[].model` + 零超支）；② 或由 Owner 在隔离环境完成 1 次真实 `agy -p` 诊断验证；③ 或由独立交互式 Agent（非 Multica 编排）执行受控只读安全复审并签发 GitHub Review。**三选一落地即合格，不再无限等待。**

---

## 三、Audit H：Prior Art（pstack、PyBot、Legion）实证评估与精准落点

经直接核验 `cursor/plugins@ee0b0d82edfc0b352f78943a4703b7866d0f98e6/pstack`、`huggingface/pybot` 与 `huggingface/legion` 原始源码与 README（`VERIFIED_SOURCE`）：

### 3.1 Skill Injection 的能力边界
- **能做什么**：统一结构化检查清单（例如复现步骤、输出字段、常见反模式提示），降低同一模型跨轮行为抖动。
- **绝不能做什么**：**Skill 不是安全边界，也不是权限门禁**。Multica 官方文档 `skills.zh.mdx:107,118` 明言：Skill 交付后仍可能“未读取/未遵循”，且导入脚本不被沙箱隔离。任何安全不变量（分支保护、CI 必过、禁止密钥入库、禁止篡改独立测试）必须由 **确定性程序（GitHub Ruleset + GitHub Actions CI + Node 校验脚本）** 强制；LLM 仅负责推理、实现、代码审查与边界探索。

### 3.2 `pstack@ee0b0d82` 逐项裁定（保留 / 裁剪 / 禁止）

| pstack 机制/文件 | 实读特性 | Suntory 裁定 | 具体工程落点（非口号） |
| :--- | :--- | :--- | :--- |
| `principle-attack-the-premise` | 同前提修复失败 ≥2 次必须先写下前提并直接证伪，才能写下一次修复 | **保留（P0 核心吸收）** | 直接写入 W1 交付硬停规则：同一根因失败 2 次自动停止盲修，提交 10 行前提反证给 Owner（正是本次审计推翻 LOCKFIX 的底层方法） |
| `interrogate` | 对抗性审查：要求必须用真实命令/复现输出证明发现 | **裁剪保留** | 保留“所有审查结论附真实命令与输出”；**移除**其调用 `arena` 扇出多 subagent 机制；**补充**允许可信静态安全缺陷保留（不可因未跑通复现就丢弃真实安全漏洞） |
| `create-verification-skill` | Launch / Doctor / Drive / Evidence / Cleanup 五段式验证脚本 | **裁剪保留（转为 CI 脚本）** | 不封装为复杂 Multica Skill 包，直接沉淀为 Suntory 仓库内 `scripts/verify-consumer.mjs`（含 PGID 强制 Cleanup），供 Builder、Reviewer 与 GitHub CI 共用 |
| `tdd` / `principle-model-the-domain` / `boundary-discipline` | 失败复现先于修复；用显式状态模型替代隐式布尔值；边界校验 | **保留（精简为 1 页规则）** | 压缩为 ≤30 行开发准则附在 W1 任务模板中，**不再拆分 7 套独立 Skill 包** |
| `poteto-mode`（`worker.md`、`arena`、自动合并、`/loop`、`babysit`、Cursor 私有工具） | 自带子 Agent 编排、多模型竞技场、自动 shipping 与轮询 | **严格禁止** | 与 Multica 及 GitHub 治理冲突，易诱发失控循环与越权合并 |

### 3.3 PyBot & Legion 的真实形态与适用性判定
- **核验真相**：`huggingface/pybot` 是 1,000+ Agent 写出的 64 万行纯规则 Python 聊天机器人（基于 `SmolTalkBench` 胜率评分迭代）；`huggingface/legion` 是运行在 Podman/Docker/HF Jobs/Slurm 容器上的多 Agent 协作框架（特点：**显式区分 `HF_TOKEN` 与 `HF_INFERENCE_TOKEN` 两个不同权限的凭据**，并采用共享消息板 + 独立容器隔离）。
- **值得精准吸收的 2 项机制**：
  1. **Legion 的双凭据权限隔离思想**（`legion/README.md:55-76`）：执行者容器只拿最小权限凭据，绝不拿管理基础设施/保护分支的 Token——这正是解决 Suntory `BLK-10`（所有 Agent 共享 `markd3ng` Admin 凭据）的正确工程解法！
  2. **PyBot 的“独立验收基线对比 + Review First 控 WIP”**：每个 W1 PR 必须对照冻结基线 `921d3ec1` 跑通前后对比，且未审积压 >2 个 PR 时暂停新开开发任务。
- **不适合 Suntory 的机制（明确拒绝）**：不引入 Legion 容器编排框架，不采用 PyBot 的加权净胜率折抵规则（安全/隐私/数据完整性零容忍），不把大规模群体 Swarm 模式套用到 5 个 JS 模块的博客主题项目。
