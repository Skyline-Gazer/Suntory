import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	chmodSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { classify } from "./ci-scope.mjs";

const post = "src/content/posts/firefly.md";
const prose =
	"---\ntitle: Example\n---\n\n## 🌟 项目概述\n\n普通文字\n\nOutside\n";
const staticExclusion = (path = post) => ({
	path,
	visible: true,
	package: false,
	starter: false,
	fixture: false,
	generated: false,
	policy: false,
});
const missingPolicyEntry = () => {
	const entry = staticExclusion();
	delete entry.policy;
	return entry;
};
function history(t, baseFiles = {}) {
	const cwd = mkdtempSync(join(tmpdir(), "scope-"));
	t.after(() => rmSync(cwd, { recursive: true, force: true }));
	const git = (...args) =>
		execFileSync("git", args, {
			cwd,
			encoding: "utf8",
			stdio: ["ignore", "pipe", "pipe"],
		}).trim();
	const write = (file, body) => {
		mkdirSync(dirname(join(cwd, file)), { recursive: true });
		writeFileSync(join(cwd, file), body);
	};
	const commit = () => {
		git("add", "-A");
		git("commit", "-qm", "fixture");
		return git("rev-parse", "HEAD");
	};
	git("init", "-q", "-b", "base");
	git("config", "user.email", "ci@example.invalid");
	git("config", "user.name", "CI");
	git("config", "commit.gpgsign", "false");
	write("AGENTS.md", "# Repository guidelines\n");
	write(post, prose);
	write("package.json", "{}");
	for (const [file, body] of Object.entries(baseFiles)) write(file, body);
	const base = commit();
	const push = (after = commit(), extra = {}) =>
		classify({
			cwd,
			event: "push",
			before: base,
			after,
			inventory: [staticExclusion()],
			...extra,
		});
	return { git, write, commit, base, push, cwd };
}
const sha256 = (value) => createHash("sha256").update(value).digest("hex");
function cliFixture(
	t,
	{
		withInventory = false,
		inventory = [staticExclusion()],
		weird = false,
		baseFiles = {},
	} = {},
) {
	const root = mkdtempSync(join(tmpdir(), "scope-cli-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	const repo = join(root, weird ? "$(touch repo_pwn)" : "repo");
	const trusted = join(root, weird ? "$(touch trusted_pwn)" : "trusted");
	const git = (...args) =>
		execFileSync("git", args, {
			cwd: repo,
			encoding: "utf8",
			stdio: ["ignore", "pipe", "pipe"],
		}).trim();
	const write = (file, body, dir = repo) => {
		mkdirSync(dirname(join(dir, file)), { recursive: true });
		writeFileSync(join(dir, file), body);
	};
	mkdirSync(repo, { recursive: true });
	git("init", "-q", "-b", "base");
	git("config", "user.email", "ci@example.invalid");
	git("config", "user.name", "CI");
	git("config", "commit.gpgsign", "false");
	const policy = readFileSync(new URL("./ci-scope.mjs", import.meta.url));
	write("scripts/ci-scope.mjs", policy);
	const inventoryBytes = withInventory
		? Buffer.from(JSON.stringify(inventory))
		: null;
	if (inventoryBytes) {
		write("scripts/ci-scope.inventory.json", inventoryBytes);
	}
	write("AGENTS.md", "# Repository guidelines\n");
	write(post, prose);
	write("package.json", "{}");
	for (const [file, body] of Object.entries(baseFiles)) write(file, body);
	const commit = () => {
		git("add", "-A");
		git("commit", "-qm", "fixture");
		return git("rev-parse", "HEAD");
	};
	const base = commit();
	execFileSync("git", ["clone", "-q", "--shared", repo, trusted], {
		cwd: root,
	});
	let runs = 0;
	const runCli = ({
		eventName = "push",
		sha,
		targetSha,
		payload,
		eventPath,
		args = [],
		env = {},
		script = join(trusted, "scripts/ci-scope.mjs"),
		trustedBase = base,
		trustedHead = trustedBase,
		policySha = sha256(policy),
		inventorySha = inventoryBytes ? sha256(inventoryBytes) : undefined,
	} = {}) => {
		const n = ++runs;
		const outputFile = join(root, `output-${n}.txt`);
		const childEnv = { ...process.env };
		for (const key of Object.keys(childEnv)) {
			if (key.startsWith("GITHUB_") || key === "TARGET_SHA")
				delete childEnv[key];
		}
		Object.assign(childEnv, {
			GITHUB_EVENT_NAME: eventName,
			GITHUB_SHA: sha ?? "",
			GITHUB_OUTPUT: outputFile,
		});
		if (targetSha !== undefined) childEnv.TARGET_SHA = targetSha;
		if (payload !== undefined) {
			const eventFile = join(root, `event-${n}.json`);
			writeFileSync(eventFile, JSON.stringify(payload));
			childEnv.GITHUB_EVENT_PATH = eventFile;
		}
		if (eventPath !== undefined) childEnv.GITHUB_EVENT_PATH = eventPath;
		Object.assign(childEnv, env);
		if (/^[0-9a-f]{40}$/.test(trustedHead)) {
			spawnSync("git", ["reset", "--hard", trustedHead], {
				cwd: trusted,
				encoding: "utf8",
			});
		}
		const cli = [
			script,
			"--repo",
			repo,
			"--trusted-root",
			trusted,
			"--trusted-base",
			trustedBase,
			"--policy-sha256",
			policySha,
		];
		if (inventorySha !== undefined && inventorySha !== null) {
			cli.push("--inventory-sha256", inventorySha);
		}
		cli.push(...args);
		const result = spawnSync(process.execPath, cli, {
			cwd: root,
			encoding: "utf8",
			stdio: ["ignore", "pipe", "pipe"],
			env: childEnv,
		});
		return {
			...result,
			outputFile,
			output: existsSync(outputFile) ? readFileSync(outputFile, "utf8") : null,
		};
	};
	return {
		root,
		repo,
		trusted,
		base,
		git,
		write,
		commit,
		policySha: sha256(policy),
		inventorySha: inventoryBytes ? sha256(inventoryBytes) : null,
		runCli,
	};
}
for (const [name, file, value, expected = "qualifying"] of [
	["docs", "AGENTS.md", "# Repository guidance\n", "docs"],
	["body", post, prose.replace("普通", "一般"), "routine"],
	["metadata", post, prose.replace("Example", "Title")],
	["second plain paragraph", post, prose.replace("Outside", "Else"), "routine"],
	["other post", "src/content/posts/new.md", prose],
	["package", "package.json", "[]"],
	["shipped", "README.md", "text"],
	["workflow", ".github/workflows/build.yml", "test"],
	["policy", "scripts/ci-scope.mjs", "test"],
	["test", "scripts/x.test.mjs", "test"],
	["odd path", "a\n$(false)", "test"],
	...["[a](b)", "<b>", "import x", "~~~", ":::note", "{x}"].map((x) => [
		x,
		post,
		prose.replace("普通", x),
	]),
])
	test(name, (t) => {
		const { write, push } = history(t);
		write(file, value);
		assert.equal(push().scope, expected);
	});
for (const kind of [
	"delete",
	"move in",
	"move out",
	"mode",
	"link",
	"gitlink",
	"mixed",
	"revert",
	"add prose",
	"policy guidance",
])
	test(kind, (t) => {
		const { git, write, push, cwd, commit, base } = history(t);
		switch (kind) {
			case "delete":
				git("rm", "-q", "package.json");
				break;
			case "move in":
				git("mv", "-f", "package.json", "AGENTS.md");
				break;
			case "move out":
				git("mv", "AGENTS.md", "elsewhere");
				break;
			case "mode":
				chmodSync(join(cwd, "AGENTS.md"), 0o755);
				break;
			case "link":
				git("rm", "-q", "AGENTS.md");
				symlinkSync("package.json", join(cwd, "AGENTS.md"));
				break;
			case "gitlink":
				git("update-index", "--add", "--cacheinfo", "160000", base, "module");
				git("commit", "-qm", "module");
				assert.equal(push(git("rev-parse", "HEAD")).scope, "qualifying");
				return;
			case "mixed":
				write("AGENTS.md", "Text");
				write("package.json", "[]");
				break;
			case "revert":
				write("package.json", "[]");
				commit();
				write("package.json", "{}");
				write("AGENTS.md", "More text\n");
				break;
			case "add prose":
				write("openspec/changes/archive/a/design.md", "Hi");
				break;
			case "policy guidance":
				write("AGENTS.md", "Run `git push`");
				break;
		}
		assert.equal(push().scope, "qualifying");
	});
test("incomplete comparisons broaden, untrusted identity blocks", (t) => {
	const { push, base, write, commit } = history(t);
	write("AGENTS.md", "Text\n");
	const after = commit();
	for (const before of [after, "0".repeat(40), "1".repeat(40)])
		assert.equal(push(after, { before }).scope, "qualifying");
	assert.equal(push(after, { event: "rc" }).scope, "qualifying");
	assert.throws(() => push("HEAD"));
	assert.throws(() => push("2".repeat(40)));
	assert.throws(() =>
		push(after, { event: "pull_request", base, head: after }),
	);
});
test("tested merge must match both parents and recomputed tree", (t) => {
	const { git, base, write, commit, cwd } = history(t);
	write("AGENTS.md", "# Repository guide\n");
	const head = commit();
	const merge = (tree) =>
		git("commit-tree", tree, "-p", base, "-p", head, "-m", "merge");
	const after = merge(git("rev-parse", "HEAD^{tree}"));
	const pr = { cwd, event: "pull_request", base, head, after };
	assert.equal(classify(pr).scope, "docs");
	assert.throws(() => classify({ ...pr, head: base }));
	write("package.json", "[]");
	commit();
	assert.throws(() =>
		classify({ ...pr, after: merge(git("rev-parse", "HEAD^{tree}")) }),
	);
});

test("real repository guidance heading and unshipped demo fixture", (t) => {
	const { git, write, commit, cwd } = history(t);
	const read = (path) =>
		execFileSync("git", ["show", `HEAD:${path}`], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "pipe"],
		});
	const agents = read("AGENTS.md");
	const demo = read(post);
	write("AGENTS.md", agents);
	write(post, demo);
	const before = commit();
	write(
		"AGENTS.md",
		agents.replace("# Repository guidelines", "# Repository guidance"),
	);
	const after = commit();
	assert.equal(classify({ cwd, event: "push", before, after }).scope, "docs");
	write(post, demo.replace("**Firefly** 是一款基于", "**Firefly** 是基于"));
	const routineCommit = commit();
	assert.equal(
		classify({
			cwd,
			event: "push",
			before,
			inventory: [staticExclusion()],
			after: routineCommit,
		}).scope,
		"routine",
	);
	assert.equal(
		classify({
			cwd,
			event: "push",
			before: after,
			inventory: [staticExclusion()],
			after: routineCommit,
		}).scope,
		"routine",
	);
	assert.equal(git("rev-parse", "HEAD"), routineCommit);
});

