import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { checkLink, extractLinks } from "./check-doc-links.mjs";

const root = mkdtempSync(join(tmpdir(), "doc-links-"));

function file(relPath, contents = "# Title\n") {
	const path = join(root, relPath);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, contents);
	return path;
}

const source = file("docs/nested/source.md", "# 源\n\n## 二级 标题\n");
file("docs/nested/sibling.md", "# Sibling\n");
file("docs/a b/中文.md", "# 目标\n");
file("docs/nested/anchors.md", "# 文档\n\n## 安装步骤\n");

test("relative, encoded and nested links resolve", () => {
	assert.equal(checkLink("./sibling.md", source), null);
	assert.equal(checkLink("../a%20b/%E4%B8%AD%E6%96%87.md", source), null);
});

test("missing target is reported", () => {
	assert.match(checkLink("./missing.md", source).reason, /不存在/);
	assert.match(checkLink("/docs/absent.md", source).reason, /不存在/);
});

test("anchors are validated in the target document", () => {
	assert.equal(checkLink("./anchors.md#安装步骤", source), null);
	assert.match(checkLink("./anchors.md#不存在", source).reason, /锚点不存在/);
	assert.equal(checkLink("#二级-标题", source), null);
});

test("external URLs and bare anchors of external targets are skipped", () => {
	assert.equal(checkLink("https://example.com/a.md", source), null);
	assert.equal(checkLink("mailto:a@example.com", source), null);
	assert.equal(checkLink("//cdn.example.com/x.png", source), null);
});

test("code blocks and inline code do not produce links", () => {
	const links = extractLinks(
		"`[a](./x.md)`\n\n```\n[b](./y.md)\n```\n\n[c](./sibling.md)\n",
	);
	assert.deepEqual(
		links.map((link) => link.target),
		["./sibling.md"],
	);
});
