// F-35 回归门禁：svelte-check 警告数上限 + 已修复文件不得再产生警告。
// 以当前清理后的计数为上限，防止回涨；基线见 audit 2026-11-28（101 条）。

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CHECK_SCRIPT = resolve(
	root,
	"node_modules/svelte-check/bin/svelte-check",
);
const WARNING_CAP = 58;

/** 文件内不再允许任何 svelte-check 警告（F-35 已逐项修复的文件）。 */
const WARNING_FREE_FILES = [
	"src/components/atoms/action/ButtonGroup.svelte",
	"src/components/atoms/action/FABMenu.svelte",
	"src/components/atoms/action/SplitButton.svelte",
	"src/components/atoms/action/ToggleButton.svelte",
	"src/components/atoms/input/TextField.svelte",
	"src/components/atoms/navigation/Menu.svelte",
	"src/components/organisms/SiteNavigationDrawer.svelte",
	"src/components/organisms/SkillSection.svelte",
	"src/components/organisms/TimelineSection.svelte",
	"src/components/organisms/ProjectSection.svelte",
	"src/components/organisms/music/MusicSidebarClient.svelte",
];

/**
 * 解析 COMPLETED 行。svelte-check versioned writer 把计数放在标签之前：
 * `COMPLETED 1578 FILES 0 ERRORS 59 WARNINGS 29 FILES_WITH_PROBLEMS`
 * （警告数是 WARNINGS 前的数字，29 是受影响文件数）。
 */
export function parseCompleted(line) {
	const match = /COMPLETED \d+ FILES (\d+) ERRORS (\d+) WARNINGS (\d+)/.exec(
		line,
	);
	if (!match) return null;
	return {
		errors: Number(match[1]),
		warnings: Number(match[2]),
		filesWithProblems: Number(match[3]),
	};
}

// 只跑一次 svelte-check（约 15s），两个用例共享结果。
let resultPromise;
/** 解析 WARNING 行中的 JSON 编码路径，并把 Windows 反斜杠归一化为正斜杠。 */
export function parseFlagged(out) {
	return [...out.matchAll(/WARNING "([^"]+)"/g)].map((m) => {
		try {
			return JSON.parse(`"${m[1]}"`).replaceAll("\\", "/");
		} catch {
			return m[1].replaceAll("\\", "/");
		}
	});
}

const runCheck = () => {
	resultPromise ??= Promise.resolve().then(() => {
		// 通过 Node 运行包内 JS CLI：Windows 无法直接执行无扩展名的 .bin shim；
		// svelte-check 存在基线错误时退出码为 1，用 spawnSync 读取完整诊断
		const result = spawnSync(
			process.execPath,
			[CHECK_SCRIPT, "--output", "machine"],
			{
				cwd: root,
				encoding: "utf8",
				maxBuffer: 64 * 1024 * 1024,
				timeout: 180_000,
				env: { ...process.env, CI: "1" },
			},
		);
		assert.ok(
			!result.error,
			`svelte-check 启动失败: ${result.error?.message ?? "unknown"}`,
		);
		const out = result.stdout ?? "";
		const line = out.split("\n").findLast((l) => parseCompleted(l) !== null);
		assert.ok(
			line,
			`svelte-check 未输出 COMPLETED 行（status=${result.status}）:\n${out.slice(-2000)}`,
		);
		const { errors, warnings } = parseCompleted(line) ?? {
			errors: Number.NaN,
			warnings: Number.NaN,
		};
		const flagged = parseFlagged(out);
		return { errors, warnings, flagged };
	});
	return resultPromise;
};

test("F-35: svelte-check 警告数不超过清理后的上限", async () => {
	const { errors, warnings, flagged } = await runCheck();
	// 错误数不得超出基线（content.config/llms/content-utils 的既有类型问题；不同环境下可能为 0）
	assert.ok(
		errors <= 10,
		`svelte-check 出现超出基线的新错误（${errors} > 10）`,
	);
	assert.ok(
		warnings <= WARNING_CAP,
		`svelte-check 警告 ${warnings} 超过上限 ${WARNING_CAP}；新增警告来自: ${[...new Set(flagged)].join(", ")}`,
	);
});

test("F-35: 已修复文件不再产生 svelte-check 警告", async () => {
	const { flagged } = await runCheck();
	const offenders = flagged.filter((f) => WARNING_FREE_FILES.includes(f));
	assert.deepEqual(
		offenders,
		[],
		`以下已修复文件重新出现警告: ${offenders.join(", ")}`,
	);
});

test("F-35: COMPLETED 行解析（计数位于标签前）", () => {
	assert.deepEqual(
		parseCompleted(
			"COMPLETED 1578 FILES 0 ERRORS 58 WARNINGS 29 FILES_WITH_PROBLEMS",
		),
		{ errors: 0, warnings: 58, filesWithProblems: 29 },
	);
	assert.deepEqual(
		parseCompleted(
			"COMPLETED 1578 FILES 0 ERRORS 59 WARNINGS 29 FILES_WITH_PROBLEMS",
		),
		{ errors: 0, warnings: 59, filesWithProblems: 29 },
	);
	assert.equal(parseCompleted("noise without completion"), null);
});

test("F-35: 诊断路径解码与归一化（Windows / POSIX）", () => {
	const windows =
		'1795 WARNING "src\\\\components\\\\x.svelte" 1:1 "Unused CSS selector"';
	const posix =
		'1795 WARNING "src/components/x.svelte" 1:1 "Unused CSS selector"';
	assert.deepEqual(parseFlagged(windows), ["src/components/x.svelte"]);
	assert.deepEqual(parseFlagged(posix), ["src/components/x.svelte"]);
});
