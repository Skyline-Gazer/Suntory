import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const TARGET = join(ROOT, "src/user/user-config.ts");

test("dry-run config sync restores the generated module when killed by SIGTERM", async () => {
	const before = readFileSync(TARGET, "utf8");
	const sourceRoot = mkdtempSync(join(tmpdir(), "shirone-dryrun-"));
	// config-only overlay：与仓库配置不同，保证 digest 不匹配、触发真实 tsc 校验
	mkdirSync(join(sourceRoot, "config"));
	writeFileSync(join(sourceRoot, "config", "music.yaml"), "enable: false\n");
	const child = spawn(
		process.execPath,
		[
			"--input-type=module",
			"-e",
			`import { syncUserConfig } from ${JSON.stringify(String(new URL("../../scripts/content/config-overlay.mjs", import.meta.url)))};
syncUserConfig({ root: ${JSON.stringify(ROOT)}, sourceRoot: ${JSON.stringify(sourceRoot)}, dryRun: true });`,
		],
		{ cwd: ROOT },
	);
	let stderr = "";
	let stdout = "";
	child.stdout.setEncoding("utf8");
	child.stderr.setEncoding("utf8");
	child.stdout.on("data", (chunk) => {
		stdout += chunk;
	});
	child.stderr.on("data", (chunk) => {
		stderr += chunk;
	});
	const { promise: closed, resolve: onClosed } = Promise.withResolvers();
	child.once("close", (code, signal) => onClosed({ code, signal }));
	try {
		// dry-run 先落盘再阻塞在 tsc 上：等目标文件被临时改写后发信号，
		// 信号正好落在「写完→还原前」的窗口内（F-81）。
		let mutated = false;
		for (let i = 0; i < 200 && !mutated; i += 1) {
			await new Promise((resolve) => setTimeout(resolve, 50));
			mutated = readFileSync(TARGET, "utf8") !== before;
			// 子进程提前退出（导入失败等）时立即失败并带上它的输出
			if (child.exitCode !== null || child.signalCode !== null) break;
		}
		assert.ok(
			mutated,
			`dry-run did not write the generated module (exit=${child.exitCode} signal=${child.signalCode} stdout=${JSON.stringify(stdout)} stderr=${JSON.stringify(stderr)})`,
		);
		child.kill("SIGTERM");
		const { signal } = await closed;
		assert.equal(
			signal,
			"SIGTERM",
			"child should still die from the re-raised signal",
		);
		assert.equal(
			readFileSync(TARGET, "utf8"),
			before,
			"SIGTERM during dry-run must restore the generated module",
		);
	} finally {
		// 测试自身的残留保护：断言失败也不污染工作区
		if (readFileSync(TARGET, "utf8") !== before) {
			writeFileSync(TARGET, before);
		}
		rmSync(sourceRoot, { recursive: true, force: true });
	}
});
