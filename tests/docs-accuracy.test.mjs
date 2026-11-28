import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (p) =>
	readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("F-66: config README documents music as enabled by default", () => {
	const readme = read("src/config/README.md");
	assert.ok(readme.includes("默认开启"));
	assert.ok(!readme.includes("侧栏音乐是默认关闭"));
	assert.ok(!readme.includes("默认条目为 `false`"));
});

test("F-87: vscode recommends the YAML and Front Matter extensions", () => {
	const recs = JSON.parse(read(".vscode/extensions.json")).recommendations;
	assert.ok(recs.includes("redhat.vscode-yaml"));
	assert.ok(recs.includes("eliostruyf.vscode-front-matter"));
});

test("F-88: markdown style docs describe the real loading chain", () => {
	const doc = read("docs/markdown-extensions.md");
	assert.ok(doc.includes("stylesheetPacks"));
	assert.ok(doc.includes("markdown/disclosures.css"));
	assert.ok(doc.includes("markdown/generic.styl"));
	assert.ok(!doc.includes("markdown-extend.styl"));
});

test("F-89: docs reference the atom manifest instead of hard-coded counts", () => {
	const m3e = read("docs/m3e-standard.md");
	assert.ok(!/60 个：|64 个|63 个/.test(m3e));
	assert.ok(m3e.includes("atoms/manifest.json"));
	assert.ok(!m3e.includes("--btn-card-bg"));
	const atomic = read("docs/atomic-structure.md");
	assert.ok(!/60 个|64 个|63 个/.test(atomic));
	const fab = read("docs/fab-system.md");
	assert.ok(!fab.includes("350ms"));
});

test("F-92: markdown demo uses GFM pipe tables and reachable links", () => {
	const post = read("src/content/posts/markdown.md");
	assert.ok(post.split("\n").some((line) => line.startsWith("|")));
	assert.ok(!post.includes("foo.bar"));
	assert.ok(!post.includes("local-doc.html"));
});

test("F-93: extended markdown demo has no upstream branding", () => {
	const post = read("src/content/posts/markdown-extended.md");
	assert.ok(!post.includes("Fuwari"));
	assert.ok(!post.includes("Fabrizz"));
});

test("F-94: unreferenced public music covers are removed", () => {
	assert.equal(
		existsSync(new URL("../public/assets/music/cover", import.meta.url)),
		false,
	);
});

test("F-101: issue templates do not auto-assign upstream authors", () => {
	for (const name of ["01-bug_report.yml", "02-feature_request.yml"]) {
		const tpl = read(`.github/ISSUE_TEMPLATE/${name}`);
		assert.ok(!tpl.includes("assignees"));
		assert.ok(!tpl.includes("saicaca"));
	}
});

test("F-102: rules no longer point at the removed tests/atoms suite", () => {
	for (const name of ["rules/a11y.md", "rules/component-api.md"]) {
		assert.ok(!read(name).includes("tests/atoms"));
	}
});

test("F-103: READMEs and CONTRIBUTING list pnpm lint", () => {
	for (const name of [
		"README.md",
		"README.ja.md",
		"README.zh-CN.md",
		"README.zh-TW.md",
		"CONTRIBUTING.md",
	]) {
		assert.ok(read(name).includes("pnpm lint"), name);
	}
});

test("F-106: referenced repo paths exist", () => {
	assert.ok(read(".github/workflows/deploy.yml.example").includes(
		"docs/content-separation/README.md",
	));
	assert.ok(read("rules/pitfalls.md").includes(
		"src/integration/vite/icon/collections.ts",
	));
	assert.ok(existsSync(new URL("../docs/content-separation/README.md", import.meta.url)));
	assert.ok(existsSync(new URL("../src/integration/vite/icon/collections.ts", import.meta.url)));
});

test("F-20: integration README names the real API surface", () => {
	const readme = read("src/integration/README.md");
	assert.ok(readme.includes("detectThemeRepo"));
	assert.ok(readme.includes("paths.isThemeRepo"));
	assert.ok(!readme.includes("detectPluginMode"));
	assert.ok(!readme.includes("paths.isPluginMode"));
});
