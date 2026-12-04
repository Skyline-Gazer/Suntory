# F4 — 固化源码可复现清单 (Source Reproducibility Manifest)

## 1. 固化版本与校验锚点 (V4 Final)

为兼顾公开评审分支的可审计性与宿主机凭据安全：
1. 完整、脱敏、零凭据的 V4 源码、测试套件、配置模板与 `VERSION.json` 已直接固化在本评审分支的 `solidified_source/` 目录下（全部 30 个文件通过 `0` 宿主机路径/凭据扫描）。
2. 完整 Git 历史包与源码归档 (`devbox-v2-solidified.bundle`、`devbox-v2-solidified.tar.gz`) 保留于隔离离线归档目录并由独立 Reviewer 完成解包校验。

| 制品 | 固定 SHA / SHA-256 |
| :--- | :--- |
| **隔离源码仓库 V4 HEAD Commit** | `c6056cad7f6ce655531820b87f99db75a7539b5a` |
| **Git Bundle (`devbox-v2-solidified.bundle`)** | `c112fe660f65cc0532cd1e4a523b0dd49a75542b2d30bc844117ebcc433bc58d` |
| **Source Tarball (`devbox-v2-solidified.tar.gz`)** | `38112a183d13b695cd6652f691b83033eed15ef6c88a885ebc52fa8ea900d675` |
| **逐文件校验清单** | [SOURCE_FILES_SHA256.txt](./solidified_source/SOURCE_FILES_SHA256.txt)（30 个文件，独立 Reviewer 解包 `sha256sum -c` exit `0`） |
| **版本元数据** | [VERSION.json](./solidified_source/VERSION.json) |

## 2. 隔离源码演进提交链 (Commit Chain)

| 阶段 | Commit SHA | 说明 |
| :--- | :--- | :--- |
| Baseline | `9d374d368104db944a9fc0ba90cb0dc3f5a9e4bc` | 宿主机原始基线快照 |
| Frozen Deck | `1807a615be7c28dee302d630b9defbb22f8eb2af` | 初始冻结测试甲板 (`BEFORE_FAIL`) |
| Component A | `2ec97d5dc22248e7b2cdc4c7190bf49a70531064` | `disk_probe.py` + `devbox_disk_check.py` |
| Component B | `3987575f583f3a16aff625fd03cb6b0c6726a88b` | `install_engine.py` + `devbox_install.py` |
| Component C | `098a5913118428abead9691782ccbd74f3d83127` | `clean_safety.py` + `devbox_clean.py` |
| Component D | `87bba7b5b71dede2bb09546aebc2778b28896d1b` | `lifecycle_integration.py` + 模板与策略 |
| F1 Closeout | `ef4a86d9890a5a3d977c9942af871403712c35ac` | 完整 `T-CLN-01..18` & `T-DSK-02` 引擎与测试 |
| F3 Closeout | `151da64e2317d5c195ba35bc4e32e21d9738a7c1` | 真实 `pnpm 10/11/12`、`npm 11`、`Bun 1.4` 与 D2 shim 测试 |
| F5 Closeout | `e10b5b90ad581390e31fb41a74492704201e1120` | 真实 CLI 可调用性与维护窗口回收测试 |
| Solidify V1 | `cc927a958ac5763bf34bcd0a0f1671d768ce2b6c` | 去除硬编码路径 + `VERSION.json`（Round 1 独立复审输入） |
| Reviewer Fix V2 | `4b9e1834058ce91188c35f18bfa0b8d6cfa38d4b` | 修复 Round 1 全部 P0/P1 缺陷（Round 2 复审输入） |
| Reviewer Fix V3 | `74f8285a496f44fa8ed9abe960e90ab6d5663d02` | 消除 `bun-gvs` 双重 `flock` 死锁与 Round 2 P2 项（Round 3 复审输入） |
| **Final V4** | **`c6056cad7f6ce655531820b87f99db75a7539b5a`** | **修复单行测试隔离，独立 Reviewer Round 4 签收 `33/33 OK` (exit `0`)** |

## 3. 宿主机零修改基线证明 (Pre & Post Audit Identical)

| 宿主机基线文件 | SHA-256（全程未变） |
| :--- | :--- |
| `~/.local/lib/devbox/__init__.py` | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` |
| `~/.local/lib/devbox/policy.py` | `c347e95735e495c3ebefa37b4b9283ded8260711a0e73debc2aa052e3ed6e352` |
| `~/.local/lib/devbox/devbox_disk_check.py` | `5cce72e27ca6d09a9bae0b19b2337ff6beceddb5b28df364020dbdffbf9bd702` |
| `~/.local/lib/devbox/devbox_install.py` | `e91e3babd69f672ffa9c6218ffeca379777fdd0c83d99ac986d7549f4a6dcc90` |
| `~/.local/lib/devbox/devbox_clean.py` | `cd5e5d2b60c02d66ec1bbbdde1f207cb8c05538639324295dec18c2a8851a3fe` |
