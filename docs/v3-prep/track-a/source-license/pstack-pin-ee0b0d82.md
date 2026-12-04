# pstack 源 / 许可清单（冻结 pin）

| 字段 | 值 |
| --- | --- |
| Upstream | [cursor/plugins](https://github.com/cursor/plugins) |
| Commit | `ee0b0d82edfc0b352f78943a4703b7866d0f98e6` |
| Package path | `pstack/` |
| Declared version | `0.15.50`（`plugin.json`） |
| Root license | MIT — `pstack/LICENSE` blob `6b5400237fdf6545be0b8fae370d6f2fcff8fb25` |
| Copyright | Copyright 2026 Lauren Tan（LICENSE 原文） |

**Closure 规则**：凡 Trim/Adapt 进 Suntory V3 角色包的文件，须在本表或子表有 `blob_sha` + `license` 行；无闭合的行标 **PENDING**，不得标“全量完成”。**禁止 wholesale** 导入 pin 全树；PENDING / 未选入行不得进入 import 范围（见下表「未选入」类别）。

## 根与元数据（已闭合）

| Relative path | Blob (short) | License / terms |
| --- | --- | --- |
| `pstack/plugin.json` | `1e3a0862` | MIT（随仓库 LICENSE） |
| `pstack/LICENSE` | `6b540023` | MIT |
| `pstack/README.md` | `cbf5488c` | MIT（文档，随仓库） |
| `pstack/.gitignore` | `aafcb345` | MIT（随仓库） |

## V3 角色包 — 选定技能（方法来源，已读 blob）

来源审计与 GH #42 OD-04 对齐；**未**在本仓库复制 upstream 正文。

| Relative path | Blob (short) | Intended V3 pack | License |
| --- | --- | --- | --- |
| `skills/poteto-mode/SKILL.md` | `82a19417` | v3-steward-delivery / builder triggers | MIT |
| `skills/poteto-mode/worker.md` | `213fd63a` | （Trim：禁用 nested worker 默认） | MIT |
| `skills/poteto-mode/playbooks/bug-fix.md` | `0e9e734e` | v3-builder-delivery | MIT |
| `skills/poteto-mode/playbooks/feature.md` | `27d76a56` | v3-builder-delivery | MIT |
| `skills/poteto-mode/playbooks/session-pickup.md` | `fcde2b22` | v3-steward-delivery | MIT |
| `skills/architect/SKILL.md` | `0c1a1338` | v3-architecture-contract | MIT |
| `skills/architect/playbooks/tdd.md` | `ca6f24c9` | v3-builder-delivery（test-first 适配） | MIT |
| `skills/interrogate/SKILL.md` | `169f5b47` | v3-independent-review | MIT |
| `skills/blast-radius/SKILL.md` | `1f5c9514` | v3-independent-review | MIT |
| `skills/create-verification-skill/SKILL.md` | `140d033a` | verify-lockfix 方法母版 | MIT |
| `skills/maintain-verification-skill/SKILL.md` | `a2680b91` | verify-lockfix 维护 | MIT |
| `skills/reflect/SKILL.md` | `e7bcc3aa` | v3-steward-delivery | MIT |
| `skills/correct/SKILL.md` | `c45e06f4` | v3-steward-delivery | MIT |
| `skills/create-formal-verification-skill/SKILL.md` | `92f7aa4f` | v3-architecture-contract（按需） | MIT |
| `skills/principle-attack-the-premise/SKILL.md` | `5ee25b02` | v3-architecture-contract | MIT |
| `skills/principle-model-the-domain/SKILL.md` | `88ba012f` | v3-builder-delivery | MIT |
| `skills/principle-boundary-discipline/SKILL.md` | `95b2209c` | v3-builder-delivery | MIT |
| `skills/principle-sequence-verifiable-units/SKILL.md` | `3998185a` | v3-integration-verification | MIT |
| `skills/principle-experience-first/SKILL.md` | `5ea51741` | v3-integration-verification | MIT |
| `docs/harness/claude-code.md` | `2a59bc80` | harness 适配参考 | MIT |

> `principle-model-the-domain` blob 自 `skills/` 树 API 解析；若路径更名以 commit 树为准。

## PENDING — 未闭合依赖（须实施 import 前完成）

| 类别 | 说明 |
| --- | --- |
| `poteto-mode/scripts/**` | TypeScript + `bun.lock` + `watch-pr` 子树；含第三方 npm 传递许可 |
| `poteto-mode/playbooks/*`（未列入上表者） | autopilot/shipping/babysit 等默认 Poteto 编排 — V3 默认 Trim 掉，若引用须单列 |
| `skills/arena/**`、`automations/**`、`agents/**` | 未用于最小 Role Pack；若启用须全树许可闭合 |
| `cursor-team-kit` / 外部脚本 URL | SKILL 内 transitive 链接未在本 pin 实读 |
| `pause-safely`、`visual-parity` | 报告载明的猜测路径在 pin 上未证明存在 — 以 `playbooks/pause-safely.md`（`9d1c5f83`）为准列入 playbooks 扫描 |
| 其他 `skills/*`（50+） | 未选入 V3 最小包；batch import 前须扩展本表 |

## 传递依赖提示（PENDING 深度闭合）

- `poteto-mode/scripts/package.json` / `bun.lock`：须生成 SPDX 或 `license-checker` 报告归档到 Track B 证据。
- 图标 / `assets/**`：二进制资产许可与来源单独一行（未扫描）。

## 引用与合规

- 复制 substantial 段落时保留 MIT 版权声明与 LICENSE 副本（见 OD-04）。
- 本清单为准备产物；**不构成**已 import 的 Multica skill 包。