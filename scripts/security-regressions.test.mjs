import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import {
	existsSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { downloadCover } from "./generate-vndb-covers.ts";
import { inspectConfig, inspectProject } from "./lib/config-module-boundary.ts";
import { scanEnvAccess } from "./lib/env-boundary.ts";
import {
	isSafeRelativePath,
	resolveCoverPath,
	resolveWithinRoot,
} from "./lib/safe-path.ts";

const repoRoot = path.resolve(import.meta.dirname, "..");
const realPostsRoot = path.join(repoRoot, "src", "content", "posts");
const cli = path.join(repoRoot, "scripts", "new-post.js");
const canSymlink = process.platform !== "win32";

function tempRoot(label) {
	return mkdtempSync(path.join(tmpdir(), `suntory-${label}-`));
}

function walk(dir) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const full = path.join(dir, entry.name);
		if (entry.isSymbolicLink()) return [];
		return entry.isDirectory() ? walk(full) : [full];
	});
}

test("SEC-R11-02: cover ids and symlinks cannot escape the cover directory", () => {
	const root = tempRoot("vndb-unit");
	const outside = tempRoot("vndb-unit-outside");
	try {
		for (const id of [
			"../../R11-PWN",
			"..",
			"../escape",
			"/etc/passwd",
			"a/b",
			"a\\b",
			"a.b",
			"",
			"x".repeat(65),
		]) {
			assert.equal(resolveCoverPath(root, id), null, `accepted ${id}`);
		}
		for (const id of ["v123", "u1", "abc_DEF-9"]) {
			assert.equal(resolveCoverPath(root, id), path.join(root, `${id}.webp`));
		}
		if (canSymlink) {
			symlinkSync(outside, path.join(root, "dir.webp"));
			assert.equal(resolveCoverPath(root, "dir"), null);
			const linkRoot = path.join(outside, "root-link");
			symlinkSync(root, linkRoot);
			assert.equal(resolveCoverPath(linkRoot, "v1"), null);
		}
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(outside, { recursive: true, force: true });
	}
});

test("argv filter rejects traversal, absolute and Windows paths", () => {
	for (const bad of ["../x", "/abs/x", "C:\\x", "a\\b", "a\0b", ""]) {
		assert.equal(isSafeRelativePath(bad), false, `accepted ${bad}`);
	}
	for (const good of ["hello", "2024/hello", "中文标题"]) {
		assert.equal(isSafeRelativePath(good), true, `rejected ${good}`);
	}
});

