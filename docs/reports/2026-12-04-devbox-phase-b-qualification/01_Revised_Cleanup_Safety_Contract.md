# 修订版清理安全合同 (Revised Cleanup Safety Contract)

## 1. 统一 Fail-Closed 入口约束

`devbox-clean` 所有变更与清理入口（`apply`、`tmp-clean`、`prune`、`finalize`）强制共享同一套 Fail-Closed 安全合同：

1. **执行令牌 (`--plan-id`) 强制校验**：除 `--dry-run` 外，所有变更入口必须提供由当前状态目录 (`plans/<plan_id>.json`) 签发的有效 `--plan-id`，缺失或失效一律以退出码 `2` (`PolicyError`) 拒绝执行。
2. **D3 Multica 互锁护栏**：在未与 Multica Daemon 调度器及 Native GC 建立可靠互斥前，`check_multica_interlock(..., auto_delete=True)` 对命中 `~/multica_workspaces` 的在线托管目录一律返回 `MULTICA_NATIVE_GC_MUTEX_UNPROVEN` 并拒绝自动整目录删除。

## 2. D4 文件系统与 TOCTOU 安全门禁

1. **同设备 Bind Mount 检测**：清理前解析 `/proc/self/mountinfo` (`parse_mountinfo` / `contains_nested_mount`)，若目标路径本身或任意子路径存在挂载点（含同设备 bind mount），立即阻断。
2. **删除期 TOCTOU 防替换**：通过 `os.open(path, O_RDONLY | O_DIRECTORY | O_NOFOLLOW)` 与 `os.fstat(fd)` 校验 `(st_dev, st_ino)` 是否与计划阶段一致；发生目录替换或符号链接替换时抛出 `SafetyViolation` 并中止。

## 3. D4 Git 与远端保全门禁

1. **工作区洁净度**：`git status --porcelain=v1 --ignored` 不得存在未提交变更、未跟踪文件，且对 `??` 与 `!!` 中的敏感文件（`.env`、`.npmrc`、`.pypirc`、`.netrc`、`.git-credentials`，排除 `*.example`/`*.sample`/`*.template`）阻断。
2. **隐藏状态阻断**：存在 `git stash list` 非空、嵌套 `.git` 仓库（排除根 `.git` 与 `node_modules`）、或 `.gitmodules` 子模块时一律阻断。
3. **在线远端祖先校验**：执行 `git ls-remote origin` 并结合 `git merge-base --is-ancestor HEAD <remote_sha>`，未推送至远端的本地提交一律判定为 `UNPUSHED_OR_UNREACHABLE_HEAD` 阻断。

## 4. 私有归档与真实恢复验证

对 `CAT_3` 候选对象执行删除前，必须通过 `create_and_verify_private_archive()`：
- 排除可再生目录（如 `node_modules`），生成 `.tar.gz` 与包含逐文件 SHA-256 及归档总 SHA-256 的 `.manifest.json`。
- 在独立临时目录执行真实 `tarfile.extractall(..., filter="data")` 解压恢复测试，逐文件比对 SHA-256 一致后方可视为归档验证通过。
