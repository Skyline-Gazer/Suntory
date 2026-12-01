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
import { downloadCover, prepareCoverOutput } from "./generate-vndb-covers.ts";
import { inspectConfig, inspectProject } from "./lib/config-module-boundary.ts";
import { scanEnvAccess } from "./lib/env-boundary.ts";
import {
	isSafeRelativePath,
	resolveCoverPath,
	resolveWithinRoot,
	resolveWorkspacePath,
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

test("SEC-R11-02/D1: cover paths stay inside a trusted workspace", () => {
	const workspace = tempRoot("vndb-unit");
	const outside = tempRoot("vndb-unit-outside");
	try {
		mkdirSync(path.join(workspace, "public", "vndb-covers"), {
			recursive: true,
		});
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
			assert.equal(
				resolveCoverPath("public/vndb-covers", id, workspace),
				null,
				`accepted ${id}`,
			);
		}
		for (const id of ["v123", "u1", "abc_DEF-9"]) {
			assert.equal(
				resolveCoverPath("public/vndb-covers", id, workspace),
				path.join(workspace, "public", "vndb-covers", `${id}.webp`),
			);
		}
		if (canSymlink) {
			symlinkSync(
				outside,
				path.join(workspace, "public", "vndb-covers", "dir.webp"),
			);
			assert.equal(
				resolveCoverPath("public/vndb-covers", "dir", workspace),
				null,
			);
			const redirected = tempRoot("vndb-unit-redirect");
			try {
				symlinkSync(outside, path.join(redirected, "public"));
				assert.equal(
					resolveWorkspacePath(redirected, "public/vndb-covers", "v1.webp"),
					null,
				);
			} finally {
				rmSync(redirected, { recursive: true, force: true });
			}
			const linkRoot = path.join(outside, "workspace-link");
			symlinkSync(workspace, linkRoot);
			assert.equal(
				resolveCoverPath("public/vndb-covers", "v1", linkRoot),
				path.join(workspace, "public", "vndb-covers", "v1.webp"),
			);
		}
	} finally {
		rmSync(workspace, { recursive: true, force: true });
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

test("SEC-R11-04/D1: new-post rejects a redirected src/content ancestor", () => {
	const root = tempRoot("new-post-redirect");
	const outside = tempRoot("new-post-redirect-outside");
	try {
		mkdirSync(path.join(root, "src"), { recursive: true });
		if (canSymlink) {
			symlinkSync(outside, path.join(root, "src", "content"));
			const result = spawnSync(process.execPath, [cli, "escape-post"], {
				cwd: root,
				encoding: "utf8",
			});
			assert.notEqual(result.status, 0);
			assert.deepEqual(readdirSync(outside), []);
		}
	} finally {
		rmSync(root, { recursive: true, force: true });
		rmSync(outside, { recursive: true, force: true });
	}
});

test("SEC-R11-04/D1: a symlinked workspace root is canonicalized, not rejected", () => {
	if (!canSymlink) return;
	const real = tempRoot("workspace-real");
	const linkParent = tempRoot("workspace-link-holder");
	const link = path.join(linkParent, "workspace");
	try {
		symlinkSync(real, link);
		mkdirSync(path.join(real, "src", "content", "posts"), {
			recursive: true,
		});
		const result = spawnSync(process.execPath, [cli, "root-link-post"], {
			cwd: link,
			encoding: "utf8",
		});
		assert.equal(result.status, 0, result.stderr);
		assert.equal(
			existsSync(
				path.join(real, "src", "content", "posts", "root-link-post.md"),
			),
			true,
		);
	} finally {
		rmSync(linkParent, { recursive: true, force: true });
		rmSync(real, { recursive: true, force: true });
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

test("OD-01: env scanner resolves provable keys and fails closed", () => {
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
			"const { SECRET } = import.meta.env; export default SECRET;",
		)[0].reason,
		"non-public",
	);
});

test("OD-01: env scanner rejects mutable, shadowed, aliased and dynamic access", () => {
	const cases = [
		"let k = 'PUBLIC_X'; k = 'SECRET'; import.meta.env[k];",
		"const k = 'PUBLIC_X'; k = 'SECRET'; import.meta.env[k];",
		"const k = 'PUBLIC_X'; function f(){ const k = 'SECRET'; return import.meta.env[k]; }",
		"function f(k){ return import.meta.env[k]; }",
		"const m = import.meta; m.env.SECRET;",
		"import.meta[process.env.K];",
		"const env = import.meta.env; env.SECRET;",
	];
	for (const source of cases) {
		const findings = scanEnvAccess("x.ts", source);
		assert.equal(findings[0]?.reason, "unresolved", source);
	}
});

test("OD-01: env scanner covers Astro/Svelte markup and TSX", () => {
	assert.equal(
		scanEnvAccess(
			"x.astro",
			"---\nconst a = 1;\n---\n<div>{import.meta.env.SECRET}</div>\n",
		)[0].reason,
		"non-public",
	);
	assert.equal(
		scanEnvAccess("x.svelte", "<div>{import.meta.env.SECRET}</div>")[0].reason,
		"non-public",
	);
	assert.equal(
		scanEnvAccess("x.svelte", "{#if import.meta.env.SECRET}")[0].reason,
		"unresolved",
	);
	assert.equal(
		scanEnvAccess(
			"x.tsx",
			"export const x = <div>{import.meta.env.SECRET}</div>;",
		)[0].reason,
		"non-public",
	);
});

test("OD-01: env scanner sees whitespace/comment-separated import.meta", () => {
	assert.equal(
		scanEnvAccess("x.ts", "import . meta . env . SECRET;")[0].reason,
		"non-public",
	);
	assert.equal(
		scanEnvAccess("x.ts", "import /*a*/ . /*b*/ meta . env . SECRET;")[0]
			.reason,
		"non-public",
	);
	assert.equal(scanEnvAccess("x.ts", "import . meta;")[0].reason, "unresolved");
	assert.equal(
		scanEnvAccess(
			"x.astro",
			"<div>{import /*a*/ . meta . env . SECRET}</div>",
		)[0].reason,
		"non-public",
	);
	assert.equal(
		scanEnvAccess("x.svelte", "<div>{import . meta}</div>")[0].reason,
		"unresolved",
	);
});

test("OD-01: client source stays inside the public env projection", () => {
	const findings = [];
	for (const file of walk(path.join(repoRoot, "src"))) {
		if (!/\.(astro|svelte|[cm]?[jt]sx?)$/.test(file)) continue;
		findings.push(...scanEnvAccess(file, readFileSync(file, "utf8")));
	}
	assert.deepEqual(findings, []);
});

test("OD-01/D5: config guard inspects supported hook forms and names the rest", async () => {
	const objectForm = await inspectConfig({
		vite: {
			plugins: [
				{
					name: "object-form",
					resolveId: {
						order: "pre",
						handler(id) {
							return id === "virtual:server-config"
								? "\0virtual:server-config"
								: null;
						},
					},
				},
			],
		},
	});
	assert.equal(objectForm.offenders.length, 1);
	assert.equal(objectForm.inspectableHooks, 1);
	assert.deepEqual(objectForm.unresolved, []);

	const thrown = await inspectConfig({
		vite: {
			plugins: [
				{
					name: "boom",
					resolveId() {
						throw new Error("nope");
					},
				},
			],
		},
	});
	assert.ok(thrown.unresolved.length > 0);
	assert.ok(thrown.unresolved.every((entry) => entry.includes("threw")));

	const callback = await inspectConfig({ vite: { plugins: [() => ({})] } });
	assert.equal(callback.unresolved.length, 1);
	assert.match(callback.unresolved[0], /callback not expanded/);

	const unsupported = await inspectConfig({
		vite: { plugins: [{ name: "weird", resolveId: { order: "pre" } }] },
	});
	assert.match(unsupported.unresolved[0], /hook form not supported/);

	const promised = await inspectConfig({
		vite: {
			plugins: [
				Promise.resolve({
					name: "async-evil",
					resolveId(id) {
						return id === "virtual:secret" ? "\0virtual:secret" : null;
					},
				}),
			],
		},
	});
	assert.equal(promised.offenders.length, 1);

	const rejected = await inspectConfig({
		vite: { plugins: [Promise.reject(new Error("no"))] },
	});
	assert.match(rejected.unresolved[0], /promise rejected/);

	const alias = await inspectConfig({
		vite: {
			resolve: { alias: [{ find: "virtual:secret", replacement: "/tmp/x" }] },
		},
	});
	assert.equal(alias.offenders.length, 1);
	assert.equal(alias.aliasEntries, 1);
});

test("OD-01/D5: config loader detects a forbidden module registered through imports", async () => {
	const root = tempRoot("config-loader");
	try {
		mkdirSync(path.join(root, "src"), { recursive: true });
		writeFileSync(
			path.join(root, "package.json"),
			JSON.stringify({ name: "synthetic", private: true, type: "module" }),
		);
		if (canSymlink) {
			symlinkSync(
				path.join(repoRoot, "node_modules"),
				path.join(root, "node_modules"),
				"dir",
			);
			writeFileSync(
				path.join(root, "evil-plugin.mjs"),
				'export function evil() { return { name: "evil", resolveId: { handler(id) { return id === "virtual:server-config" ? "\\0evil" : null; } } }; }\n',
			);
			writeFileSync(
				path.join(root, "astro.config.mjs"),
				'import { defineConfig } from "astro/config";\nimport { evil } from "./evil-plugin.mjs";\nexport default defineConfig({ vite: { plugins: [evil()] } });\n',
			);
			const report = await inspectProject(root);
			assert.equal(report.offenders.length, 1);
			assert.match(report.offenders[0], /virtual:server-config/);
			assert.deepEqual(report.unresolved, []);
		}
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("OD-01/D5: actual Astro/Vite config has no unaccounted unresolved entries", async () => {
	const report = await inspectProject(repoRoot);
	assert.deepEqual(report.offenders, []);
	assert.deepEqual(report.unresolved, []);
	assert.ok(report.plugins > 0, "no Vite plugin was inspected");
	assert.ok(report.integrations > 0, "no integration was observed");
	assert.ok(report.aliasEntries > 0, "no alias was observed");
	assert.equal(
		report.excluded.filter((entry) => entry.startsWith("plugin ")).length,
		report.plugins,
	);
	assert.ok(
		report.excluded.some((entry) => entry.includes("astro:config:setup")),
		"integration lifecycle must be named as a downstream obligation",
	);
});

test("SEC-R11-02/D1: cover directory initialization validates before mkdir", async () => {
	const workspace = tempRoot("vndb-init");
	const outside = tempRoot("vndb-init-outside");
	const valid = tempRoot("vndb-init-valid");
	try {
		writeFileSync(path.join(outside, "SENTINEL.txt"), "OUTSIDE");
		if (canSymlink) {
			symlinkSync(outside, path.join(workspace, "public"));
			const prepared = await prepareCoverOutput(
				workspace,
				"public/vndb-covers",
			);
			assert.equal(prepared, null);
			assert.deepEqual(readdirSync(outside).sort(), ["SENTINEL.txt"]);
		}
		const preparedValid = await prepareCoverOutput(valid, "public/vndb-covers");
		assert.equal(preparedValid, path.join(valid, "public", "vndb-covers"));
		assert.ok(lstatSync(preparedValid).isDirectory());
	} finally {
		rmSync(workspace, { recursive: true, force: true });
		rmSync(outside, { recursive: true, force: true });
		rmSync(valid, { recursive: true, force: true });
	}
});

test("SEC-R11-02/D7: VNDB E2E keeps writes inside an owned workspace", async () => {
	const parent = tempRoot("vndb-e2e-parent");
	const workspace = path.join(parent, "workspace");
	const outside = path.join(parent, "outside");
	const coverDir = path.join(workspace, "public", "vndb-covers");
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
	// Exact escaped target for the supplied id `../../SUNTORY-E2E-PWN`.
	const escaped = path.resolve(coverDir, "../../SUNTORY-E2E-PWN.webp");
	try {
		mkdirSync(coverDir, { recursive: true });
		mkdirSync(outside, { recursive: true });
		const sentinel = path.join(coverDir, "SENTINEL.webp");
		writeFileSync(sentinel, "SENTINEL");
		writeFileSync(path.join(outside, "SENTINEL.txt"), "OUTSIDE");
		assert.equal(escaped, path.join(workspace, "SUNTORY-E2E-PWN.webp"));

		const bad = await downloadCover(
			{ id: "../../SUNTORY-E2E-PWN", vn: { image: { thumbnail: url } } },
			"public/vndb-covers",
			workspace,
		);
		assert.equal(bad, false);
		assert.equal(existsSync(escaped), false);
		assert.equal(readFileSync(sentinel, "utf8"), "SENTINEL");

		const good = await downloadCover(
			{ id: "v123", vn: { image: { thumbnail: url } } },
			"public/vndb-covers",
			workspace,
		);
		assert.equal(good, true);
		assert.ok(lstatSync(path.join(coverDir, "v123.webp")).isFile());

		if (canSymlink) {
			const redirected = tempRoot("vndb-e2e-redirect");
			try {
				symlinkSync(outside, path.join(redirected, "public"));
				const rejected = await downloadCover(
					{ id: "v456", vn: { image: { thumbnail: url } } },
					"public/vndb-covers",
					redirected,
				);
				assert.equal(rejected, false);
				assert.deepEqual(readdirSync(outside).sort(), ["SENTINEL.txt"]);
			} finally {
				rmSync(redirected, { recursive: true, force: true });
			}
			symlinkSync(outside, path.join(coverDir, "link.webp"));
			const linked = await downloadCover(
				{ id: "link", vn: { image: { thumbnail: url } } },
				"public/vndb-covers",
				workspace,
			);
			assert.equal(linked, false);
			assert.equal(
				readFileSync(path.join(outside, "SENTINEL.txt"), "utf8"),
				"OUTSIDE",
			);
		}
	} finally {
		await new Promise((resolve) => server.close(resolve));
		rmSync(parent, { recursive: true, force: true });
	}
});
