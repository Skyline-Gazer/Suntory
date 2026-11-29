---
name: feature-config
description: 新增或调整 src/config/ 下的功能开关（配置值、类型、桶导出、关闭态行为验证）
---

# 功能配置变更

适用：给现有功能加开关、改默认值、新增配置模块。权威文档：`docs/configuration.md`、`docs/features.md`。

## 步骤

1. 读 `docs/configuration.md` 的「配置模块清单」，定位目标模块与类型镜像文件（`src/config/<x>Config.ts` ↔ `src/types/`）。
2. 改配置值/字段 + 同步类型文件；组件级类型进 `src/types/config.ts`。
3. 新配置模块：在 `src/config/index.ts` 桶导出；组件从 `@/config` 导入。
4. 检查关闭态：开关 `enable: false` 后构建产物应无该功能的脚本/网络请求（看板娘由 `scripts/prune-pio-assets.ts` 裁剪 dist）。
5. 若新开关影响 `docs/features.md` 记录的行为，按 `docs-sync` 技能同步文档。

## 验证（`rules/quality.md` 矩阵）

```bash
pnpm check && pnpm type-check && pnpm exec biome ci ./src
pnpm build && pnpm preview   # 核对开/关两态
```

## 红线

- 组件内不得硬编码应由配置控制的值。
- 关闭态必须是真关闭：无外部请求、无布局残留。
