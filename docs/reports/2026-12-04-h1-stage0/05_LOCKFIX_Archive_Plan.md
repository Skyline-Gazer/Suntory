# 旧 LOCKFIX 路线归档清单（准备，不执行）

状态：STAGE_0_PREPARATION_ONLY。Owner 已批准阶段 0 的准备工作，不批准后续实施、合并、关闭旧 PR、修改任务状态/权限/凭据/Runtime、主机清理、新模型运行或 W1 释放。本文属于独立历史/实施草案，不是当前产品行为或生效合同。

LOCKFIX 是旧共享恢复记录并发修复专项。依据最终共识，待 Owner 单独授权后停止后继编码并关闭归档 PR #45；不合并、不删历史。现时读取：

| 对象 | 状态/精确版本 | 保全与拟议处置 |
|---|---|---|
| THEB-38 | blocked | 原失败域保留，不重置 |
| [PR #40](https://github.com/Skyline-Gazer/Suntory/pull/40) | open / 未合并，63eae7b9c194954cf1fdb9c8dbd96f979c722399 | 原尝试证据保留 |
| [PR #43](https://github.com/Skyline-Gazer/Suntory/pull/43) | open / 未合并，e7a9214283765071cc8de18b829abb8fed3678b2 | 旧代码与测试保留 |
| THEB-46 / [PR #45](https://github.com/Skyline-Gazer/Suntory/pull/45) | in_review / open，d583a88d2aff7a3bbc664f4d16d26753d2a97236 | 8 条旧线程已解决为历史证据；缺合格独立复审，不宣称验收。建议授权后关闭，不追加旧专项复审。 |
| THEB-47 | in_review | deck v2 及候选自报权威反例、实际混路证据保留；未独立终审，不宣称通过 |
| THEB-48 | todo；此前零运行 | 尚未启动；本轮不改变状态/依赖，后续授权才正式停派 |
| THEB-49 | blocked | agy 根因未定，保留取证、不重试 |
| [PR #44](https://github.com/Skyline-Gazer/Suntory/pull/44) | open，8f95d757d6271292afeab2e67255ecbb0f8675cf | 历史 V3 审计与 Case Study 保留，不修改 |

授权前再读所有精确头、Run、wakeup、未推工作、证据清单。正式归档不能自动证明历史任务成功，不用 done/PASS 伪装取消；候选通用 TDD/验证资产可后续另行摘取，不能把旧锁实现带入 W1。任何删除、关闭、取消、任务状态更新、清理和 PR 合并都不在本次权限。保留现有活动协调路由直至正式迁移。