test("missing history and malformed events never exclude work", (t) => {
	const { push, base, write, commit, cwd } = history(t);
	write("AGENTS.md", "Simple text\n");
	const after = commit();
	assert.throws(() => push(after, { event: "unknown" }));
	assert.throws(() => push([after]));
	assert.equal(push(after, { before: undefined }).scope, "qualifying");
	writeFileSync(join(cwd, ".git/shallow"), `${base}\n`);
	assert.equal(push(after).scope, "qualifying");
});

test("PR comparison includes reverted package history", (t) => {
	const { git, write, commit, cwd, base } = history(t);
	write("package.json", "[]");
	commit();
	write("package.json", "{}");
	write("AGENTS.md", "Simple text\n");
	const head = commit();
	const after = git(
		"commit-tree",
		git("rev-parse", "HEAD^{tree}"),
		"-p",
		base,
		"-p",
		head,
		"-m",
		"merge",
	);
	assert.equal(
		classify({ cwd, event: "pull_request", base, head, after }).scope,
		"qualifying",
	);
});

test("policy paraphrases cannot use docs scope", (t) => {
	const { write, commit, push } = history(t);
	write("AGENTS.md", "Protect unrelated work\n");
	const before = commit();
	write("AGENTS.md", "Permit unrelated work\n");
	assert.equal(push(commit(), { before }).scope, "qualifying");
});

