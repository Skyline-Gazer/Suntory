# C0 — 权限与基线核验报告 (Authority & Baseline Verification)

- **执行时间 (UTC)**: `2026-12-04T16:55:01Z`
- **门禁裁决**: **`C0_AUTHORITY_BASELINE_PASS`**

## 1. 冻结输入与清单完整性核验

- 派发提交 SHA: `91bda59bab30bebb73d6d6d10531775df573d37d`（4 份控制文档全部完整读取）。
- Phase B 交付提交 SHA: `9da7dda0ee0ba1ae57eda5e10ec5ef9ed4fe4ef2`。
- `SOURCE_FILES_SHA256.txt` 逐文件原始字节校验: **`30/30` 全部 `MATCH`**（exit `0`）。
- 离线归档核验（位于隔离 scratch 归档目录）: `devbox-v2-solidified.bundle` 与 `devbox-v2-solidified.tar.gz` 均 `OK`（exit `0`，V4 HEAD `c6056cad7f6ce655531820b87f99db75a7539b5a`）。

## 2. 宿主机环境、挂载与只读观测

- **系统与工具链**: `Linux 7.0.0-44-generic x86_64`, `Python 3.14.4`, `Node v24.22.3` (ABI `137`), `npm 11.19.1`, `Bun 1.4.4`, `pnpm`（系统/项目版本 `10.34.9` / `11.28.2` / `12.23.0`）。
- **挂载与容量**:
  - `/` (`/dev/sda2`, `ext4`, mount opts `rw`, 无 `usrquota`): `36,640,002,048 B` (`34.12 GiB`) 可用 (`71%` 已用，`31%` inodes)。
  - `/tmp` (`tmpfs`, mount opts `size=16430404k,nr_inodes=1048576,inode64,usrquota`): `80%` 已用，`88%` inodes，用户配额 `100.0%` 饱和。
- **Suntory 仓库基线（只读观测，零重置）**:
  - `origin/main` & `origin/dev`: `9df2a1a2ebe895c277ea267434476acff7758fd6` (`packageManager: pnpm@12.23.0`)。
  - 本地分叉工作树 `~/workspace/Suntory`: HEAD `923da07e4b897c3b0040c3647809bf9b6f302f09` (`packageManager: pnpm@11.28.2`, `engines.node >=26.13.0`)，4 个既有已修改文件未触碰。
- **生产 Multica Daemon（只读观测）**: 运行中（`Version: 0.14.1`, `Workspaces: 1`, 启动时间 `Fri Dec 4 20:40:20 2026`, `~/.multica/config.json` SHA-256 `734e2908d2fef26c8bf0203c298590f1e941a0e1aa4f14151b2b12f875f7099d`；未转储任何凭据）。
- **告警通道观测**: `journalctl --user` 可用；`/usr/bin/notify-send` 与 `DBUS_SESSION_BUS_ADDRESS` 存在，但无头会话下 `notify-send` 调用会超时（在 C4 实测中 3s 安全超时并自动降级为 `channels=journal`）。

## 3. 允许部署清单、基线哈希与私有备份恢复核验

- **私有备份路径（位于 `ext4`，权限 `0700`）**: `~/.local/state/devbox/backups/phase-c-baseline-20261204T165506Z/`
- **隔离恢复核验**: 完整复制至隔离恢复目录后执行 `sha256sum -c BACKUP_SHA256.txt`，**`11/11 OK`（exit `0`）**。
- **既有允许部署路径基线锚点**:

| 允许路径（脱敏） | 权限 | 基线 SHA-256 |
| :--- | :---: | :--- |
| `~/.local/bin/devbox-disk-check` | `0775` | `a6a622fde245834dcfb4cee33a08d8e4b9d1c5d603bd03e02ad78135d5731a44` |
| `~/.local/bin/devbox-install` | `0775` | `508bf7da36ec4791a810344ba4a0b1763628c659d414de9799411cc3ca4e0f1c` |
| `~/.local/bin/devbox-clean` | `0775` | `a044404a9e6a908018fa27c6750a43ce0199ef4290fb2d7184c18a3ece5eebdd` |
| `~/.config/systemd/user/devbox-disk-check.service` | `0664` | `6278bd0b2f9654e483ece7f3e262e27dcd54b26ef13cfa50f1db6bd36ebf6590` |
| `~/.config/systemd/user/devbox-disk-check.timer` | `0664` | `63e483e8ee783bb36212da63690a73a06846c5814e9a93be08540da56e34bbee` |
| `~/.local/lib/devbox/{__init__,policy,devbox_disk_check,devbox_install,devbox_clean}.py` | `0664`/`0775` | **作为不可变旧基线全程保留未修改** |
| `~/.config/devbox-env/config.toml` | `0664` | `dd3d01a578e66bfb1805981f5bf6a5772428da2e3b4d54791e21d2b481aa6425`（全程未修改） |
