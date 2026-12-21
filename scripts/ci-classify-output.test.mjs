import assert from "node:assert/strict";
import { test } from "node:test";
import {
	SCOPE_OUTPUT_KEYS,
	scopeToGitHubOutputLines,
} from "./lib/ci-classify-output.mjs";
import { classifyEntries } from "./lib/ci-scope.mjs";

test("scope GITHUB_OUTPUT contract matches workflow job outputs", () => {
	const sha = "a".repeat(40);
	const tree = "b".repeat(40);
	const scope = {
		...classifyEntries([{ status: "M", path: "docs/ci.md" }]),
		target: { sha, tree },
	};
	const lines = scopeToGitHubOutputLines(scope);
	assert.equal(lines.length, SCOPE_OUTPUT_KEYS.length);
	for (const key of SCOPE_OUTPUT_KEYS) {
		const line = lines.find((l) => l.startsWith(`${key}=`));
		assert.ok(line, `missing output line for ${key}`);
		assert.ok(line.length > key.length + 1, `empty value for ${key}`);
	}
	const map = Object.fromEntries(
		lines.map((line) => {
			const i = line.indexOf("=");
			return [line.slice(0, i), line.slice(i + 1)];
		}),
	);
	assert.equal(map.scope_class, "documentation");
	assert.equal(map.qualification_required, "false");
	assert.equal(map.build_install_required, "false");
	assert.equal(map.target_sha, sha);
	assert.equal(map.target_tree, tree);
	assert.equal(map.site_builds, "0");
	assert.equal(map.frozen_batches, "0");
	assert.match(map.browser_runs, /^\d+$/);
});

test("scope GITHUB_OUTPUT rejects incomplete scope (fail-closed)", () => {
	const scope = classifyEntries([{ status: "M", path: "docs/ci.md" }]);
	assert.throws(() => scopeToGitHubOutputLines(scope), /target_sha/);
});