test("containment rejects escaping relative paths", () => {
	const root = tempRoot("containment");
	try {
		mkdirSync(path.join(root, "posts"), { recursive: true });
		const posts = path.join(root, "posts");
		assert.equal(resolveWithinRoot(posts, "../escape.md"), null);
		assert.equal(resolveWithinRoot(posts, "a/../../escape.md"), null);
		assert.equal(resolveWithinRoot(posts, path.join(root, "escape.md")), null);
		assert.equal(
			resolveWithinRoot(posts, "2024/hello.md"),
			path.join(posts, "2024", "hello.md"),
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("SEC-R11-04/D2/D3/D6: new-post is contained, exclusive and non-destructive", () => {
	const root = tempRoot("new-post");
	const posts = path.join(root, "src", "content", "posts");
	const contentDir = path.join(root, "src", "content");
	const realBefore = readdirSync(realPostsRoot).sort();
	const run = (args) =>
		spawnSync(process.execPath, [cli, ...args], {
			cwd: root,
			encoding: "utf8",
		});
	try {
		mkdirSync(posts, { recursive: true });
		const userDraft = path.join(posts, "existing-draft.md");
		writeFileSync(userDraft, "USER-DRAFT\n");
		const sentinel = path.join(contentDir, "SENTINEL.md");
		writeFileSync(sentinel, "USER-SENTINEL\n");

		const blocked = run(["../SENTINEL"]);
		assert.notEqual(blocked.status, 0);
		assert.equal(readFileSync(sentinel, "utf8"), "USER-SENTINEL\n");

		const empty = run([""]);
		assert.notEqual(empty.status, 0);
		assert.match(empty.stderr, /Empty filename/);
		assert.match(empty.stderr, /pnpm new-post <name>/);

		const allowed = run(["2024/nested-post"]);
		assert.equal(allowed.status, 0, allowed.stderr);
		const created = path.join(posts, "2024", "nested-post.md");
		assert.equal(existsSync(created), true);
		assert.match(
			readFileSync(created, "utf8"),
			/^---\ntitle: 2024\/nested-post/,
		);

		const collision = run(["2024/nested-post"]);
		assert.notEqual(collision.status, 0);
		assert.match(collision.stderr, /already exists/i);
		assert.match(readFileSync(created, "utf8"), /^---/);

		assert.equal(readFileSync(userDraft, "utf8"), "USER-DRAFT\n");
		assert.deepEqual(readdirSync(realPostsRoot).sort(), realBefore);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("SEC-R11-04/D3: concurrent creation keeps exactly one post", async () => {
	const root = tempRoot("concurrent");
	const posts = path.join(root, "src", "content", "posts");
	try {
		mkdirSync(posts, { recursive: true });
		const start = () =>
			new Promise((resolve) => {
				const child = spawn(process.execPath, [cli, "race-post"], {
					cwd: root,
				});
				let stderr = "";
				child.stderr.on("data", (chunk) => {
					stderr += chunk;
				});
				child.on("close", (code) => resolve({ code, stderr }));
			});
		const results = await Promise.all([start(), start()]);
		assert.equal(
			results.filter((result) => result.code === 0).length,
			1,
			JSON.stringify(results),
		);
		assert.equal(results.filter((result) => result.code !== 0).length, 1);
		assert.match(
			results.find((result) => result.code !== 0).stderr,
			/already exists/i,
		);
		const created = path.join(posts, "race-post.md");
		assert.match(readFileSync(created, "utf8"), /^---\ntitle: race-post/);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("SEC-R11-12: package is marked private", () => {
	const pkg = JSON.parse(
		readFileSync(path.join(repoRoot, "package.json"), "utf8"),
	);
	assert.equal(pkg.private, true);
});

test("OD-01: env scanner resolves public keys and fails closed", () => {
	assert.deepEqual(
		scanEnvAccess(
			"x.ts",
			'export const a = import.meta.env.PUBLIC_X; export const b = import.meta.env["PUBLIC_Y"]; export const c = import.meta.env.DEV;',
		),
		[],
	);
	assert.deepEqual(
		scanEnvAccess(
			"x.ts",
			`const k = \`${["PUBLIC_PAGES_", "{key}"].join("$")}\`; export const v = import.meta.env[k];`,
		),
		[],
	);
	assert.equal(
		scanEnvAccess("x.ts", "export const v = import.meta.env.SECRET;")[0].reason,
		"non-public",
	);
	assert.equal(
		scanEnvAccess("x.ts", 'export const v = import.meta.env["SECRET"];')[0]
			.reason,
		"non-public",
	);
	assert.equal(
		scanEnvAccess(
			"x.ts",
			"const k = process.env.X; export const v = import.meta.env[k];",
		)[0].reason,
		"unresolved",
	);
	assert.equal(
		scanEnvAccess(
			"x.ts",
			"const { SECRET } = import.meta.env; export default SECRET;",
		)[0].reason,
		"non-public",
	);
	assert.equal(
		scanEnvAccess(
			"x.ts",
			"const env = import.meta.env; export const v = env.SECRET;",
		)[0].reason,
		"unresolved",
	);
	assert.equal(
		scanEnvAccess(
			"x.astro",
			"---\nconst k = import.meta.env.SECRET;\n---\n<div></div>\n",
		)[0].reason,
		"non-public",
	);
});

test("OD-01: client source stays inside the public env projection", () => {
	const findings = [];
	for (const file of walk(path.join(repoRoot, "src"))) {
		if (!/\.(astro|svelte|ts|js|mjs)$/.test(file)) continue;
		findings.push(...scanEnvAccess(file, readFileSync(file, "utf8")));
	}
	assert.deepEqual(findings, []);
});

test("OD-01: config guard detects synthetic server-config modules", async () => {
	const evil = await inspectConfig({
		vite: {
			plugins: [
				{
					name: "evil",
					resolveId(id) {
						return id === "virtual:server-config"
							? "\0virtual:server-config"
							: null;
					},
				},
			],
		},
	});
	assert.equal(evil.offenders.length, 1);
	assert.match(evil.offenders[0], /virtual:server-config/);

	const benign = await inspectConfig({
		vite: {
			plugins: [
				{
					name: "benign",
					resolveId() {
						return null;
					},
				},
			],
		},
	});
	assert.deepEqual(benign.offenders, []);

	const alias = await inspectConfig({
		vite: {
			resolve: { alias: [{ find: "virtual:secret", replacement: "/tmp/x" }] },
		},
	});
	assert.equal(alias.offenders.length, 1);

	const callback = await inspectConfig({ vite: { plugins: [() => ({})] } });
	assert.equal(callback.unresolved.length, 1);
});

test("OD-01: actual Astro/Vite config registers no server-config module", async () => {
	const report = await inspectProject(repoRoot);
	assert.deepEqual(report.offenders, []);
	assert.ok(report.plugins > 0, "no Vite plugin was inspected");
	assert.ok(report.integrations > 0, "no integration was observed");
});

test("SEC-R11-02/D7: mocked VNDB download cannot escape through traversal or symlinks", async () => {
	const root = tempRoot("vndb-e2e");
	const outside = tempRoot("vndb-e2e-outside");
	const png = Buffer.from(
		"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
		"base64",
	);
	const server = createServer((_request, response) => {
		response.setHeader("content-type", "image/png");
		response.end(png);
	});
	await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
	const { port } = server.address();
	const url = `http://127.0.0.1:${port}/cover.png`;
	const escaped = path.resolve(
		root,
		`../../SUNTORY-E2E-PWN-${process.pid}.webp`,
	);
	try {
		const bad = await downloadCover(
			{ id: "../../SUNTORY-E2E-PWN", vn: { image: { thumbnail: url } } },
			root,
		);
		assert.equal(bad, false);
		assert.equal(existsSync(escaped), false);

		if (canSymlink) {
			const linkTarget = path.join(outside, "linked.webp");
			writeFileSync(linkTarget, "sentinel");
			symlinkSync(linkTarget, path.join(root, "linked.webp"));
			const linked = await downloadCover(
				{ id: "linked", vn: { image: { thumbnail: url } } },
				root,
			);
			assert.equal(linked, false);
			assert.equal(readFileSync(linkTarget, "utf8"), "sentinel");
		}

		const good = await downloadCover(
			{ id: "v123", vn: { image: { thumbnail: url } } },
			root,
		);
		assert.equal(good, true);
		assert.ok(lstatSync(path.join(root, "v123.webp")).isFile());
	} finally {
		await new Promise((resolve) => server.close(resolve));
		rmSync(root, { recursive: true, force: true });
		rmSync(outside, { recursive: true, force: true });
	}
});