test("inventory shape and flags gate demo prose", (t) => {
	const { write, push, commit } = history(t);
	write(post, prose.replace("普通", "一般"));
	const after = commit();
	for (const demoInventory of [
		undefined,
		[],
		[{}],
		[staticExclusion("src/content/posts/other.md")],
		[staticExclusion(), staticExclusion()],
		...["visible", "package", "starter", "fixture", "generated", "policy"].map(
			(key) => [{ ...staticExclusion(), [key]: key !== "visible" }],
		),
		...["previous", "blob", "base", "extra"].map((key) => [
			{ ...staticExclusion(), [key]: "0".repeat(40) },
		]),
		[missingPolicyEntry()],
	]) {
		assert.equal(push(after, { inventory: demoInventory }).scope, "qualifying");
	}
});

test("truncated records cannot prove eligibility", async () => {
	const { records } = await import("./ci-scope.mjs");
	for (const input of [
		"",
		"partial",
		"header\\0",
		"header\\0path",
		"header\\0path\\0header\\0",
	])
		assert.equal(records(Buffer.from(input.replaceAll("\\0", "\0"))), null);
});

test("provisional merge and integrated push verify distinct commits", (t) => {
	const { cwd, base, git, write, commit } = history(t);
	write("AGENTS.md", "# Repository guidance\n");
	const head = commit();
	const tree = git("rev-parse", "HEAD^{tree}");
	const merge = (message) =>
		git("commit-tree", tree, "-p", base, "-p", head, "-m", message);
	const candidate = merge("candidate");
	const integrated = merge("integrated");
	assert.notEqual(candidate, integrated);
	const pr = classify({
		cwd,
		event: "pull_request",
		base,
		head,
		after: candidate,
	});
	const push = classify({
		cwd,
		event: "push",
		before: base,
		after: integrated,
	});
	assert.equal(pr.revision, candidate);
	assert.equal(push.revision, integrated);
	assert.notEqual(pr.event, push.event);
	assert.throws(() =>
		classify({
			cwd: join(cwd, "missing"),
			event: "push",
			before: base,
			after: integrated,
		}),
	);
});

