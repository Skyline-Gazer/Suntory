# V3 准备轨 A — THEB-46 交付索引

**性质**：准备产物 only；不修改产品代码、不触碰 `poc/shared-poc/toolchain` 实现。

**权威**：GH #15 `7404302785`（OD-06 Option C）+ #42 `7403355720`（V3 冻结基线）。  
**冻结 pstack**：[`cursor/plugins@ee0b0d82`](https://github.com/cursor/plugins/tree/ee0b0d82edfc0b352f78943a4703b7866d0f98e6/pstack) v0.15.50 MIT（Trim/Adapt/Native 注入；禁 wholesale pstack 复制）。

| 产物 | 路径 |
| --- | --- |
| Builder `verify-lockfix` 技能 | [`skills/verify-lockfix/SKILL.md`](skills/verify-lockfix/SKILL.md) |
| Lane 治理守则 | [`governance/lane-governance.md`](governance/lane-governance.md) |
| pstack 源/许可清单 | [`source-license/pstack-pin-ee0b0d82.md`](source-license/pstack-pin-ee0b0d82.md) |
| 交付校验和 | [`SHA256SUMS`](SHA256SUMS) |

## 校验（manifest cwd）

`SHA256SUMS` 内路径相对于 **本目录** `docs/v3-prep/track-a/`。须在 manifest 所在目录执行（fail-closed）：

```bash
cd docs/v3-prep/track-a && set -o pipefail && sha256sum -c SHA256SUMS
```

勿在仓库根目录直接 `sha256sum -c docs/v3-prep/track-a/SHA256SUMS`（会按根路径解析相对项而报缺失）。

设计背景（只读，报告分支 `docs/multica-suntory-v3-review-2026-12-04`）：[10_Role_Skills](https://github.com/Skyline-Gazer/Suntory/blob/docs/multica-suntory-v3-review-2026-12-04/docs/reports/2026-12-04-multica-suntory-v3/10_Role_Skills.md)、[06_LOCKFIX_Forensics](https://github.com/Skyline-Gazer/Suntory/blob/docs/multica-suntory-v3-review-2026-12-04/docs/reports/2026-12-04-multica-suntory-v3/06_LOCKFIX_Forensics.md)。