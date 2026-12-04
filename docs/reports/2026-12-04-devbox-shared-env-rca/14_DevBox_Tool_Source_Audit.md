# 14 — DevBox 工具源码级安全审计（WP-09 DevBox Tool Source Audit）

**工作包**：WP-09（P0 安全与执行保障）  
**审计范围**：`~/.local/bin/devbox-{install,clean,disk-check}`、`~/.local/lib/devbox/{policy,devbox_install,devbox_clean,devbox_disk_check}.py`、`~/.config/devbox-env/{config,verification}.toml`、`~/.config/systemd/user/devbox-disk-check.*`  
**审计结论**：**存在多项 P0 级安全与可靠性缺陷，禁止直接用于无人值守或 Multica/systemd 自动删除。**

---

## 1. 源码级 P0 / P1 缺陷逐行清单（`CONFIRMED`）

| 缺陷 ID | 严重度 | 文件与精确行号 | 漏洞 / 缺陷描述 | 实际安全与工程后果 |
|---|---|---|---|---|
| **SRC-01** | **P0** | `devbox_clean.py:568-665` (`cmd_apply`) | **无任何并发文件锁**：两个 `devbox-clean apply` 进程或 `devbox-clean` 与 Multica Native GC 可同时扫描并删除同一 worktree。 | 竞态条件下可能损坏 Git `worktrees` 管理目录或误删刚重新派发的任务目录。 |
| **SRC-02** | **P0** | `devbox_clean.py:579-614` (`cmd_apply`) | **Dry-Run 与 Apply 无计划绑定，且缺设备/inode TOCTOU 复核**：`cmd_apply` 现扫现删，不消费 `dry-run` 生成的带 `plan_id` 清单，且在调用 `git worktree remove` 前不重新核对目标目录的 `(st_dev, st_ino)` 身份。 | 若目录在检查后被软链接或新工作目录替换，无设备/inode 复核会执行错误目标。 |
| **SRC-03** | **P0** | `devbox_clean.py:188-321` (`classification`) | **完全不查询 Multica 任务/运行态**：既不查 `running` / `queued` Run，也不查待接管、重启恢复或本地依赖关系，只看 `/proc` 与 `600s` mtime。 | 排队尚未启动的任务目录（无活跃进程且 mtime > 10m）会被误判为 `SAFE` 并直接删除！ |
| **SRC-04** | **P0** | `devbox_clean.py:299-309` | **伪远端保全核验**：仅查本地 `git branch -r --contains`（依赖过期本地远程跟踪缓存），不查 `git stash list`，不在线核验 `git ls-remote` 远端真实可达性；远端不可达时既未失败关闭也未核对唯一 Git 对象。 | 本地 `origin/*` 过期或远端分支已被 force-push/删除时，仍会误判"已远端保全"并删除本地唯一副本；有 `stash` 的 worktree 亦会被当成干净目录直接删掉。 |
| **SRC-05** | **P0** | `devbox_clean.py:791-828` (`cmd_tmp_clean`) | **`rm -rf --` 缺少挂载边界、Symlink 逃逸及 TOCTOU 防护**：未校验 `/tmp` 下目标是否为指向外部的 symlink 或挂载点，未比对 `(st_dev, st_ino)`，无并发锁，仅凭模式+24h 年龄直接 `rm -rf`。 | 攻击或异常链接场景下存在越界或竞态误删风险；且默认跳过所有 `.` 开头目录导致 `/tmp/.pnpm-store` 永久漏清。 |
| **SRC-06** | **P0** | `devbox_clean.py:118-153` (`process_users`) | **未扫描 `/proc/<pid>/fd` 打开文件描述符**（`tmp_live_paths` 扫了 `fd`，但 worktree 级的 `process_users` 漏了 `fd`！），且不识别进程组/任务租约。 | 仅持有目标目录内日志文件或锁文件句柄、但 `cwd` 已切换的进程不会被识别为占用者。 |
| **SRC-07** | **P0** | `devbox_disk_check.py:21,34-43,77` | **磁盘探针结构性盲区与恒定成功退出码**：① 只查 `P.HOME` 根盘，完全不查 `/tmp`、`usrquota`、inode 与实际可写性；② `LEVELS` 硬编码 `95/90/85`，忽略配置文件里的 `high_pct`/`critical_pct`；③ 恒定 `return 0`，故障窗口亦报 `OK`。 | 在 `/tmp` `EDQUOT` 导致 `THEB-52` 启动失败的同一分钟，探针仍返回 `level=OK` 和退出码 `0`。 |
| **SRC-08** | **P1** | `devbox_install.py:289-300`, `policy.py:328,349,438` | **`devbox-install` 跨盘盲区与版本截断**：① 仅检查 `/` 容量，不拦截 `tmpfs` 安装；② `policy.py:349` 截断 `packageManager` 版本号；③ `policy.py:328` 硬编码 `store/v10` 漏掉实机 `store/v11`；④ `flock` 仅覆盖 `bun-gvs`，未覆盖 `pnpm`/`npm`。 | 允许 Agent 在 `/tmp` `tmpfs` 无阻拦执行重依赖安装；跨版本包管理器不一致风险未被拦截。 |
| **SRC-09** | **P1** | `devbox_clean.py:550-565` (`backup_untracked`) | **备份覆盖与权限隐患**：`backup_untracked` 按时间戳+目录名写备份，未校验敏感文件拦截顺序（仅在调用方 `cmd_apply:598` 才阻断）且未剥离或脱敏，备份失败无原子回滚。 | 未经独立入口调用时可能把敏感文件复制进状态备份区。 |
| **SRC-10** | **P1** | `~/.local/lib/devbox/` 无 Git 管理 | **源码与部署版本无 SHA 绑定**：工具直接在用户目录手工修改，无 Git commit 锚定与签名/校验清单。 | 无法通过 WP-09 §11 第 9 项"部署版本与已验收源码 SHA 一致"核验。 |