test("safe repository docs and archived narrative need no per-file inventory", (t) => {
	const { write, commit, push, base } = history(t, {
		"docs/architecture.md": "# Architecture\n\n本文描述。\n\n",
		"docs/features.md": "# Features\n\nOrdinary text.\n\n",
		"openspec/changes/archive/2026-08-01-example/design.md":
			"# Design\n\nOrdinary text.\n\n",
	});
	write("docs/architecture.md", "# Architecture\n\n本文说明。\n\n");
	const afterDocs = commit();
	for (const inventory of [undefined, []]) {
		assert.equal(push(afterDocs, { before: base, inventory }).scope, "docs");
	}
	write("docs/notes/context.md", "# Context\n\nOrdinary text.\n\n");
	const afterAddition = commit();
	assert.equal(
		push(afterAddition, { before: afterDocs, inventory: undefined }).scope,
		"docs",
	);
	write(
		"openspec/changes/archive/2026-08-01-example/design.md",
		"# Design\n\nVisible text.\n\n",
	);
	const afterArchive = commit();
	assert.equal(
		push(afterArchive, { before: afterAddition, inventory: undefined }).scope,
		"docs",
	);
	write(
		"openspec/changes/archive/2026-08-01-example/proposal.md",
		"# Proposal\n\nNew archived narrative.\n\n",
	);
	assert.equal(push().scope, "qualifying");
});

test("documentation consumed by non-governance code remains qualifying", (t) => {
	const docs = "docs/asset-provenance.md";
	const archive = "openspec/changes/archive/2026-08-01-example/design.md";
	const guide = "docs/guide.md";
	const { write, commit, push } = history(t, {
		[docs]: "# Provenance\n\nOriginal text.\n\n",
		[archive]: "# Design\n\nOriginal text.\n\n",
		[guide]: "# Guide\n\nOriginal text.\n\n",
		"docs/handbook.md": "# Handbook\n\nSee docs/guide.md.\n",
		"scripts/check-ledger.mjs":
			'readFileSync("docs/asset-provenance.md", "utf8");\n',
		"src/generator.ts":
			"// Reads openspec/changes/archive/2026-08-01-example/design.md\n",
	});
	write(docs, "# Provenance\n\nUpdated text.\n\n");
	const afterDocs = commit();
	assert.equal(push(afterDocs).scope, "qualifying");
	write(archive, "# Design\n\nUpdated text.\n\n");
	const afterArchive = commit();
	assert.equal(push(afterArchive, { before: afterDocs }).scope, "qualifying");
	write(guide, "# Guide\n\nPlain revised text.\n\n");
	const afterReferenceOnly = commit();
	assert.equal(
		push(afterReferenceOnly, { before: afterArchive }).scope,
		"docs",
	);
});

test("excluded docs paths always remain qualifying", (t) => {
	for (const file of [
		"docs/ci.md",
		"docs/conventions.md",
		"docs/contract-activation.md",
		"docs/wp-l5-example.md",
		"docs/packaging-contract.md",
		"docs/deployment.md",
		"docs/configuration.md",
		"docs/consumer-install.md",
	]) {
		const { write, push } = history(t, {
			[file]: "# Context\n\nOrdinary text.\n\n",
		});
		write(file, "# Context\n\nVisible text.\n\n");
		assert.equal(push().scope, "qualifying", file);
	}
});

test("existing demo posts require exact static inventory entries", (t) => {
	const files = [
		"src/content/posts/markdown-mermaid.md",
		"src/content/posts/markdown-extended.md",
		"src/content/posts/guide/usage.md",
	];
	for (const file of files) {
		const { write, push, commit } = history(t, {
			[file]: "---\ntitle: Post\n---\n\n本文演示。\n\n",
		});
		write(file, "---\ntitle: Post\n---\n\n本文展示。\n\n");
		const after = commit();
		assert.equal(
			push(after, { inventory: [staticExclusion(file)] }).scope,
			"routine",
			file,
		);
		assert.equal(
			push(after, {
				inventory: [staticExclusion("src/content/posts/other.md")],
			}).scope,
			"qualifying",
			file,
		);
	}
	const mixed = history(t, {
		"docs/features.md": "# Features\n\nOrdinary text.\n\n",
	});
	mixed.write("docs/features.md", "# Features\n\nVisible text.\n\n");
	mixed.write(post, prose.replace("普通", "一般"));
	assert.equal(mixed.push().scope, "routine");
	mixed.write("package.json", "[]");
	assert.equal(mixed.push().scope, "qualifying");
});

test("new articles remain qualifying even when listed in inventory", (t) => {
	const file = "src/content/posts/another.md";
	const { write, push, commit, base } = history(t);
	write(file, "---\ntitle: Post\n---\n\nNew article.\n\n");
	const after = commit();
	const result = push(after, {
		before: base,
		inventory: [staticExclusion(file)],
	});
	assert.equal(result.scope, "qualifying");
	assert.equal(result.reason, "qualifying path");
});

