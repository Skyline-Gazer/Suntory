# 21 — 历史清理对账与保全协议（Historical Cleanup Reconciliation）

**工作包**：WP-09 §12（步骤 I–K）与阶段 A/B 衔接  
**当前状态**：**`PHASE_A_NOT_EXECUTED`**（阶段 A 仅完成全部 `3,276` 个目录的只读清点与分类登记，**零文件被删除、移动或重置**）。

---

## 1. 阶段 A → 阶段 B 历史清理强制衔接顺序

1. **禁止未过认证先清理**：严禁在 `devbox-clean` 通过 WP-09 独立安全资格认证（步骤 E–H）之前，运行自动化或批量历史删除。
2. **先保全、后清理、再复验**：
   - **`CAT_1_DIRECT_SAFE_DELETE`**（74 个目录：`/tmp` `2.46 GiB`、`home` `1.23 GiB`）：在 Phase B 持锁执行前，仍须在线复核 `git ls-remote`（对 Git 目录）与 `/proc` 活跃句柄（含 `/tmp/.pnpm-store` 无活跃 `pnpm` 进程），随后回收。
   - **`CAT_2_COMMIT_PUSH_THEN_DELETE`**（2 个目录：`home` `104.33 MiB`）：先由 Owner 或授权执行者逐一审查 `git diff`，确认无敏感信息且位于授权分支后完成 `commit + push` 远端保全，复核远端 SHA 可达后再转入 `CAT_1`。
   - **`CAT_3_PRIVATE_ARCHIVE_THEN_DELETE`**（61 个目录：`/tmp` `7.10 GiB`、`home` `16.22 GiB`）：严禁盲目 `git push --all` 或上传合成验证产物至公开远端！统一先剥离可重建的 `node_modules`/`dist`/`.astro`，将非可重建源码、本地独有提交（`git bundle`）与脱敏 Evidence 打包为私有归档存至 `~/.local/state/devbox/backups/historical-archive-20261204/`（`ext4`）并校验档案 SHA-256，获 Owner 确认后再删除原目录。
   - **`CAT_4_MUST_RETAIN`**（121 个目录：`home` `13.76 GiB`）：主仓、活进程占用目录（含 `theb-9` 5 个 `astro dev`）、活跃/阻塞/`in_review`/Stage 2 Multica 目录**全部原地保留**。
   - **`CAT_5_UNKNOWN_OWNERSHIP`**（3,018 个目录，绝大多数为 `/tmp` 零散临时/隐藏/工具小目录与 `theb-18-sp11`）：**Fail-Closed 保留**，待 Owner 分拣或确认归属后再另行授权。
3. **清理后必须核验**：
   - 核验 `/tmp` 用户配额恢复正常、真实写入探针返回 `WRITE_PASS`、`devbox-disk-check` 退出码归 `0`；
   - 核验全部 `CAT_4` 主仓与 `sentinel` 文件完好无损；
   - 持久化保存清理前后的 `df -h`、`df -i`、`Q_GETQUOTA` 与 `audit-trail.jsonl` 对账回执。
