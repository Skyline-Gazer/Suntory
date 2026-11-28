import assert from "node:assert/strict";

import { spawn } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
	createEncryptedMoment,
	removeEncryptedMoment,
} from "./fixtures/moments-encrypted.mjs";
import {
	createPaginationPages,
	removePaginationPages,
} from "./fixtures/pagination-pages.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PAGINATION_PATH = fileURLToPath(
	new URL("../src/pages/pagination-regression/", import.meta.url),
);
const MOMENT_PATH = fileURLToPath(
	new URL("../src/content/moments/zz-encrypted-probe.md", import.meta.url),
);
const READY = "fixture-created";
// Windows 的 child.kill() 走 TerminateProcess：信号处理器没有机会运行，
// 「SIGINT/SIGTERM 也清理临时 fixture」在这里根本无法验证，只能跳过（F-74）。
const POSIX = process.platform !== "win32";

function spawnFixtureChild(fixtureUrl, createExport, tail) {
	return spawn(
		process.execPath,
		[
			"--input-type=module",
			"-e",
			`import { ${createExport} as create } from ${JSON.stringify(String(fixtureUrl))};
await create();
console.log(${JSON.stringify(READY)});
${tail}`,
		],
		{ cwd: ROOT },
	);
}

async function collectUntilReady(child) {
	let stdout = "";
	let stderr = "";
	child.stdout.setEncoding("utf8");
	child.stderr.setEncoding("utf8");
	child.stderr.on("data", (chunk) => {
		stderr += chunk;
	});
	const { promise: closed, resolve: onClosed } = Promise.withResolvers();
	child.once("close", (code, signal) => onClosed({ code, signal }));
	for await (const chunk of child.stdout) {
		stdout += chunk;
		if (stdout.includes(READY)) break;
	}
	return { closed, stdout, stderr };
}

test("pagination fixture is removed when the process exits uncleanly", async () => {
	// 只有本次创建的目录才是临时文件；测试前就存在的同名内容绝不能被 finally 删掉。
	const createdByChild = !existsSync(PAGINATION_PATH);
	const child = spawnFixtureChild(
		new URL("./fixtures/pagination-pages.mjs", import.meta.url),
		"createPaginationPages",
		"process.exit(1);",
	);
	const { closed, stdout, stderr } = await collectUntilReady(child);
	try {
		const { code, signal } = await closed;
		assert.ok(
			stdout.includes(READY),
			`fixture never reported ready${stderr ? `: ${stderr}` : ""}`,
		);
		assert.equal(code, 1);
		assert.equal(signal, null);
		assert.equal(
			existsSync(PAGINATION_PATH),
			false,
			"exit-time cleanup must remove the fixture directory",
		);
	} finally {
		if (createdByChild) {
			rmSync(PAGINATION_PATH, { recursive: true, force: true });
		}
	}
});

test(
	"pagination fixture is removed on SIGINT",
	{ skip: !POSIX && "POSIX signal semantics only" },
	async () => {
		const createdByChild = !existsSync(PAGINATION_PATH);
		const child = spawnFixtureChild(
			new URL("./fixtures/pagination-pages.mjs", import.meta.url),
			"createPaginationPages",
			"setInterval(() => {}, 1000);",
		);
		const { closed, stdout, stderr } = await collectUntilReady(child);
		try {
			assert.ok(stdout.includes(READY), stderr);
			child.kill("SIGINT");
			const { signal } = await closed;
			assert.equal(signal, "SIGINT");
			assert.equal(existsSync(PAGINATION_PATH), false);
		} finally {
			if (createdByChild) {
				rmSync(PAGINATION_PATH, { recursive: true, force: true });
			}
		}
	},
);

test(
	"encrypted moment is removed on SIGTERM",
	{ skip: !POSIX && "POSIX signal semantics only" },
	async () => {
		const createdByChild = !existsSync(MOMENT_PATH);
		const child = spawnFixtureChild(
			new URL("./fixtures/moments-encrypted.mjs", import.meta.url),
			"createEncryptedMoment",
			"setInterval(() => {}, 1000);",
		);
		const { closed, stdout, stderr } = await collectUntilReady(child);
		try {
			assert.ok(stdout.includes(READY), stderr);
			child.kill("SIGTERM");
			const { signal } = await closed;
			assert.equal(signal, "SIGTERM");
			assert.equal(existsSync(MOMENT_PATH), false);
		} finally {
			if (createdByChild) {
				rmSync(MOMENT_PATH, { force: true });
			}
		}
	},
);

test("re-creating an existing pagination fixture fails with the residual path", async () => {
	await createPaginationPages();
	try {
		await assert.rejects(
			createPaginationPages(),
			/residual pagination fixture path exists/i,
		);
	} finally {
		await removePaginationPages();
	}
	assert.equal(existsSync(PAGINATION_PATH), false);
});

test("re-creating an existing encrypted moment fails with the residual path", async () => {
	await createEncryptedMoment();
	try {
		await assert.rejects(
			createEncryptedMoment(),
			/residual encrypted-moment probe exists/i,
		);
	} finally {
		await removeEncryptedMoment();
	}
	assert.equal(existsSync(MOMENT_PATH), false);
});
