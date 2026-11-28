import { defineConfig } from "@playwright/test";

/**
 * 组件质量专项 — Playwright 配置
 * 说明：测试针对 Astro 开发服务器上的 atoms-*-test 页面（组件库验证页）。
 * 复用系统 Chrome（channel: chrome），避免额外下载浏览器。
 *
 * 端口由 E2E_PORT 集中指定（默认 4321）：`astro dev` 遇到端口被占会退到随机端口，
 * 而用例仍按 baseURL 访问固定端口，就会打到别的仓库或别的流的服务器上（表现为与
 * 代码无关的断言失败）。CI 跑用例前先停掉残留的后台服务器，并且不复用外部服务器；
 * 需要并行跑多路 Playwright（例如同时开两个 worktree）时用 E2E_PORT 隔离。
 */
const e2ePort = Number(process.env.E2E_PORT ?? 4321);
if (!Number.isInteger(e2ePort) || e2ePort < 1024 || e2ePort > 65535) {
	throw new Error(
		`E2E_PORT must be a TCP port above 1023, got ${process.env.E2E_PORT}`,
	);
}
const e2eOrigin = `http://localhost:${e2ePort}`;

export default defineConfig({
	testDir: "./tests/site",
	timeout: 30_000,
	expect: { timeout: 5_000 },
	// 截图命名去掉平台/项目后缀（-win32），且随 spec 文件旁存放
	snapshotPathTemplate:
		"{snapshotDir}/{testFileDir}/{testFileName}-snapshots/{arg}{ext}",
	fullyParallel: false,
	workers: 1,
	retries: 0,
	reporter: [["list"]],
	use: {
		baseURL: e2eOrigin,
		channel: "chrome",
		viewport: { width: 1280, height: 900 },
		trace: "retain-on-failure",
	},
	webServer: {
		command:
			process.platform === "win32"
				? `pnpm.cmd astro dev --port ${e2ePort} --host`
				: `pnpm astro dev --port ${e2ePort} --host`,
		url: e2eOrigin,
		// CI 下绝不复用已有服务器：端口被别的过程占用时要立刻报错，
		// 而不是静默地对别的构建做测试。
		reuseExistingServer: !process.env.CI,
		timeout: 120_000,
		env: {
			ASTRO_DEV_BACKGROUND: "false",
		},
	},
});
