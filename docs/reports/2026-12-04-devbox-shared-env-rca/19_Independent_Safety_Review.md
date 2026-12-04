# 19 — 独立安全复审门禁（Independent Safety Review Gate）

**工作包**：WP-09 §11  
**当前阶段**：Phase A（已完成源码级只读审计与安全契约设计；Phase B 独立安全复审尚未执行）  
**门禁结论**：**`BLOCKED / NOT_VERIFIED` — 禁止在现阶段启用任何无人值守或自动删除。**

---

## 1. Phase A 只读源码审计裁决（`CONFIRMED`）

- 现存 `~/.local/lib/devbox/` 实现**未通过**安全审计，检出 **7 项 P0 级缺陷（`SRC-01`..`SRC-07`）与 3 项 P1 级缺陷（`SRC-08`..`SRC-10`）**（详见 `14_DevBox_Tool_Source_Audit.md`）。
- 仅凭静态代码审查、帮助命令或一次正常跑通，**绝不构成**清理工具或 Worktree Finalizer 的上线资格。

---

## 2. Phase B 独立 Reviewer 九项硬性验收清单（上线前必过）

任何由 Builder 实现的 DevBox 工具改动，**严禁 Builder 自行批准上线**，必须由满足 N5 独立性的 Reviewer 逐项完成以下 9 项核验并附真实命令、输出、退出码与源码 SHA：

1. **源码与完整调用链审阅**：逐行核对 `~/.local/bin/devbox-*`、`~/.local/lib/devbox/*.py`、`systemd` 单元及 Multica 入口。
2. **路径安全与并发控制审阅**：验证 allowlist、`lstat`/`st_dev`/`st_ino`、无 symlink 逃逸、`flock` 锁作用域及崩溃恢复。
3. **独立执行正向及负向验收套件**：独立在隔离合成夹具上重跑 `16_Tool_Qualification_Test_Deck.md` 全部 18 类 `devbox-clean` 测试与 `devbox-install`/`devbox-disk-check` 测试（**Bot `APPROVED` 或作者自报不替代独立实跑**）。
4. **外部 Sentinel SHA-256 核对**：比对全部拒绝路径测试前后，白名单外 sentinel 文件与共享缓存目录 SHA-256 100% 一致。
5. **Dry-Run / Apply 一致性核对**：验证 `plan_id` 绑定、修改 `HEAD` 或替换 inode 后旧计划必拒、异常中止四分清单完整。
6. **真实远端保全与恢复能力核对**：验证远端不可达 fail-closed、`git stash` 拒绝、以及清理后从远端/私有归档无损恢复的能力。
7. **失败保持 Fail-Closed**：验证 Multica 离线、配额未知、权限不足时一律拒绝删除或报警，不静默放行。
8. **未覆盖清理入口排查**：确认不存在绕过 `devbox-clean` 互锁的隐藏 cron/脚本/定时器，且 Multica Native GC 的 14 天边界已有前置保全约束。
9. **部署一致性核对**：确认本机实际运行的脚本字节与已验收源码 Git Commit SHA 100% 匹配。

**阻断规则**：上述任一项为 `NOT_VERIFIED` 或存在 P0 缺陷或删除范围无法确认时，**自动删除必须保持关闭（`BLOCKED`）**。
