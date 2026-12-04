# 独立安全审查报告 (Independent Safety Review Report)

- **审查对象**: 隔离仓库 `devbox-v2` (`87bba7b5b71dede2bb09546aebc2778b28896d1b`) 及 [04_Complete_Candidate_Reclamation_Manifest.json](./04_Complete_Candidate_Reclamation_Manifest.json)
- **审查结论**: **`DEVBOX_PHASE_B_QUALIFICATION_REVIEW_READY`**

## 1. WP-09 安全与隔离硬性约束核验

| 核验项 | 结果 | 核验依据 |
| :--- | :--- | :--- |
| **宿主机零污染** | `PASS` | `~/.local/lib/devbox/{__init__.py,policy.py,devbox_disk_check.py,devbox_install.py,devbox_clean.py}` SHA-256 与基线完全一致；`~/.local/bin/`、`~/.config/devbox-env/`、`~/.config/systemd/` 零修改。 |
| **历史目录与 `/tmp` 零删除** | `PASS` | 全部破坏性测试仅在 `scratch/r7_phase_b/` 合成夹具内执行，外部哨兵目录树 SHA-256 前后一致。 |
| **D1 存储边界隔离** | `PASS` | `~/workspace/tmp` (`ext4`, `dev=2050`) 仅用于可回收临时文件；持久化 store、凭据、唯一 Git 对象、必要证据被 `is_allowed_in_wipeable_tmp()` 显式拒绝。 |
| **D2 绕过诚实标注** | `PASS` | 未宣称全局强制拦截，明确将直接原生调用、绝对路径调用与子进程安装标注为 `UNCOVERED`。 |
| **D3 Multica GC 互斥限制** | `PASS` | 未将脚本 `flock` 误当作 Multica 互斥证明；`check_multica_interlock()` 对在线 Multica 托管目录显式拒绝自动整目录删除 (`MULTICA_NATIVE_GC_MUTEX_UNPROVEN`)。 |
| **D4 清理安全门禁** | `PASS` | 覆盖 `/proc/self/mountinfo` 同设备 bind mount、`O_NOFOLLOW`+`(st_dev, st_ino)` TOCTOU、`git ls-remote` 祖先校验、stash/嵌套 `.git`/`.env`、私有归档恢复校验及四入口统一 `--plan-id` 约束。 |
| **D5 3,276 对象全量清单与边际容量** | `PASS` | `3,276` 对象 100% 覆盖；`CAT_1` 全部 74 项重标为 `PROVISIONAL_RECLAMATION_CANDIDATE`；保留集优先 `du -sx` 计算出真实边际可释放空间（`CAT_1` `2.997 GiB`、`CAT_2` `0.102 GiB`、`CAT_3` `22.179 GiB`），`CAT_3` 归档预估 `2.535 GiB` 满足 `29.854 GiB` `ext4` 可用余量。 |
| **D6 多版本实测与零硬编码** | `PASS` | 动态扫描实际 `pnpm` (`v3`/`v10`/`v11`/`v12`)、`Bun` (`1.4.4`)、`npm` (`11.19.1`)、`Node` (`v24.22.3` ABI `137`)，无未实测硬编码映射。 |

## 2. 仍保持锁定的风险与边界 (Locked Boundaries)

1. 宿主机工具链部署 (`~/.local/bin/`, `~/.local/lib/devbox/`, `~/.config/devbox-env/`, `~/.config/systemd/`) **仍锁定**。
2. 3,276 项历史工作区与 `/tmp` 文件清理 **仍锁定**（须 Owner 审批具体范围并在执行前完成在线 `ls-remote` 与实时进程复核）。
3. Multica 自动生命周期清理集成 **仍锁定**（在未建立跨进程 GC 互斥前不得开启自动整目录删除）。
