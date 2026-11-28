## Batch 11 处理结果

共 21 项：**17 项修复落地，4 项延期（F-53、F-64、F-67、F-91）**，延期理由见最终报告（#1）。全部修复带回归测试，随模块 PR 合并（CI 全绿 + CodeRabbit 线程解决）。
## 处理结果（Batch 11）

| Finding | 状态 | 落地 | 备注 |
| --- | --- | --- | --- |
| F-11 | DONE | PR #34 `0ac3487d` | |
| F-12 | DONE | PR #31 `db67150f` | |
| F-17 | DONE | PR #31 `db67150f` | |
| F-26 | DONE | PR #34 `0ac3487d` | |
| F-27 | DONE | PR #34 `0ac3487d` | |
| F-28 | FIXED | PR #29 `77863d40` | `UmamiRuntime.astro` inline script guarded by `window.__shironeUmamiRuntimeBound` so swup head re-replacement no longer stacks window/document listeners. |
| F-29 | DONE | PR #34 `0ac3487d` | |
| F-30 | DONE | PR #31 `db67150f` | |
| F-34 | DONE | PR #31 `db67150f` | |
| F-35 | DONE | PR #31 `db67150f` | |
| F-45 | DONE | PR #34 `0ac3487d` | |
| F-46 | DONE | PR #34 `0ac3487d` | |
| F-53 | DEFERRED（契约/外部依赖） | — | Two visibility vocabularies coexist; first-paint-hidden widgets carry both until |
| F-64 | DEFERRED（契约/外部依赖） | — | Music on by default and `client:load`-hydrated every page; Defer to Owner |
| F-67 | DEFERRED（契约/外部依赖） | — | 40 px meets WCAG 2.5.8 AA; 44 px is AAA enhancement / Owner design call |
| F-70 | DONE | PR #31 `db67150f` | |
| F-84 | DONE | PR #31 `db67150f` | |
| F-85 | DONE | PR #31 `db67150f` | |
| F-86 | DONE | PR #31 `db67150f` | |
| F-91 | DEFERRED（契约/外部依赖） | — | No srcset for body/grid images; 10.98 MB demo payload is content/asset-pipeline  |
| F-110 | DONE | PR #31 `db67150f` | |
