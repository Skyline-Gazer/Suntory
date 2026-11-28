// F-35 回归门禁：svelte-check 警告数上限 + 已修复文件不得再产生警告。
// 以当前清理后的计数为上限，防止回涨；基线见 audit 2026-11-28（101 条）。

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CHECK_BIN = resolve(root, "node_modules/.bin/svelte-check");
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

// 只跑一次 svelte-check（约 15s），两个用例共享结果。
let resultPromise;
const runCheck = () => {
	resultPromise ??= Promise.resolve().then(() => {
		// machine 输出末行形如: COMPLETED 1578 FILES 10 ERRORS 58 WARNINGS 29 FILES_WITH_PROBLEMS
		const out = execFileSync(CHECK_BIN, ["--output", "machine"], {
			cwd: root,
			encoding: "utf8",
			maxBuffer: 64 * 1024 * 1024,
			timeout: 180_000,
			env: { ...process.env, CI: "1" },
		});
		const line = out
			.split("\n")
			.findLast((l) => /COMPLETED \d+ FILES \d+ ERRORS \d+ WARNINGS/.test(l));
		assert.ok(line, `svelte-check 未输出 COMPLETED 行:\n${out.slice(-2000)}`);
		const errors = Number(
			/COMPLETED \d+ FILES (\d+) ERRORS/.exec(line)?.[1] ?? Number.NaN,
		);
		const warnings = Number(
			/FILES \d+ ERRORS \d+ WARNINGS (\d+)/.exec(line)?.[1] ?? Number.NaN,
		);
		const flagged = [...out.matchAll(/WARNING "([^"]+)"/g)].map((m) => m[1]);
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
