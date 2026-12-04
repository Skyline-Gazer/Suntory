# H1 阶段 0 准备交付索引

状态：STAGE_0_PREPARATION_ONLY。Owner 已批准阶段 0 的准备工作，不批准后续实施、合并、关闭旧 PR、修改任务状态/权限/凭据/Runtime、主机清理、新模型运行或 W1 释放。本文属于独立历史/实施草案，不是当前产品行为或生效合同。

## 授权记录

2026-12-04 Owner 明确批准：修复 PR #46 五项审查意见（不合并）；准备最小 N7 勘误及 GitHub 授权记录；修正 THEB-40、THEB-42 开工规格草案；准备最小权限隔离实施及验证清单；准备旧 LOCKFIX 归档清单（不执行关闭/删除）；准备宿主机只读检查及 W0 历史核销清单。其他权限不变，不释放 W1。

输入：[最终实施报告](https://github.com/Skyline-Gazer/Suntory/blob/56c9634f2bb97f41675508e98fca9ccd71926a4e/docs/reports/2026-12-04-neon-owner-premise-reconciliation/02_Final_Implementation_Readiness.md)。H1 指轻量自动任务编排加 Owner 授权正式代码交付；N7 是恢复所有权合同；W1 是首批候选主题修复工作包。所有文件均为待批准的实施输入。

| 文件 | 用途 |
|---|---|
| [01_N7_Erratum_Draft.md](01_N7_Erratum_Draft.md) | 可签署的最小合同替换条款及生效条件 |
| [02_THEB-40_Taxonomy_Identity_Legacy.md](02_THEB-40_Taxonomy_Identity_Legacy.md) | 分类、Feed 身份、旧内容处理的测试驱动开发草案 |
| [03_THEB-42_Pagefind.md](03_THEB-42_Pagefind.md) | 搜索模块及消费者安装验收归属草案 |
| [04_Permission_and_Orchestration_Checklist.md](04_Permission_and_Orchestration_Checklist.md) | 最小权限与编排、模型资格验证清单 |
| [05_LOCKFIX_Archive_Plan.md](05_LOCKFIX_Archive_Plan.md) | 旧路线证据保全、归档建议，不执行 |
| [06_Host_and_W0_Reconciliation.md](06_Host_and_W0_Reconciliation.md) | 宿主机只读检查及历史账实核销 |

PR #46 修复头 [a121c8b8](https://github.com/Skyline-Gazer/Suntory/commit/a121c8b88b533312022b352a734121c2dcb3d906)；案例移至根目录 case-studies，产品文档索引恢复原样。串行派发约束、术语、规范唯一来源四条旧线程已由 Bot 解决。第五条全仓库链接检查由 [CI Node 22 job](https://github.com/Skyline-Gazer/Suntory/actions/runs/47314502072/job/144977944648) 实际运行：测试合并提交 a16b8394cc8ec8341849431775a2ec124e7b5b15，候选头 a121c8b8 与 dev f3f1c085，输出 Link check passed: 32 Markdown files. 已回帖证据，独立线程最终状态须再读回，不自行签收。未合并。二次复审发现审批权限、既有规范与案例索引的表述问题，已追加修正 [51493452](https://github.com/Skyline-Gazer/Suntory/commit/51493452b1c2b46e46928f0816e3f7112349c4cb)；最新头必须重新接受 CI 和 Bot 复审，不能沿用前一头的通过结果。无本地 checkout；环境 DNS 不通且 pnpm 不存在，使用已有 CI 而非伪造本地通过。

## 后续授权顺序

可先评审勘误、选择权限路径、审阅 PR #46、澄清规格、归档清单；彼此无必要串行依赖。阶段 1 另批实际凭据/规则/角色配置及 PR 处置；阶段 2 另批隔离实测；阶段 3 独立复核与目标分支初始化；阶段 4 单独批准两个工作包开工。任何不明项只阻塞实际相关范围。阶段 0 不构成这些授权。
