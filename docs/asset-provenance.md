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
| 演示相册、樱花效果图 | **来源与许可未核实**（上游 demo 素材） | 保留为演示默认图；**对外分发前必须替换或取得授权**（见「分发闸门」） |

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

## 候选树逐文件清单

Asset audit mode: pending-removal

WP-07 移除演示相册及对应清单条目；WP-09 移除樱花效果和对应条目，同时把上方模式切换为 `strict`。严格模式拒绝所有待移除项。

`node scripts/check-asset-provenance.mjs` 核对文件路径、SHA-256 和来源，包括未跟踪文件。替换或移除资产时同步维护下表。未知来源或授权状态会使检查失败。

| 路径 | SHA-256 | 状态 | 来源 |
| --- | --- | --- | --- |
| `public/anime-list.json` | `bcedc7da27dca581475b9342c5e857428e8fac347fbab59c5a048fdb1b3e8f0d` | self-authored | 自有样式或演示数据，见上述记录 |
| `public/assets/css/highlight-github-dark.min.css` | `9f208d022102b1d0c7aebfecd8e42ca7997d5de636649d2b31ea63093d809019` | BSD-3-Clause | highlight.js v11.9.0，版权声明见 JS 文件头 |
| `public/assets/css/twikoo-custom.css` | `e4c4ae248442e09f4127fa26356f4d7b8cdd13b3c3df2203a0094b72829007bc` | self-authored | 自有样式或演示数据，见上述记录 |
| `public/assets/fonts/GreatVibes-Regular-2.otf` | `8ce032f679bca53a32a4b6127d51d6be4a769bce4a83896560f025df68584fa1` | OFL-1.1 | Great Vibes，Google Fonts 字体来源 |
| `public/assets/images/effects/sakura.png` | `427f7a363b07e17ab7900d38d315c2bb2e4e66f8239f837c72de4321931117d9` | pending-removal | 上游演示素材，按 WP-07 / WP-09 移除 |
| `public/assets/js/highlight.min.js` | `837a6fa5b0c736b52bbde2b2b6190f305da3fc9ed41681db5321507057b5c846` | BSD-3-Clause | highlight.js v11.9.0，版权声明见 JS 文件头 |
| `public/assets/js/marked.min.js` | `723e4d4e830e66af087de937ae40d6859a52dbc74ddb9857366a771451713433` | MIT | marked v16.2.1，版权声明见文件头 |
| `public/favicon/favicon-dark-128.png` | `78c59162b90582c9e298176dc035225983a645a731065deb1a6a08c0d9afead1` | MIT | 上游 Firefly 自有主题素材，见上述记录 |
| `public/favicon/favicon-dark-180.png` | `63e402c37ad054188440594e9ef945567251306fb22f7e2c01b2b30ace667c20` | MIT | 上游 Firefly 自有主题素材，见上述记录 |
| `public/favicon/favicon-dark-192.png` | `971ef1b2c01a89005a91fd99a77bf490035f2271c3b59c23fefd3854e9f24aba` | MIT | 上游 Firefly 自有主题素材，见上述记录 |
| `public/favicon/favicon-dark-32.png` | `7004a6b456be971408cf6ac7dea97f39e5a41eb00c4d0be093e5df0b03872b76` | MIT | 上游 Firefly 自有主题素材，见上述记录 |
| `public/favicon/favicon-light-128.png` | `e8a28741c11eecd4f33de70de94b6d87302e1d6324c834ae0f15b05e45fe4100` | MIT | 上游 Firefly 自有主题素材，见上述记录 |
| `public/favicon/favicon-light-180.png` | `d2a174bbaff45514f66ccd5e5ca63da38ce43327bfa9a646329316427c4bc7ea` | MIT | 上游 Firefly 自有主题素材，见上述记录 |
| `public/favicon/favicon-light-192.png` | `ab08515fa79cef05d169d17bb9bb053df49f05a461fe3cb06310f44231d2a237` | MIT | 上游 Firefly 自有主题素材，见上述记录 |
| `public/favicon/favicon-light-32.png` | `4f90ecdc392bd7e39c2fc6c9dfd465e6412cdd83d3693578672f772164e87464` | MIT | 上游 Firefly 自有主题素材，见上述记录 |
| `public/favicon/firefly-128.png` | `4a973607e1c11f0fcd028a0975e41665fff77cd0030a3b545c8bddec34643507` | MIT | 上游 Firefly 自有主题素材，见上述记录 |
| `public/favicon/firefly-180.png` | `ba0e5f593c757743ee6adc50c9729a9f4f9f2dea09cc001220a0154f2613e980` | MIT | 上游 Firefly 自有主题素材，见上述记录 |
| `public/favicon/firefly-192.png` | `f7a782838c54e3002d85cb63b09c1b339eea232c761e5b52368aeaf602f31f4e` | MIT | 上游 Firefly 自有主题素材，见上述记录 |
| `public/favicon/firefly-32.png` | `b1d6d8421ae831093ec6c4ec781f2baba96030548cf28edaca0f1f954e5b74da` | MIT | 上游 Firefly 自有主题素材，见上述记录 |
| `public/gallery/encrypted-test/urls.txt` | `4d1155dd7bdf49a14272b5abe831df74f78f5676579c6dc2adc28fb2eb2b779d` | pending-removal | 上游演示素材，按 WP-07 / WP-09 移除 |
| `public/gallery/firefly-2026/1.avif` | `2cc0dbc9ce375cb12436e9a2aea91d61c192482751652eef04c2ad5af1d4309c` | pending-removal | 上游演示素材，按 WP-07 / WP-09 移除 |
| `public/gallery/firefly-2026/cover.avif` | `24784cc8f85560671be3585dbd4fc3fab2f7a4a0dd96ad4558b626bf17cba8a4` | pending-removal | 上游演示素材，按 WP-07 / WP-09 移除 |
| `public/gallery/firefly-2026/urls.txt` | `4d1155dd7bdf49a14272b5abe831df74f78f5676579c6dc2adc28fb2eb2b779d` | pending-removal | 上游演示素材，按 WP-07 / WP-09 移除 |
| `src/assets/images/DesktopWallpaper/d1.avif` | `7e16681f464059dd652038a2f77c4e2b314820e68395afb803a3616e42ee2b20` | local-solid-color | 本地纯色，无第三方输入，2416×1376 |
| `src/assets/images/DesktopWallpaper/d2.avif` | `47b6e87e5ba4f9d1db69cb79ee9e7ebc72e911c6a71badc1216cc0b20e49dc35` | local-solid-color | 本地纯色，无第三方输入，2688×1536 |
| `src/assets/images/DesktopWallpaper/d3.avif` | `47b6e87e5ba4f9d1db69cb79ee9e7ebc72e911c6a71badc1216cc0b20e49dc35` | local-solid-color | 本地纯色，无第三方输入，2688×1536 |
| `src/assets/images/DesktopWallpaper/d4.avif` | `7e16681f464059dd652038a2f77c4e2b314820e68395afb803a3616e42ee2b20` | local-solid-color | 本地纯色，无第三方输入，2416×1376 |
| `src/assets/images/DesktopWallpaper/d5.avif` | `47b6e87e5ba4f9d1db69cb79ee9e7ebc72e911c6a71badc1216cc0b20e49dc35` | local-solid-color | 本地纯色，无第三方输入，2688×1536 |
| `src/assets/images/DesktopWallpaper/d6.avif` | `47b6e87e5ba4f9d1db69cb79ee9e7ebc72e911c6a71badc1216cc0b20e49dc35` | local-solid-color | 本地纯色，无第三方输入，2688×1536 |
| `src/assets/images/MobileWallpaper/m1.avif` | `19ff06e06e8bd7495a00e56180b1751acd1a790fda9907184441927fcd9643a8` | local-solid-color | 本地纯色，无第三方输入，1404×2052 |
| `src/assets/images/MobileWallpaper/m2.avif` | `73cd2c1b9387d3dfa2687f244ebe81ea97fc848adfa79bc43108f9386d8886c3` | local-solid-color | 本地纯色，无第三方输入，864×1536 |
| `src/assets/images/MobileWallpaper/m3.avif` | `83403a29f258b167ba2f19db6322943c0830537c5be018c4f6d2f513a7f1e910` | local-solid-color | 本地纯色，无第三方输入，1536×2244 |
| `src/assets/images/MobileWallpaper/m4.avif` | `43584d4ad2f2be4bf121f03fcba1074fdcaec11241a57ffbb1f77cba1353d8ba` | local-solid-color | 本地纯色，无第三方输入，1536×2304 |
| `src/assets/images/MobileWallpaper/m5.avif` | `9eae47ce073f1eedae531c32165e597434be790e5db2834df54f778c0c6c49f4` | local-solid-color | 本地纯色，无第三方输入，1536×2688 |
| `src/assets/images/MobileWallpaper/m6.avif` | `db5f3c3a687dfd74eadde98217f6c9180fe1ee70a5705d766a825e379e03301b` | local-solid-color | 本地纯色，无第三方输入，1792×2560 |
| `src/assets/images/avatar.avif` | `d157dd728b37e56813db7e01d004d4d7e679e8aa543e8c184f968d8a25e99a2d` | local-solid-color | 本地纯色，无第三方输入，1024×1024 |
| `src/assets/images/logo/firefly-dark.png` | `5fcfeafbeb389a7f0cca4a2d85cdfb8895388b471bf0953e6bcb4771696a63d8` | MIT | 上游 Firefly 自有主题素材，见上述记录 |
| `src/assets/images/logo/firefly-light.png` | `1b1f6d57e7ae2a361b984f27daaf942404d5421477554bd668922d9d75f25ab1` | MIT | 上游 Firefly 自有主题素材，见上述记录 |

### WP-05 纯色占位图

这 13 张 AVIF 由本地 FFmpeg 8.0.1-3ubuntu2 生成。每个文件保留原始尺寸。输入仅为纯色 `#52646e` 与对应的宽高，无第三方素材或表达性内容，不依赖第三方授权。尺寸和实际 SHA-256 见上表。

```sh
ffmpeg -v error -f lavfi -i "color=c=0x52646e:s=${width}x${height}" \
  -frames:v 1 -threads 1 -c:v libaom-av1 -cpu-used 6 -crf 34 \
  -pix_fmt yuv420p -map_metadata -1 "$output"
```
