import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

test("R8.7 legacy private fails an isolated Astro build before rendering", (t) => {
	const root = mkdtempSync(join(tmpdir(), "r8-private-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	symlinkSync(resolve("node_modules"), join(root, "node_modules"), "dir");
	mkdirSync(join(root, "src/pages"), { recursive: true });
	mkdirSync(join(root, "content/posts"), { recursive: true });
	writeFileSync(
		join(root, "src/pages/index.astro"),
		"---\nimport {getCollection} from 'astro:content';\nawait getCollection('posts');\n---\n",
	);
	writeFileSync(
		join(root, "src/content.config.ts"),
		`import {suntoryCollections} from ${JSON.stringify(resolve("src/collections.ts"))}; export const collections=suntoryCollections();`,
	);
	writeFileSync(
		join(root, "content/posts/rejected.md"),
		"---\ntitle: Rejected\nid: rejected\npublished: 2026-01-01\nprivate: true\n---\n",
	);
	const result = spawnSync(resolve("node_modules/.bin/astro"), ["build"], {
		cwd: root,
		encoding: "utf8",
	});
	assert.notEqual(result.status, 0);
	assert.match(
		result.stdout + result.stderr,
		/Legacy field "private" was removed/,
	);
});
