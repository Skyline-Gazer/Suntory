# 资产来源与许可清单

本仓库自带一批非代码资产（图片、字体、第三方 JS/CSS、演示数据）。代码本体是 MIT，但**仓库的 MIT 许可不自动覆盖其中引用的第三方素材**。本文件记录当前树内每类资产的实际来源核对结果、处置方式，以及分发闸门。

核对基线：上游 Firefly `master` @ `5de25c40`，叠加 `1f57a0d`（模型/音频清理）与本轮 G1 清理。核对方式：`git ls-tree -r --long HEAD public src/assets`、文件内版权头、上游提交历史。

## 结论

| 类别 | 结论 | 处置 |
| --- | --- | --- |
| 第三方 JS/CSS 库（marked、highlight.js） | 许可明确（MIT / BSD-3-Clause），文件头保留版权声明 | 保留 |
| 字体（Great Vibes） | OFL-1.1 | 保留；构建期由 `scripts/subset-fonts.ts` 子集化 |
| 主题 logo / favicon | 上游 Firefly 自身资产，随 MIT 主体提供 | 保留 |
| 上游个人收款码、广告图与联盟链接 | 不属于可再分发的许可素材 | **已移除** |
| Spine 运行时（`spine-player`）与演示模型 | Spine Runtimes License，商业使用需 Esoteric Software 授权；模型已在 `1f57a0d` 移除 | **已移除** |
| 演示壁纸、头像、相册、樱花效果图 | **来源与许可未核实**（上游 demo 素材） | 保留为演示默认图；**对外分发前必须替换或取得授权**（见「分发闸门」） |

## 已移除

| 路径 | 原因 | 说明 |
| --- | --- | --- |
| `public/pio/static/spine-player.min.js`、`.min.css`（约 280 KiB） | Spine Runtimes License：商业使用需向 Esoteric Software 取得授权，不能随 MIT 主题分发 | 看板娘模型本就已在 `1f57a0d` 移除，运行时无可用配套资源 |
| `public/pio/README.md` | 该文件教用户放入上述运行时 | 使用说明改由 [`features.md`](features.md) §看板娘 描述 |
| `public/assets/images/sponsor/alipay.png`、`wechat.png` | 上游维护者的个人收款码 | 不是可再分发的许可素材，也与本仓库维护者无关 |
| `public/assets/images/ad/ad1.webp` | 上游广告图（指向第三方联盟链接） | 同上 |
| `sponsorConfig` 的 ko-fi / 爱发电链接 | 指向上游维护者个人账号 | 置空并默认关闭，启用前填自己的 |
| `public/pio/models`、`public/assets/music` | 未授权第三方模型与音频 | 基线提交 `1f57a0d` 已移除 |

上述文件仍存在于 `git` 历史中，**不做历史改写**；隔离手段是它们不再进入构建产物、也不进入分发包。

## 保留但许可未核实（分发闸门）

| 路径 | 体量 | 来源 |
| --- | --- | --- |
| `src/assets/images/DesktopWallpaper/d1–d6.avif`、`MobileWallpaper/m1–m6.avif` | ~1.0 MB | 上游 Firefly 演示壁纸 |
| `src/assets/images/avatar.avif` | 29 KiB | 上游演示头像 |
| `public/gallery/firefly-2026/*`（含 `cover.avif`）与 `urls.txt` | ~300 KiB | 上游演示相册，图片托管在 `ax1x.com` |
| `public/assets/images/effects/sakura.png` | 44 KiB | 上游樱花效果图 |

「上游也用这些图」不等于有再分发许可。因此：这些文件可以留在本仓库用于本地演示与视觉回归，但 **npm 打包、对外站点部署、任何形式的分发包在发布前必须替换为自有/已授权素材**，或取得明确授权并在此登记。替换属于产品范围决策（默认视觉会变），已作为范围问题上报 #6。

## 已核对可保留

| 路径 | 版本/许可 | 证据 |
| --- | --- | --- |
| `public/assets/js/marked.min.js` | marked v16.2.1，MIT | 文件头版权与仓库地址 |
| `public/assets/js/highlight.min.js` | highlight.js v11.9.0，BSD-3-Clause | 文件头声明 |
| `public/assets/css/highlight-github-dark.min.css` | 随 highlight.js，BSD-3-Clause | 同上 |
| `public/assets/fonts/GreatVibes-Regular-2.otf` | Great Vibes，OFL-1.1 | 上游字体来源（Google Fonts） |
| `src/assets/images/logo/*`、`public/favicon/*` | 上游 Firefly 资产，MIT 主体 | 上游仓库同路径 |
| `public/assets/css/twikoo-custom.css` | 本项目编写 | — |
| `public/anime-list.json` | 本项目演示数据 | — |

## 复核方式

```bash
git ls-tree -r --long HEAD public src/assets
pnpm check:links          # 文档链接（含本文件）
pnpm build                # 构建后确认 dist/ 不含已移除资产
```