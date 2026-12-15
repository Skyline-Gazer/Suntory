import { existsSync } from "node:fs";
import path from "node:path";

/**
 * 规范化 BASE_URL，确保始终以 "/" 开头和结尾（根路径为 "/"）。
 */
export function normalizeBaseUrl(rawBase?: string): string {
	const trimmed = (rawBase ?? "/").trim();
	if (!trimmed || trimmed === "/") return "/";
	const collapsed = trimmed.replace(/^\/+|\/+$/g, "");
	return collapsed ? `/${collapsed}/` : "/";
}

/**
 * 构建产物根目录。
 *
 * Cloudflare Pages 上构建时启用了 @astrojs/cloudflare adapter（CF_WORKERS 环境变量），
 * Astro 把静态站点输出到 dist/client；本地直接跑 astro build 时输出到 dist。
 */
export function resolveSiteRoot(cwd?: string): string {
	const clientDir = cwd ? path.join(cwd, "dist", "client") : "dist/client";
	if (existsSync(clientDir)) {
		return clientDir;
	}
	return cwd ? path.join(cwd, "dist") : "dist";
}