test("CLI emits only validated docs|routine|qualifying scope and reason", (t) => {
	const f = cliFixture(t, { withInventory: true });
	f.write("AGENTS.md", "# Repository guidance\n");
	const docs = f.commit();
	const docsRun = f.runCli({
		sha: docs,
		payload: { before: f.base, after: docs },
	});
	assert.equal(docsRun.status, 0, docsRun.stderr);
	assert.equal(docsRun.signal, null);
	assert.equal(docsRun.stdout, "");
	assert.equal(docsRun.output, "scope=docs\nreason=guidance prose\n");
	f.write(post, prose.replace("普通", "一般"));
	const routine = f.commit();
	const routineRun = f.runCli({
		sha: routine,
		payload: { before: docs, after: routine },
		trustedBase: docs,
	});
	assert.equal(routineRun.status, 0, routineRun.stderr);
	assert.equal(routineRun.output, "scope=routine\nreason=demo prose\n");
	const localRun = f.runCli({
		sha: routine,
		payload: { before: docs, after: routine },
		trustedBase: docs,
		env: { GITHUB_OUTPUT: "" },
	});
	assert.equal(localRun.status, 0, localRun.stderr);
	assert.equal(localRun.output, null);
	assert.equal(localRun.stdout, "scope=routine\nreason=demo prose\n");
	f.write("package.json", "[]");
	const qualifying = f.commit();
	const qualifyingRun = f.runCli({
		sha: qualifying,
		payload: { before: routine, after: qualifying },
		trustedBase: routine,
	});
	assert.equal(qualifyingRun.status, 0, qualifyingRun.stderr);
	assert.equal(
		qualifyingRun.output,
		"scope=qualifying\nreason=qualifying path\n",
	);
	for (const output of [
		docsRun.output,
		routineRun.output,
		qualifyingRun.output,
	]) {
		assert.match(
			output,
			/^scope=(?:docs|routine|qualifying)\nreason=[^\n]+\n$/,
		);
		assert.equal(output.includes("qualification_required"), false);
		assert.equal(output.includes("scope=product"), false);
		assert.equal(output.includes("scope=full"), false);
	}
	const unsupportedFlag = f.runCli({
		sha: routine,
		payload: { before: docs, after: routine },
		trustedBase: docs,
		args: ["--github-output", join(f.root, "unsupported-output.txt")],
	});
	assert.notEqual(unsupportedFlag.status, 0);
	assert.equal(unsupportedFlag.output, null);
});

test("CLI authenticates trusted policy and inventory without candidate proof", (t) => {
	const f = cliFixture(t, { withInventory: true });
	f.write(post, prose.replace("普通", "一般"));
	const after = f.commit();
	const payload = { before: f.base, after };
	const ok = f.runCli({ sha: after, payload });
	assert.equal(ok.status, 0, ok.stderr);
	assert.equal(ok.output, "scope=routine\nreason=demo prose\n");
	const wrongPolicy = f.runCli({
		sha: after,
		payload,
		policySha: "0".repeat(64),
	});
	assert.notEqual(wrongPolicy.status, 0);
	assert.equal(wrongPolicy.output, null);
	const wrongTrustedHead = f.runCli({
		sha: after,
		payload,
		trustedHead: after,
	});
	assert.notEqual(wrongTrustedHead.status, 0);
	assert.equal(wrongTrustedHead.output, null);
	const candidateCopy = f.runCli({
		sha: after,
		payload,
		script: join(f.repo, "scripts/ci-scope.mjs"),
	});
	assert.notEqual(candidateCopy.status, 0);
	assert.equal(candidateCopy.output, null);
	const wrongBase = f.runCli({
		sha: after,
		payload,
		trustedBase: "f".repeat(40),
	});
	assert.notEqual(wrongBase.status, 0);
	assert.equal(wrongBase.output, null);
	const wrongInventory = f.runCli({
		sha: after,
		payload,
		inventorySha: "0".repeat(64),
	});
	assert.equal(wrongInventory.status, 0, wrongInventory.stderr);
	assert.equal(
		wrongInventory.output,
		"scope=qualifying\nreason=unverified inventory\n",
	);
	const unboundInventory = f.runCli({
		sha: after,
		payload,
		inventorySha: null,
	});
	assert.equal(unboundInventory.status, 0, unboundInventory.stderr);
	assert.equal(
		unboundInventory.output,
		"scope=qualifying\nreason=unverified inventory\n",
	);
	const exemption = f.runCli({
		sha: after,
		payload,
		args: ["--inventory", join(f.repo, "scripts/ci-scope.inventory.json")],
	});
	assert.notEqual(exemption.status, 0);
	assert.equal(exemption.output, null);
});

