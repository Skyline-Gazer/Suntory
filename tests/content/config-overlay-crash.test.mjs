import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { test } from "node:test";

import { syncUserConfig } from "../../scripts/content/config-overlay.mjs";
import { GENERATED_CONFIG_FILE } from "../../scripts/content/config-domains.mjs";

const POSIX = process.platform !== "win32";
const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const TARGET = join(ROOT, GENERATED_CONFIG_FILE);
const OVERLAY_MODULE = new URL(
	"../../scripts/content/config-overlay.mjs",
	import.meta.url,
).href;
// 与 scripts/content/config-overlay.mjs 的 VALIDATION_STAMP 同一处缓存：删掉它，
// 被检的配置才会必然走 tsc，dry-run「已落盘、未还原」的窗口才会稳定存在。
const STAMP = join(ROOT, "node_modules/.cache/shirone/user-config.ok");

// config-only 覆盖：与仓库配置不同，保证 digest 不匹配、触发真实的 tsc 校验窗口。
const MUSIC_FIXTURE = "enable: false\n";

function makeSourceRoot() {
	const sourceRoot = mkdtempSync(join(tmpdir(), "shirone-dryrun-"));
	mkdirSync(join(sourceRoot, "config"), { recursive: true });
	writeFileSync(join(sourceRoot, "config", "music.yaml"), MUSIC_FIXTURE);
	return sourceRoot;
}

function signalListenerCounts() {
	return ["SIGINT", "SIGTERM", "exit"].map((event) =>
		process.listenerCount(event),
	);
}

// 测试运行器自己也会增删这些监听，所以只能断言「没有增长」：泄漏的特征是每轮同步
// 都往上加一个，逐轮采样比较才看得见。
function assertNoListenerGrowth(baseline) {
	const counts = signalListenerCounts();
	assert.deepEqual(
		counts.map((count, index) => count <= baseline[index]),
		[true, true, true],
		`guards must be removed after each sync (baseline=${baseline}, now=${counts})`,
	);
}

async function nextTurn() {
	await new Promise((resolve) => setImmediate(resolve));
	await new Promise((resolve) => setImmediate(resolve));
}

/** 在子进程里跑一次 dry-run 同步：进程退出前临时覆盖层一直留在磁盘上。 */
function spawnDryRunChild(sourceRoot) {
	const script = `
import { syncUserConfig } from ${JSON.stringify(OVERLAY_MODULE)};
syncUserConfig({
	root: ${JSON.stringify(ROOT)},
	sourceRoot: ${JSON.stringify(sourceRoot)},
	dryRun: true,
});
	`;
	const child = spawn(process.execPath, ["-e", script], {
		cwd: ROOT,
		env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1" },
		stdio: ["ignore", "pipe", "pipe"],
	});
	const output = { stdout: "", stderr: "" };
	child.stdout.on("data", (chunk) => {
		output.stdout += chunk;
	});
	child.stderr.on("data", (chunk) => {
		output.stderr += chunk;
	});
	const { promise: closed, resolve: onClosed } = Promise.withResolvers();
	child.once("close", (code, signal) => onClosed({ code, signal }));
	return { child, closed, output };
}

/** 等 dry-run 落盘（阻塞在 tsc 上）后返回，供父进程在窗口内动手脚。 */
async function waitForMutated(child, before, timeoutMs = 20_000) {
	// 轮询要够密：校验命中缓存时整个同步只需几十毫秒，10 ms 的间隔会在
	// 两次采样之间「写完又还原」，窗口就看不见（F-87）。
	const deadline = Date.now() + timeoutMs;
	while (Date.now() < deadline) {
		await new Promise((resolve) => setTimeout(resolve, 5));
		if (readFileSync(TARGET, "utf8") !== before) return true;
		if (child.exitCode !== null || child.signalCode !== null) return false;
	}
	return false;
}

test(
	"dry-run config sync restores the generated module when killed by SIGTERM",
	{ skip: !POSIX && "POSIX signal semantics only" },
	async () => {
		// Windows 的 child.kill() 是 TerminateProcess：信号处理器没机会运行，
		// 「先还原再按原信号退出」的语义根本无法在这里验证（F-87）。
		const before = readFileSync(TARGET, "utf8");
		const sourceRoot = makeSourceRoot("sigterm");
		rmSync(STAMP, { force: true });
		const { child, closed, output } = spawnDryRunChild(sourceRoot);
		let stopped = false;
		try {
			// 信号落在「写完→还原前」的窗口内（F-81）。
			const mutated = await waitForMutated(child, before);
			assert.ok(
				mutated,
				`dry-run did not hold the generated module open (exit=${child.exitCode} signal=${child.signalCode} stdout=${JSON.stringify(
					output.stdout,
				)} stderr=${JSON.stringify(output.stderr)})`,
			);
			child.kill("SIGTERM");
			const { signal } = await closed;
			stopped = true;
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
			// 必须等子进程结束（它的还原已落盘）再清理：否则「父进程写回 before」与
			// 「子进程随后删除文件」并行，src/user/user-config.ts 可能直接从工作区消失。
			if (!stopped && child.exitCode === null && child.signalCode === null) {
				child.kill("SIGTERM");
				await closed;
			}
			if (existsSync(TARGET) && readFileSync(TARGET, "utf8") !== before) {
				writeFileSync(TARGET, before); // 测试自身的残留保护
			}
			rmSync(sourceRoot, { recursive: true, force: true });
		}
	},
);

