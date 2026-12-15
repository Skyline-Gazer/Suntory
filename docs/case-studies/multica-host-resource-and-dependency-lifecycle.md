# Multica Case Study — Host Resource Exhaustion, Dependency Sharing & Task Lifecycle

- Case ID: MC-STORAGE-01（专题标识，关联主台账 #28；不占用未核验的 MC 数字编号）
- 事件日期：2026-12-04，SGT (UTC+8)
- 状态：宿主 `/tmp` 配额耗尽 CONFIRMED；任务级直接因果归因 PROBABLE（未独立核验失败 overlay 路径、运行时 UID 与挂载点一致性）；工程责任归属 PARTIALLY_CONFIRMED；永久修复及复验 OPEN
- 范围：Suntory × Multica × DevBox；跨项目工程环境治理，不是 Suntory 产品规范或实施授权。
- 关联：[Multica Case Study #28](https://github.com/Skyline-Gazer/Suntory/issues/28)、[原生工作区与 GC #47](https://github.com/Skyline-Gazer/Suntory/issues/47)、[编排可靠性 #42](https://github.com/Skyline-Gazer/Suntory/issues/42)、[主线 #15](https://github.com/Skyline-Gazer/Suntory/issues/15)、[Benchmark #31](https://github.com/Skyline-Gazer/Suntory/issues/31)。

## 1. Abstract / 问题价值

多 Agent 编排不能只管理模型额度、任务 DAG（有向无环图，Directed Acyclic Graph）、Git 工作区及 review gate；还必须管理真实宿主资源和跨任务存储生命周期。此次 Stage 2 中，Composer 路径完成连续性验证，但 DeepSeek 路径在 Claude warm runtime 写入环境覆盖文件时遭遇 EDQUOT，尚未执行任何工程任务。Multica 将其标记为 provider_quota_limit。由于两路均需合格才能独立复审，宿主机单点资源故障阻断首批 W1 产品 Coding。已有共享安装、清理和磁盘检查工具并未阻止该故障。案例价值在于区分能力存在、实际采用、有效治理以及系统错误语义，而非主张更换包管理器或扩大磁盘。

## 2. 时间线与证据来源

| 时点 | 事件 | 证据 |
|---|---|---|
| Stage 1 | CI 基线与两条候选分支就绪；启动器曾在 /tmp 写入时失败 | [#15 7410750344](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7410750344)、[#15 7410775951](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7410775951) |
| 19:57:52 | THEB-50 Integrator 启动 | [#15 7410801843](https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7410801843) |
| 20:03:16 | THEB-52 DeepSeek run 01a240ef-ecac-7d48-a2aa-f340333b5c05 终态失败：写 warm task env overlay 报 disk quota exceeded；分类 agent_error.provider_quota_limit | Multica MCP 22:42 实读；THEB-50、52 评论和 runs。原始路径仅在本地留存 |
| 20:15:48 | THEB-51 Composer 首次运行和非 fresh rerun 连续性验证 PASS；独立复审未启动 | THEB-50 Integrator receipt；本地合成提交 51bb673e，基线 a72a2d06；无产品修改、无远程推送 |
| 22:46:58 | Owner 贴出 DevBox df、findmnt、du、lsof 等只读观测 | 2026-12-04 对话中终端输出 |
| 随后 | 内核 Q_GETQUOTA 查询 + 1 MiB 自动清理写入测试 | Owner 实机输出；/tmp errno 122，Home PASS |
| 22:57 左右 | 依赖、Inode、Git、构建产物分解 | Owner 上传的终端报告（原始文件未公开，本文摘录统计） |
| 23:00:51 | devbox-disk-check 仍报告 level=OK root=75%；三个工具帮助及包管理配置读回 | Owner 实机输出；未运行清理或配置变更 |

权威执行合同：[Stage 2 Dispatch @ bd2ccde5](https://github.com/Skyline-Gazer/Suntory/blob/bd2ccde5eaa69ec3e9f75d6546463cd4ff813d15/docs/reports/2026-12-04-h1-stage2/01_Stage2_Dispatch.md)。资格测试规定保全 markers、禁止破坏性清理；不能将本次案例变成未经授权的额外产品 Gate。

## 3. 实机数据与根因

Ubuntu 26.04.1 LTS，kernel 7.0.0-44-generic（Owner 实机自报），/tmp=tmpfs，size=16430404k，nr_inodes=1048576，usrquota；tmp.mount 配置 size=50%%, nr_inodes=1m, x-systemd.graceful-option=usrquota。Home 与 /tmp 设备号不同（2050 / 36）；根分区 ext4。

| 指标 | 观测 |
|---|---|
| 根分区 | 118G 总、88G 已用、30G 可用 |
| /tmp | 16G 总、13G 已用、3.2G 可用（df 人类可读近似） |
| /tmp 全局 inode | 891K/1.0M，88% |
| 当前用户 quota space | 12.535396575927734 GiB |
| 用户 hard/soft quota | 12.53540325164795 GiB；剩余约 7 KiB |
| 用户 inode | 652429，hard/soft limit 均为 0（无显式 inode 配额） |
| 写入探针 | /tmp WRITE_FAIL 122 (EDQUOT)；Home WRITE_PASS |
| RAM / swap | 31 GiB RAM，22 GiB available；8 GiB swap 已用，不能据此单独推断实时换页压力 |
| Daemon | TMPDIR 未显式设置（所读进程环境）；不证明各子进程 TMPDIR 或挂载相同 |

宿主状况 CONFIRMED：实测当前用户在 `/tmp`（tmpfs）上的 block quota 耗尽并触发 `EDQUOT`（`errno 122`），而非根磁盘耗尽，也不是已证实的模型额度耗尽。任务级因果边界：THEB-52 在同一故障窗口内写入 warm task env overlay 时同样报 `disk quota exceeded`，高度指向同一用户 `/tmp` 配额域，但现有只读记录未独立核验该 overlay 写入路径、运行时 UID 与挂载点是否与实测 `/tmp` 配额域完全一致，因此将任务级直接因果归因限定为高度可能（PROBABLE）而非已完全证实。

## 4. 膨胀来源（观察与归因边界）

| 路径/类别 | 实测 |
|---|---|
| Track B evidence 整体 | 2.3–2.4 GiB；约 146775 inode 统计 |
| Track B npm-packed-reduced/node_modules | 1.1 GiB |
| Track B packed/node_modules | 598 MiB |
| Track B pnpm-online/node_modules | 516–608 MiB（不同 du 扫描） |
| R10-VT/node_modules | 1.1 GiB |
| SB bootstrap Firefly/node_modules | 716 MiB |
| Folixel integration restore/node_modules | 689 MiB |
| /tmp/.pnpm-store | 1.4 GiB；v10 245 MiB、v11 1.2 GiB |
| R03 四组 consumer/theme | 每组 171+47 MiB，显示合计约 872 MiB |
| R10-VT/MPA/CRT dist | 各 74 MiB |
| Git 工作副本 | 输出列出 30 个 .git 路径 |

node_modules 清单显示 37 个条目（含零大小项），大量依赖与实验目录同时保留。du 的不同遍历可能因硬链接去重、计数顺序及实时写入而不同；不能直接累加为唯一物理占用，也不能把相同目录大小当作逐文件相同的证明。Track B 内含 wrangler 176 MiB、workerd 154 MiB 等依赖，说明 evidence 命名目录实际包含执行环境。某些 npm/pnpm 真实消费者验证必须隔离，重复安装本身并非缺陷；长期保留无必要可重建产物才是需审查的治理问题。

已证实：大量实验目录及依赖树累积；tmpfs 独立 pnpm Store 存在；宿主检测未识别 quota exhaustion。高度怀疑：跨文件系统和不同安装路径导致共享收益丢失、缺少工作区/缓存/证据分类与回收闭环。待验证：具体创建者、安装命令、storeDir、hardlink 实际命中、配置生效范围、回收跳过原因、活跃进程归属、原生 GC 管辖范围。不能把 /tmp 下全部目录归因于 Multica，也不能宣称 Multica warm runtime 泄漏已证实。

## 5. Shared Environment：已有能力与落实缺口

Owner 此前要求 Bun 共享环境，当前实机确认已有 devbox-install、devbox-clean、devbox-disk-check。历史共享验收数值未在本次对话重新核验，不作为本案量化基线。

- devbox-install：184 字节 POSIX shell wrapper；help 为 init/status/doctor/install/verify，声明保持项目原生包管理器默认后端；默认 ~/.config/devbox-env/config.toml。
- devbox-clean：182 字节 wrapper；help 为 scan/report/dry-run/apply/verify/tmp-scan/prune/tmp-clean；能力存在，不等于定时或安全回收已生效。
- devbox-disk-check：187 字节 wrapper；23:00:51 报 level=OK root=75% used avail=29.9 GiB；同一故障窗口未提供 quota 状态。不是证明源码只检查 root，需读真实实现。
- Shell：Bun 1.4.4、pnpm 10.34.9、npm 11.19.1；pnpm store path 为 Home 下 store/v10；npm cache 为 ~/.npm、install-strategy=hoisted、prefer-offline=false；pnpm 显式 store-dir/import-method/GVS（全局虚拟存储，Global Virtual Store）/virtual-store-dir 查询 undefined；BUN_INSTALL/BUN_INSTALL_CACHE_DIR/TMPDIR 未设置。
- .modules.yaml 实际为 JSON 风格，原先 grep 未命中；不能据此判断未采用共享。下一步解析真实 storeDir、virtualStoreDir、packageManager 等字段。
- [Suntory AGENTS.md](https://github.com/Skyline-Gazer/Suntory/blob/2c8c9160/AGENTS.md) 与 [package.json](https://github.com/Skyline-Gazer/Suntory/blob/2c8c9160/package.json) 明确 pnpm 原生要求及 preinstall only-allow pnpm；Stage 2 合同又规定 Pagefind 的 npm/pnpm 消费者验证。宿主工具版本不能替代项目锁文件及版本约束。

决策建议（未实施）：Native Package Manager + Shared Storage，pnpm 优先原生 CAS，按版本验证 GVS；npm 共享下载缓存但保留原生 node_modules 布局及 npm ci；Bun GVS 可选，不冒充 npm/pnpm 验收。不同 Store 格式与版本不强行合并。将普通工程和 PoC 工作区放在持久化磁盘，确保适用的链接式共享位于同一文件系统；真正的冷缓存、独立消费者测试按合同保留隔离，任务结束后按授权回收。

## 6. Multica 平台问题与 Native First

**Observed failure semantics**：task startup local EDQUOT → agent_error.provider_quota_limit，造成宿主资源错误与远程 provider quota 混淆。建议独立追踪：按 errno/操作阶段分类 local_resource_exhausted（候选命名，非现有 API）；给出资源域、可修复条件及无效重试约束；不把模型 fallback 当成修复。需用安装版本源码及合成故障复现后，才向上游提交精确 defect/PR；本案不直接改 Multica。

**Native lifecycle**：#47 已记录 Multica 0.14.0 固定版本 [CLI_AND_DAEMON](https://github.com/multica-ai/multica/blob/3d2dbf62a/CLI_AND_DAEMON.md#L398-L439)、[gc.go](https://github.com/multica-ai/multica/blob/3d2dbf62a/server/internal/daemon/gc.go) 与 native managed checkout/reuse/GC 边界。优先核对当前 patched daemon 的实际覆盖：managed worktree、local_directory、task TMPDIR、Agent 自建 /tmp、active/queued/failed/cancelled/completed 各生命周期。原生 GC 不应被假设能回收所有外部脚本创建的目录；保留证据不等于保留可重建依赖，也不允许为触发 GC 伪造 done。THEB-51 markers PASS 不证明所有 Harness 的全生命周期 GC PASS。

**控制面设计**：将宿主预检作为运行准入（按实际资源域和任务需求，而非无关全局 Gate）；将安装、工作区、证据策略通过现有工具与 native skills/运行入口落实；提示词不是权限隔离，先测实际行为再决定是否需要额外执行层约束。禁止跨任务错误分类导致盲目 fallback、重复 dispatch 或额外付费。

## 7. 永久修复候选及验收（TODO，不是实施授权）

| ID | 工作项 | 验收证据 |
|---|---|---|
| ENV-01 | 读取现有 devbox 工具真实源码、策略、实际安装 metadata | 记录各 Harness 入口、包管理版本、store/cache、工作区设备号；不泄露凭据 |
| ENV-02 | Native shared store，常规实验工作区脱离 tmpfs | 同版本同 lockfile 两个独立 Worktree 的 block/inode 增量、hardlink/实际共享证据；native build/test 一致 |
| ENV-03 | 健康检查覆盖有效 block quota、全局空间、inode、可写性 | 合成 EDQUOT 与 ENOSPC 可区分；缺少 quota readback 为 UNKNOWN，不误报 OK；按真实 runtime uid/mount 检查 |
| ENV-04 | Evidence / workspace / cache 分类与回收 | 活跃任务、未提交/未推送、冻结取证禁止清除；先 dry-run、校验和、显式授权；可重建依赖仅按明确生命周期回收 |
| ENV-05 | 多 Harness 实际采用/越界检测 | Cursor、Claude、OMP、Codex、agy 等逐个有界测试（按实际支持）；验证子进程及文件差分，不仅检查 prompt |
| ENV-06 | 原生 npm/pnpm 兼容性与冷缓存例外 | 原生版本、锁文件、install scripts、布局、失败负例不漂移；隔离实验有 owner/run/TTL 与保全清单 |
| ENV-07 | Multica 分类与恢复 | 合成 host EDQUOT 不判 provider quota；无盲重试，宿主恢复后有界重新调度；不重复成功 lane |
| ENV-08 | 原生 GC 能力验证 | 关联 #47 WT-01/02/03；记录真实生命周期及未覆盖目录；不改共享 GC TTL 以制造 PASS |
| ENV-09 | 成本/资源回归数据 | 新 Worktree 增量字节/inode、峰值 quota、安装耗时、cache hit、回收滞后、失败/人工干预；对照同任务同版本，结果未知 |

Owner 明确拒绝临时提高 quota；后续方案优先修存储管理及生命周期，不通过扩大 tmpfs、禁用 tmp.mount 或重启掩盖故障。本次没有执行清理、配置变更、代码改造或 Agent dispatch。DevBox 工具真实仓库/实现路径待确定，修复应在相应独立工程进行；不将产品代码与宿主工具或 Multica upstream PR 混合。

## 8. Suntory 恢复边界与 Case Study 结论

截至本案快照，THEB-52 仍需宿主永久修复及最小读写/运行验证，按既有授权边界有界重新派发；THEB-51 已有连续性证据，不重复；之后独立复审、N7 生效及条件释放 THEB-40/42。不得声称已解除阻塞、已永久修复或全部 Stage 2 通过。历史残留的全量清理或后续基准不应自动扩大 W1 Gate；必要的实际资源安全由 Owner 明确确认。

可复用的结论：在多 Agent 工程中，宿主资源是调度与交接可靠性的一部分。共享安装能力的部署、运行入口实际采用、可观测的资源准入、成果持久化与安全回收是不同的验收对象。模型选择、免费额度、PR 治理及成功的单个 PoC 都无法替代它们。当前结论仅针对已观测故障，不是对 Multica 平台所有版本或所有 Agent 的普遍归因。

## 9. 后续材料

继续将实机实现读回、目录责任映射、去重前后实际容量、原生 GC 证据与独立复审追加到 #28 / #47，Benchmark 数据引用 #31。原始终端报告在 Owner 对话中，公开文档只保留脱敏摘录，未将完整宿主日志、凭据、私有环境路径或完整进程环境上传。发表前须独立审核及 Owner 确认。

## 10. 远程审计归档（2026-12-10）

本案例的长期证据与 Multica V3 验证摘录应收束到 GitHub 上的 **`audit-and-analysis`** 归档分支（Master Index：`docs/MASTER-INDEX.md`），以固定 commit SHA 引用，不依赖本地 worktree、Agent session 或 `/tmp` 暂存作为唯一来源。大规模宿主/分支 Cleanup 前须满足该分支上的 Cleanup Readiness 清单（见归档分支 `docs/_meta/completeness-report.md`）。