test("CLI ignores candidate inventory and requires exact static entries", (t) => {
	const unverified = cliFixture(t);
	unverified.write(post, prose.replace("普通", "一般"));
	const after = unverified.commit();
	unverified.write(
		"scripts/ci-scope.inventory.json",
		Buffer.from(JSON.stringify([staticExclusion()])),
	);
	const candidateInventory = unverified.runCli({
		sha: after,
		payload: { before: unverified.base, after },
	});
	assert.equal(candidateInventory.status, 0, candidateInventory.stderr);
	assert.equal(
		candidateInventory.output,
		"scope=qualifying\nreason=missing inventory\n",
	);
	const committedCandidate = cliFixture(t);
	committedCandidate.write(
		"scripts/ci-scope.inventory.json",
		Buffer.from(JSON.stringify([staticExclusion()])),
	);
	committedCandidate.write(post, prose.replace("普通", "一般"));
	const candidateCommit = committedCandidate.commit();
	const candidateCommittedRun = committedCandidate.runCli({
		sha: candidateCommit,
		payload: { before: committedCandidate.base, after: candidateCommit },
	});
	assert.equal(candidateCommittedRun.status, 0, candidateCommittedRun.stderr);
	assert.match(candidateCommittedRun.output, /^scope=qualifying\n/);

	const tampered = cliFixture(t, { withInventory: true });
	tampered.write(post, prose.replace("Example", "Title"));
	const committed = tampered.commit();
	tampered.write(post, prose.replace("普通", "一般"));
	const worktreeOnly = tampered.runCli({
		sha: committed,
		payload: { before: tampered.base, after: committed },
	});
	assert.equal(worktreeOnly.status, 0, worktreeOnly.stderr);
	assert.equal(
		worktreeOnly.output,
		"scope=qualifying\nreason=non-prose change\n",
	);

	const policyEdit = cliFixture(t, { withInventory: true });
	policyEdit.write("scripts/ci-scope.mjs", "// candidate edit\n");
	const changedPolicy = policyEdit.commit();
	const policyRun = policyEdit.runCli({
		sha: changedPolicy,
		payload: { before: policyEdit.base, after: changedPolicy },
	});
	assert.equal(policyRun.status, 0, policyRun.stderr);
	assert.equal(policyRun.output, "scope=qualifying\nreason=qualifying path\n");

	for (const inventory of [
		[{ ...staticExclusion(), previous: "0".repeat(40) }],
		[{ ...staticExclusion(), blob: "0".repeat(40) }],
		[{ ...staticExclusion(), base: "0".repeat(40) }],
		[{ ...staticExclusion(), extra: true }],
		[missingPolicyEntry()],
	]) {
		const bound = cliFixture(t, {
			withInventory: true,
			inventory,
		});
		bound.write(post, prose.replace("普通", "一般"));
		const changed = bound.commit();
		const run = bound.runCli({
			sha: changed,
			payload: { before: bound.base, after: changed },
		});
		assert.equal(run.status, 0, run.stderr);
		assert.equal(run.output, "scope=qualifying\nreason=unverified inventory\n");
	}
});

test("CLI fails closed on unverified target and event identity", (t) => {
	const f = cliFixture(t);
	f.write("AGENTS.md", "# Repository guidance\n");
	const after = f.commit();
	const payload = { before: f.base, after };
	const wrongSha = f.runCli({ sha: f.base, payload });
	assert.notEqual(wrongSha.status, 0);
	assert.equal(wrongSha.output, null);
	const wrongTrustedBase = f.runCli({
		sha: after,
		payload,
		trustedBase: after,
	});
	assert.notEqual(wrongTrustedBase.status, 0);
	assert.equal(wrongTrustedBase.output, null);
	const missingEvent = f.runCli({
		sha: after,
		eventPath: join(f.root, "missing.json"),
	});
	assert.notEqual(missingEvent.status, 0);
	assert.equal(missingEvent.output, null);
	const unknownEvent = f.runCli({
		sha: after,
		eventName: "schedule",
		payload,
	});
	assert.notEqual(unknownEvent.status, 0);
	assert.equal(unknownEvent.output, null);
	const zeroBefore = f.runCli({
		sha: after,
		payload: { before: "0".repeat(40), after },
	});
	assert.equal(zeroBefore.status, 0, zeroBefore.stderr);
	assert.equal(
		zeroBefore.output,
		"scope=qualifying\nreason=incomplete comparison\n",
	);
	const noInventory = cliFixture(t);
	noInventory.write(post, prose.replace("普通", "一般"));
	const routine = noInventory.commit();
	const missingInventory = noInventory.runCli({
		sha: routine,
		payload: { before: noInventory.base, after: routine },
	});
	assert.equal(missingInventory.status, 0, missingInventory.stderr);
	assert.equal(
		missingInventory.output,
		"scope=qualifying\nreason=missing inventory\n",
	);
});

test("CLI rejects TARGET_SHA for pull_request and push", (t) => {
	const f = cliFixture(t);
	f.write("AGENTS.md", "# Repository guidance\n");
	const head = f.commit();
	const pushTarget = f.runCli({
		sha: head,
		targetSha: head,
		payload: { before: f.base, after: head },
	});
	assert.notEqual(pushTarget.status, 0);
	assert.equal(pushTarget.output, null);
	const tree = f.git("rev-parse", "HEAD^{tree}");
	const merge = f.git(
		"commit-tree",
		tree,
		"-p",
		f.base,
		"-p",
		head,
		"-m",
		"merge",
	);
	f.git("reset", "--hard", merge);
	const prTarget = f.runCli({
		eventName: "pull_request",
		sha: merge,
		targetSha: head,
		payload: {
			pull_request: { base: { sha: f.base }, head: { sha: head } },
		},
	});
	assert.notEqual(prTarget.status, 0);
	assert.equal(prTarget.output, null);
});

