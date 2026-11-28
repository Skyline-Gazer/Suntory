import { defineConfig } from "@playwright/test";

/**
 * 组件质量专项 — Playwright 配置
 * 说明：测试针对 Astro 开发服务器上的 atoms-*-test 页面（组件库验证页）。
 * 复用系统 Chrome（channel: chrome），避免额外下载浏览器。
 *
 * 端口由 E2E_PORT 指定（默认 4321）：CI 的各分片必须各占一个端口，否则
 * `astro dev` 遇到端口被占会退到随机端口，用例就可能打到别的仓库/别的流的
 * 服务器上（表现为莫名其妙的断言失败）。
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
