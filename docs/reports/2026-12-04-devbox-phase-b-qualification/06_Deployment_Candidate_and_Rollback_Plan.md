# 候选部署方案与回滚预案 (Deployment Candidate & Rollback Plan)

- **当前状态**: `LOCKED_PENDING_OWNER_APPROVAL`（本文件仅作为 Phase B 候选交付方案，**尚未执行任何宿主机部署**）

## 1. 候选部署顺序 (待 Owner 批准后执行)

1. **备份当前宿主机基线**：将 `~/.local/lib/devbox/`、`~/.local/bin/devbox-*`、`~/.config/devbox-env/config.toml` 完整归档至独立备份目录并记录 SHA-256。
2. **分组件灰度部署**：
   - 先部署 Builder A (`devbox-disk-check` + `disk_probe.py`)，仅运行只读探测确认 `/tmp` `usrquota` 告警与非 0 退出码正常。
   - 再部署 Builder B (`devbox-install` + `install_engine.py`) 与 Builder D (`workspace_tmp_policy.toml`)，在 `~/workspace/tmp` 验证隔离安装。
   - 最后部署 Builder C (`devbox-clean` + `clean_safety.py`)，保持自动清理关闭 (`auto_whole_dir_delete = false`)，仅开放 `--dry-run` 扫描与在线复核。
3. **历史清理前置门禁**：仅在 Owner 书面批准 [04_Complete_Candidate_Reclamation_Manifest.json](./04_Complete_Candidate_Reclamation_Manifest.json) 中的具体批次后，先对 `CAT_3` 执行私有归档 + 解压恢复验证，再对通过实时在线 `ls-remote` 与 `/proc/*/fd` 复核的 `PROVISIONAL_RECLAMATION_CANDIDATE` 分批执行。

## 2. 回滚预案 (Rollback Plan)

- 若任一组件出现异常，立即恢复备份的基线文件（SHA-256 锚点：`policy.py` `c347e957...`、`devbox_disk_check.py` `5cce72e2...`、`devbox_install.py` `e91e3bab...`、`devbox_clean.py` `cd5e5d2b...`），并移除新增模块 (`disk_probe.py`, `install_engine.py`, `clean_safety.py`, `lifecycle_integration.py`)。
- 若私有归档已生成，归档文件与 `.manifest.json` 保留在持久化 `ext4` 归档目录中，可按逐文件 SHA-256 清单原样恢复。