test("CLI binds workflow_dispatch target and dispatch-ref policy separately", (t) => {
	const f = cliFixture(t);
	f.write("AGENTS.md", "# Repository guidance\n");
	const target = f.commit();
	const basePolicy = readFileSync(join(f.repo, "scripts/ci-scope.mjs"));
	f.write(
		"scripts/ci-scope.mjs",
		Buffer.concat([basePolicy, Buffer.from("\n// dispatch-ref policy\n")]),
	);
	const dispatch = f.commit();
	const dispatchPolicy = readFileSync(join(f.repo, "scripts/ci-scope.mjs"));
	f.write("scripts/ci-scope.mjs", dispatchPolicy, f.trusted);
	const dispatchPolicySha = sha256(dispatchPolicy);
	f.git("reset", "--hard", target);
	const ok = f.runCli({
		eventName: "workflow_dispatch",
		sha: dispatch,
		trustedBase: dispatch,
		policySha: dispatchPolicySha,
		targetSha: target,
	});
	assert.equal(ok.status, 0, ok.stderr);
	assert.equal(ok.output, "scope=qualifying\nreason=release\n");
	const wrongTrustedBase = f.runCli({
		eventName: "workflow_dispatch",
		sha: dispatch,
		trustedBase: target,
		policySha: dispatchPolicySha,
		targetSha: target,
	});
	assert.notEqual(wrongTrustedBase.status, 0);
	assert.equal(wrongTrustedBase.output, null);
	f.git("reset", "--hard", dispatch);
	const staleTarget = f.runCli({
		eventName: "workflow_dispatch",
		sha: dispatch,
		trustedBase: dispatch,
		policySha: dispatchPolicySha,
		targetSha: target,
	});
	assert.notEqual(staleTarget.status, 0);
	assert.equal(staleTarget.output, null);
	f.git("reset", "--hard", f.base);
	f.write("scripts/ci-scope.mjs", basePolicy);
	f.write("other.txt", "unrelated integrated branch\n");
	const sibling = f.commit();
	f.git("reset", "--hard", target);
	const unintegrated = f.runCli({
		eventName: "workflow_dispatch",
		sha: sibling,
		trustedBase: sibling,
		policySha: f.policySha,
		targetSha: target,
	});
	assert.notEqual(unintegrated.status, 0);
	assert.equal(unintegrated.output, null);
	f.git("reset", "--hard", target);
	for (const targetSha of [undefined, "abc", "e".repeat(40)]) {
		const invalidTarget = f.runCli({
			eventName: "workflow_dispatch",
			sha: dispatch,
			trustedBase: dispatch,
			policySha: dispatchPolicySha,
			targetSha,
		});
		assert.notEqual(invalidTarget.status, 0);
		assert.equal(invalidTarget.output, null);
	}
});

test("CLI verifies tested merge parents, tree and trusted base", (t) => {
	const f = cliFixture(t);
	f.write("AGENTS.md", "# Repository guidance\n");
	const head = f.commit();
	const tree = f.git("rev-parse", "HEAD^{tree}");
	const merge = (parents, treeSha, message) =>
		f.git(
			"commit-tree",
			treeSha,
			...parents.flatMap((parent) => ["-p", parent]),
			"-m",
			message,
		);
	const valid = merge([f.base, head], tree, "merge");
	const wrongParents = merge([head, f.base], tree, "parents");
	const wrongTree = merge(
		[f.base, head],
		f.git("rev-parse", `${f.base}^{tree}`),
		"tree",
	);
	const payload = {
		pull_request: { base: { sha: f.base }, head: { sha: head } },
	};
	f.git("reset", "--hard", valid);
	const ok = f.runCli({
		eventName: "pull_request",
		sha: valid,
		payload,
	});
	assert.equal(ok.status, 0, ok.stderr);
	assert.equal(ok.output, "scope=docs\nreason=guidance prose\n");
	const stalePolicy = f.runCli({
		eventName: "pull_request",
		sha: valid,
		payload,
		trustedBase: head,
	});
	assert.notEqual(stalePolicy.status, 0);
	assert.equal(stalePolicy.output, null);
	f.git("reset", "--hard", wrongParents);
	const parentsRun = f.runCli({
		eventName: "pull_request",
		sha: wrongParents,
		payload,
	});
	assert.notEqual(parentsRun.status, 0);
	assert.equal(parentsRun.output, null);
	f.git("reset", "--hard", wrongTree);
	const treeRun = f.runCli({
		eventName: "pull_request",
		sha: wrongTree,
		payload,
	});
	assert.notEqual(treeRun.status, 0);
	assert.equal(treeRun.output, null);
});

test("CLI preserves history union and never credits tested-merge scope to push", (t) => {
	const f = cliFixture(t);
	f.write("AGENTS.md", "# Repository guidance\n");
	const head = f.commit();
	const docsMergeTree = f.git("merge-tree", "--write-tree", f.base, head);
	const docsMerge = f.git(
		"commit-tree",
		docsMergeTree,
		"-p",
		f.base,
		"-p",
		head,
		"-m",
		"tested merge",
	);
	f.git("reset", "--hard", f.base);
	f.write("package.json", "[]");
	f.commit();
	f.write("package.json", "{}");
	f.write("AGENTS.md", "# Repository guidance\n");
	const integrated = f.commit();
	const integratedTree = f.git("rev-parse", "HEAD^{tree}");
	assert.equal(integratedTree, docsMergeTree);
	f.git("reset", "--hard", docsMerge);
	const pr = f.runCli({
		eventName: "pull_request",
		sha: docsMerge,
		payload: {
			pull_request: { base: { sha: f.base }, head: { sha: head } },
		},
	});
	assert.equal(pr.status, 0, pr.stderr);
	assert.equal(pr.output, "scope=docs\nreason=guidance prose\n");
	f.git("reset", "--hard", integrated);
	const push = f.runCli({
		sha: integrated,
		payload: { before: f.base, after: integrated },
	});
	assert.equal(push.status, 0, push.stderr);
	assert.equal(push.output, "scope=qualifying\nreason=qualifying path\n");
});

