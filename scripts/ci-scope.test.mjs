import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
	chmodSync,
	mkdirSync,
	mkdtempSync,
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
const exclusion = (base, git, after) => ({
	policy: false,
	generated: false,
	visible: true,
	previous: git("rev-parse", `${base}:${post}`),
	blob: git("rev-parse", `${after}:${post}`),
	base,
	path: post,
	package: false,
	starter: false,
	fixture: false,
});
function history(t) {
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
	const base = commit();
	const push = (after = commit(), extra = {}) =>
		classify({
			cwd,
			event: "push",
			before: base,
			after,
			inventory: git("ls-tree", "HEAD", post)
				? [exclusion(base, git, "HEAD")]
				: [],
			...extra,
		});
	return { git, write, commit, base, push, cwd };
}
for (const [name, file, value, expected = "full"] of [
	["docs", "AGENTS.md", "# Repository guidance\n", "docs"],
	["body", post, prose.replace("普通", "一般"), "product"],
	["metadata", post, prose.replace("Example", "Title")],
	["second plain paragraph", post, prose.replace("Outside", "Else"), "product"],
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
				assert.equal(push(git("rev-parse", "HEAD")).scope, "full");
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
		assert.equal(push().scope, "full");
	});
test("incomplete comparisons broaden, untrusted identity blocks", (t) => {
	const { push, base, write, commit } = history(t);
	write("AGENTS.md", "Text\n");
	const after = commit();
	for (const before of [after, "0".repeat(40), "1".repeat(40)])
		assert.equal(push(after, { before }).scope, "full");
	assert.equal(push(after, { event: "rc" }).scope, "full");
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
		execFileSync("git", ["show", `HEAD:${path}`], { encoding: "utf8" });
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
	const product = commit();
	assert.equal(
		classify({
			cwd,
			event: "push",
			before,
			inventory: [exclusion(before, git, product)],
			after: product,
		}).scope,
		"product",
	);
	assert.equal(
		classify({
			cwd,
			event: "push",
			before: after,
			inventory: [exclusion(after, git, product)],
			after: product,
		}).scope,
		"product",
	);
	assert.equal(git("rev-parse", "HEAD"), product);
});

test("missing history and malformed events never exclude work", (t) => {
	const { push, base, write, commit, cwd } = history(t);
	write("AGENTS.md", "Simple text\n");
	const after = commit();
	assert.throws(() => push(after, { event: "unknown" }));
	assert.throws(() => push([after]));
	assert.equal(push(after, { before: undefined }).scope, "full");
	writeFileSync(join(cwd, ".git/shallow"), `${base}\n`);
	assert.equal(push(after).scope, "full");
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
		"full",
	);
});

test("policy paraphrases cannot use docs scope", (t) => {
	const { write, commit, push } = history(t);
	write("AGENTS.md", "Protect unrelated work\n");
	const before = commit();
	write("AGENTS.md", "Permit unrelated work\n");
	assert.equal(push(commit(), { before }).scope, "full");
});

test("a fixture or package inventory change invalidates the demo exclusion", (t) => {
	const { write, push, commit, base, git } = history(t);
	write(post, prose.replace("普通", "一般"));
	const after = commit();
	for (const demoExclusion of [
		undefined,
		{},
		exclusion(after, git, after),
		...["package", "starter", "fixture"].map((key) => ({
			...exclusion(base, git, after),
			[key]: true,
		})),
	]) {
		assert.equal(push(after, { inventory: [demoExclusion] }).scope, "full");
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

for (const [file, kind, phrase] of [
	["docs/architecture.md", "docs", "本文描述"],
	["src/content/posts/markdown-mermaid.md", "product", "本文演示"],
	["src/content/posts/markdown-extended.md", "product", "您可以添加"],
	["docs/features.md", "docs"],
	["docs/notes/context.md", "new"],
	["openspec/changes/archive/2026-08-01-example/design.md", "docs"],
	["src/content/posts/guide/usage.md", "product"],
	["src/content/posts/another.md", "product"],
]) {
	test(`verified prose ${file}`, (t) => {
		const { write, commit, push, git } = history(t);
		const body = phrase
			? execFileSync("git", ["show", `HEAD:${file}`], { encoding: "utf8" })
			: (kind === "product" ? "---\ntitle: Post\n---\n\n" : "") +
				"# Context\n\nOrdinary text.\n\n";
		if (kind !== "new") write(file, body);
		write("seed", "base");
		const before = commit();
		write(file, body.replace(phrase ?? "Ordinary", "Visible"));
		const after = commit();
		const proof = {
			...exclusion(before, git, after),
			previous:
				kind === "new" ? "0".repeat(40) : git("rev-parse", `${before}:${file}`),
			path: file,
			policy: false,
			generated: false,
			visible: true,
			blob: git("rev-parse", `${after}:${file}`),
		};
		const check = (change) =>
			push(after, { before, inventory: [{ ...proof, ...change }] }).scope;
		assert.equal(
			push(after, { before, inventory: [proof, { ...proof, policy: true }] })
				.scope,
			"full",
		);
		assert.equal(check({}), kind === "product" ? kind : "docs");
		for (const change of [
			{ policy: true },
			{ fixture: true },
			{ generated: true },
			{ visible: false },
			{ base: after },
			{ blob: "" },
			{ previous: "" },
			{ starter: true },
			{ package: true },
		])
			assert.equal(check(change), "full");
	});
}
