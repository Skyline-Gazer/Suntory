# 分组件隔离验证报告 (Component Qualification Reports)

- **基线快照 (`COMMIT_0`)**: `9d374d368104db944a9fc0ba90cb0dc3f5a9e4bc`
- **冻结测试集 (`FROZEN_TEST_SHA`)**: `1807a615be7c28dee302d630b9defbb22f8eb2af`
- **合并后全量回归**: `AFTER_PASS` (`Ran 12 tests in 1.938s`, `OK`, exit `0`)、`REGRESSION_PASS` (`Ran 12 tests in 1.999s`, `OK`, exit `0`)

## 1. 组件提交与验证汇总

| 组件 | 隔离仓库 Commit SHA | 修改/新增文件 | `BEFORE_FAIL` | `AFTER_PASS` / `REGRESSION_PASS` |
| :--- | :--- | :--- | :--- | :--- |
| **Builder A** (`devbox-disk-check`) | `2ec97d5dc22248e7b2cdc4c7190bf49a70531064` | `lib/devbox/disk_probe.py`, `lib/devbox/devbox_disk_check.py` | 复现线上 `/tmp` `EDQUOT` 误报：`level=OK root=75% used avail=29.9 GiB`（exit `0`）；`1` FAIL + `2` ERROR | `3/3 OK`（`0.111s`）；通过 `quotactl_fd` (syscall `443`) 精确识别 `/tmp` `usrquota` 与 `EDQUOT` 并返回非 0 退出码 |
| **Builder B** (`devbox-install` + D2 + D6) | `3987575f583f3a16aff625fd03cb6b0c6726a88b` | `lib/devbox/install_engine.py`, `lib/devbox/devbox_install.py` | `3` ERROR（缺少 `install_engine` 与 `tmpfs` 阻断） | `3/3 OK`（`1.144s`）；拒绝 `/tmp` `tmpfs`（exit `2`），实测 Node `v24.22.3` ABI `137`、`pnpm` `10.34.9`/`11.28.2`、`ext4` 硬链接 `st_blocks * 512` 零增量 |
| **Builder C** (`devbox-clean` + D3 + D4) | `098a5913118428abead9691782ccbd74f3d83127` | `lib/devbox/clean_safety.py`, `lib/devbox/devbox_clean.py` | `4` ERROR（缺少 `clean_safety` 与统一 `--plan-id` 阻断） | `4/4 OK`（`0.781s`）；覆盖 bind-mount、TOCTOU `O_NOFOLLOW`+`(st_dev, st_ino)`、`ls-remote`、stash/嵌套 `.git`/`.env`、归档恢复校验、Multica GC 互斥未证明拒绝自动整目录删除 |
| **Builder D** (`lifecycle` + D1 + D2) | `87bba7b5b71dede2bb09546aebc2778b28896d1b` | `lib/devbox/lifecycle_integration.py`, `config/workspace_tmp_policy.toml`, `templates/harnesses/*` | `2` ERROR（缺少 `lifecycle_integration`） | `2/2 OK`（`0.007s`）；验证 `~/workspace/tmp` (`ext4`, `dev=2050`) 边界与 7 类调用方模板 |

## 2. D2 绕过覆盖边界实测

| 调用路径 | 实际测试分类 | 说明 |
| :--- | :--- | :--- |
| `devbox-install` wrapper | `COVERED` | 强制 `tmpfs` 拒绝、store 锁与版本遥测 |
| 直接原生 `pnpm` / `npm` / `bun` 调用 | `UNCOVERED` | 未接管 PATH shim 或直接绕过时，wrapper 无法阻断 |
| 绝对路径二进制调用 | `UNCOVERED` | 例如直接执行原生绝对路径二进制，wrapper/Skill 无法拦截 |
| 子进程 (`child_process`) 安装 | `UNCOVERED` | 测试脚本或构建子进程内部直接拉起包管理器时不在 wrapper 覆盖内 |