test("CLI permits general docs additions without per-file inventory", (t) => {
	const architecture = "docs/architecture.md";
	const archive = "openspec/changes/archive/2026-08-01-example/design.md";
	const body = "# Architecture\n\nOriginal text.\n\nOutside.\n";
	const f = cliFixture(t, {
		baseFiles: {
			[architecture]: body,
			[archive]: "# Design\n\nOriginal text.\n\n",
		},
	});
	f.write(architecture, body.replace("Original", "Updated"));
	const afterEdit = f.commit();
	const editRun = f.runCli({
		sha: afterEdit,
		payload: { before: f.base, after: afterEdit },
	});
	assert.equal(editRun.status, 0, editRun.stderr);
	assert.equal(editRun.output, "scope=docs\nreason=guidance prose\n");
	f.write("docs/notes/new-guide.md", "# Guide\n\nPlain addition.\n\n");
	const afterAddition = f.commit();
	const additionRun = f.runCli({
		sha: afterAddition,
		payload: { before: afterEdit, after: afterAddition },
		trustedBase: afterEdit,
	});
	assert.equal(additionRun.status, 0, additionRun.stderr);
	assert.equal(additionRun.output, "scope=docs\nreason=guidance prose\n");
	f.write(archive, "# Design\n\nUpdated text.\n\n");
	const afterArchive = f.commit();
	const archiveRun = f.runCli({
		sha: afterArchive,
		payload: { before: afterAddition, after: afterArchive },
		trustedBase: afterAddition,
	});
	assert.equal(archiveRun.status, 0, archiveRun.stderr);
	assert.equal(archiveRun.output, "scope=docs\nreason=guidance prose\n");
	f.write("docs/notes/markup.md", "# Guide\n\n[a](b)\n\n");
	const afterMarkup = f.commit();
	const markupRun = f.runCli({
		sha: afterMarkup,
		payload: { before: afterArchive, after: afterMarkup },
		trustedBase: afterArchive,
	});
	assert.equal(markupRun.status, 0, markupRun.stderr);
	assert.equal(markupRun.output, "scope=qualifying\nreason=non-prose change\n");
});

test("CLI passes NUL-safe paths without shell evaluation", (t) => {
	const f = cliFixture(t, { weird: true });
	f.write("src/content/posts/odd\n$(touch marker).md", "text");
	const after = f.commit();
	const run = f.runCli({
		sha: after,
		payload: { before: f.base, after },
	});
	assert.equal(run.status, 0, run.stderr);
	assert.equal(run.output, "scope=qualifying\nreason=qualifying path\n");
	for (const marker of ["repo_pwn", "trusted_pwn", "marker"]) {
		assert.equal(existsSync(join(f.root, marker)), false);
	}
});

test("reviewed inventory lists only existing visible unshipped demo posts", () => {
	const entries = JSON.parse(
		readFileSync(new URL("./ci-scope.inventory.json", import.meta.url), "utf8"),
	);
	const expectedPaths = [
		"src/content/posts/code-examples.md",
		"src/content/posts/firefly.md",
		"src/content/posts/guide/firefly-layout-system.md",
		"src/content/posts/guide/firefly-wiki-link.md",
		"src/content/posts/guide/index.md",
		"src/content/posts/katex-math-example.md",
		"src/content/posts/markdown-extended.md",
		"src/content/posts/markdown-mermaid.md",
		"src/content/posts/markdown-plantuml.md",
		"src/content/posts/markdown-tutorial.md",
		"src/content/posts/video.md",
	];
	assert.deepEqual(
		entries.map((entry) => entry.path),
		expectedPaths,
	);
	for (const entry of entries) {
		assert.deepEqual(Object.keys(entry).sort(), [
			"fixture",
			"generated",
			"package",
			"path",
			"policy",
			"starter",
			"visible",
		]);
		assert.equal(entry.visible, true);
		assert.equal(entry.package, false);
		assert.equal(entry.starter, false);
		assert.equal(entry.fixture, false);
		assert.equal(entry.generated, false);
		assert.equal(entry.policy, false);
		const source = readFileSync(
			new URL(`../${entry.path}`, import.meta.url),
			"utf8",
		);
		const frontmatter = source.split("\n---\n", 1)[0];
		assert.equal(source.startsWith("---\n"), true, entry.path);
		assert.equal(
			/\b(?:draft|unlisted|noindex):\s*true\b/.test(frontmatter),
			false,
		);
	}
});
