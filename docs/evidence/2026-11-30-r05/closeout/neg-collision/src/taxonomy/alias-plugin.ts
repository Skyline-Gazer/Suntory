// (b) 数据驱动 alias：从注册表生成 redirect 桩页（astro:build:done 写文件）
// base-aware：输出路径与目标 URL 都含 base 前缀。
// 防护：目标文件已存在（真实路由）→ 抛错失败，禁止覆盖（archive 覆盖防护）。
// 注意：这是 <meta http-equiv=refresh>，不是 HTTP 301；真实 301 需宿主规则（NOT_VERIFIED，归 R9）。
import { writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { allAliasEntries } from "./registry.ts";

export function taxonomyAliases() {
	let base = "/";
	return {
		name: "r05-taxonomy-aliases",
		hooks: {
			"astro:config:setup": (opts) => {
				base = opts.config.base ?? "/";
			},
			"astro:build:done": async ({ dir }) => {
				const outDir = fileURLToPath(dir);
				// Astro SSG 文件布局不含 base 前缀（实测 base=/blog → dist/tags/...）；base 只进入 URL。
				for (const { from, to } of allAliasEntries()) {
					const aliasRel = from.replace(/^\/+|\/+$/g, "");
					const targetDir = join(outDir, aliasRel);
					if (existsSync(join(targetDir, "index.html"))) {
						throw new Error(`[taxonomy] alias "${from}" would overwrite existing route output at "${targetDir}" — refusing`);
					}
					const href = (base === "/" ? "" : base.replace(/\/$/, "")) + to;
					await mkdir(targetDir, { recursive: true });
					await writeFile(
						join(targetDir, "index.html"),
						`<!doctype html><title>Redirecting to: ${href}</title>` +
						`<meta http-equiv="refresh" content="0;url=${href}">` +
						`<meta name="robots" content="noindex">` +
						`<link rel="canonical" href="${new URL(href, "https://example.com").href}">` +
						`<body><a href="${href}">moved</a></body>`,
					);
				}
			},
		},
	};
}
