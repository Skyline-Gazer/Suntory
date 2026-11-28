import type { Dirent } from "node:fs";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

/**
 * Astro.redirect 在静态构建里只会产出一份带 <meta http-equiv="refresh"> 的
 * 200 空壳页面（真正的 302 只存在于 dev/SSR）。被 enable: false 关闭的功能页
 * （about/skills/...）因此会在 dist 留下一个“可访问但内容为空”的 200 页。
 * 构建完成后删除这些存根，托管端对该路由回退到真实的 404。
 *
 * 识别标准是 Astro 生成的重定向存根模板本身（<title>Redirecting to:  加
 * 刷新目标指向 /404/），用户覆写过的真实页面不会被误删。
 */

export function isDisabledPageRedirectStub(html: string): boolean {
	if (!html.includes("<title>Redirecting to: ")) return false;
	const match = /content="\d+;url=([^"]+)"/.exec(html);
	if (!match) return false;
	try {
		// 必须恰好指向 404 路由（允许 BASE 前缀）；
		// "/posts/chapter-404/" 这类以 "404" 结尾的真实路由不算存根
		const pathname = new URL(match[1], "http://stub.invalid").pathname.replace(
			/\/+$/,
			"",
		);
		return pathname === "/404" || pathname.endsWith("/404");
	} catch {
		return false;
	}
}

/** 删除 dist 顶层各页面目录下的重定向存根 index.html，返回被删除的页面名 */
export function removeDisabledRedirectStubs(distDir: string): string[] {
	const removed: string[] = [];
	let entries: Dirent[];
	try {
		entries = readdirSync(distDir, { withFileTypes: true });
	} catch {
		return removed;
	}
	for (const entry of entries) {
		if (!entry.isDirectory()) continue;
		const file = path.join(distDir, entry.name, "index.html");
		if (!existsSync(file)) continue;
		try {
			const html = readFileSync(file, "utf8");
			if (!isDisabledPageRedirectStub(html)) continue;
			rmSync(file);
			removed.push(entry.name);
		} catch {
			// 不可读的文件不视为存根，保持原样
		}
	}
	return removed;
}