test(
	"dry-run reports the residual overlay when restoration fails",
	{ skip: !POSIX && "POSIX permission semantics only" },
	async () => {
		const before = readFileSync(TARGET, "utf8");
		const dirMode = statSync(dirname(TARGET)).mode & 0o777;
		const sourceRoot = makeSourceRoot("restore");
		rmSync(STAMP, { force: true });
		const { child, closed, output } = spawnDryRunChild(sourceRoot);
		try {
			assert.ok(
				await waitForMutated(child, before),
				`dry-run must write the generated module first (stdout=${JSON.stringify(
					output.stdout,
				)} stderr=${JSON.stringify(output.stderr)})`,
			);
			// tsc 还要跑约两秒：趁这个窗口把目录改成只读，还原必然失败。
			chmodSync(dirname(TARGET), 0o500);
			const { code } = await closed;
			assert.notEqual(
				code,
				0,
				`a failed restore must not exit successfully (stderr=${JSON.stringify(
					output.stderr,
				)})`,
			);
			assert.match(
				output.stderr,
				/dry-run 无法还原/,
				`failed restoration must be reported loudly, got ${JSON.stringify(
					output.stderr,
				)}`,
			);
			// 还原失败时覆盖层确实留在原地——正因如此才不能假装成功。
			assert.notEqual(readFileSync(TARGET, "utf8"), before);
		} finally {
			chmodSync(dirname(TARGET), dirMode);
			if (existsSync(TARGET) && readFileSync(TARGET, "utf8") !== before) {
				writeFileSync(TARGET, before);
			}
			rmSync(sourceRoot, { recursive: true, force: true });
		}
	},
);

test(
	"repeated dry-run syncs release their signal and exit guards",
	{ skip: !POSIX && "POSIX permission semantics only" },
	async () => {
		// astro watch 会一次次调用同一个进程；每轮同步都必须把自己的监听摘干净，
		// 否则 once 注册不断累积，残留的旧守卫还会用上一轮的快照覆盖新配置（F-87）。
		const sourceRoot = makeSourceRoot("listeners");
		const before = readFileSync(TARGET, "utf8");
		const baseline = signalListenerCounts();
		try {
			rmSync(STAMP, { force: true });
			for (let round = 0; round < 2; round += 1) {
				const roundBaseline = signalListenerCounts();
				syncUserConfig({ root: ROOT, sourceRoot, dryRun: true });
				await nextTurn();
				assertNoListenerGrowth(roundBaseline);
				assert.equal(readFileSync(TARGET, "utf8"), before);
			}
		} finally {
			writeFileSync(TARGET, before);
			rmSync(sourceRoot, { recursive: true, force: true });
		}
	},
);

test(
	"a failed initial write releases the exit guard",
	{ skip: !POSIX && "POSIX permission semantics only" },
	async () => {
		// 注册守卫之后、落盘之前失败：退出钩子若留在进程上，稍后正常写出的配置
		// 会被它用过期的 existedBefore=false 快照删掉（F-87）。
		const root = join(tmpdir(), `shirone-overlay-write-${process.pid}`);
		const sourceRoot = join(root, "content-config");
		mkdirSync(join(root, "src/user"), { recursive: true });
		mkdirSync(join(sourceRoot, "config"), { recursive: true });
		writeFileSync(join(sourceRoot, "config", "music.yaml"), MUSIC_FIXTURE);
		chmodSync(join(root, "src/user"), 0o500);
		const baseline = signalListenerCounts();
		let failure = "";
		try {
			syncUserConfig({ root, sourceRoot, dryRun: true });
			assert.fail("the read-only directory must reject the initial write");
		} catch (error) {
			if (error instanceof assert.AssertionError) throw error;
			failure = String(error?.code ?? error?.message ?? error);
		}
		try {
			assert.match(
				failure,
				/EACCES|EPERM/,
				`expected a permission error, got ${failure}`,
			);
			await nextTurn();
			assertNoListenerGrowth(baseline);
		} finally {
			chmodSync(join(root, "src/user"), 0o700);
			rmSync(root, { recursive: true, force: true });
		}
	},
);
