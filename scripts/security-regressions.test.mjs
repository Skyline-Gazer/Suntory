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
import { runInNewContext } from "node:vm";
import matter from "gray-matter";
import { renderTocItemHTML } from "../src/utils/toc-shared.ts";
import { downloadCover, prepareCoverOutput } from "./generate-vndb-covers.ts";
import { inspectConfig, inspectProject } from "./lib/config-module-boundary.ts";
import { buildFeedUrn, canonicalLocale } from "./lib/content-identity.ts";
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
			/^---\ntitle: "2024\/nested-post"/,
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

// E-R2-002 v1.1 scaffold gate (Devin review finding, PR #112): a freshly
// scaffolded post must carry a feed-valid explicit `id` so it builds through
// the production identity gate unchanged (no FEED_DECLARED_ID_MISSING).
// Devin round-2 finding, PR #112: two leaf bundles whose stems share the last
// segment (e.g. tutorials/setup/index + tutorials/deploy/index) must scaffold
// distinct ids, or the per-locale feed uniqueness gate rejects the build.
test("new-post scaffold derives path-distinct ids for nested bundles", () => {
	const root = tempRoot("scaffold-distinct");
	const posts = path.join(root, "src", "content", "posts");
	try {
		mkdirSync(posts, { recursive: true });
		const run = (name) =>
			spawnSync(process.execPath, [cli, name], { cwd: root, encoding: "utf8" });
		const first = run("tutorials/setup/index");
		const second = run("tutorials/deploy/index");
		assert.equal(first.status, 0, first.stderr);
		assert.equal(second.status, 0, second.stderr);
		const idOf = (file) =>
			matter(readFileSync(path.join(posts, file), "utf8")).data.id;
		const a = idOf(path.join("tutorials", "setup", "index.md"));
		const b = idOf(path.join("tutorials", "deploy", "index.md"));
		assert.notEqual(a, b);
		assert.match(a, /setup/);
		assert.match(b, /deploy/);
		// Both must survive the production identity gate together.
		for (const id of [a, b]) {
			const identity = buildFeedUrn(id, "en");
			assert.ok(identity.ok, `id rejected: ${identity?.error}`);
		}
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("new-post scaffold emits a feed-valid explicit id (E-R2-002 v1.1)", () => {
	const root = tempRoot("scaffold-identity");
	const posts = path.join(root, "src", "content", "posts");
	try {
		mkdirSync(posts, { recursive: true });
		const run = spawnSync(process.execPath, [cli, "2024/hello-world"], {
			cwd: root,
			encoding: "utf8",
		});
		assert.equal(run.status, 0, run.stderr);
		const created = path.join(posts, "2024", "hello-world.md");
		assert.equal(existsSync(created), true);
		const data = matter(readFileSync(created, "utf8")).data;
		assert.equal(typeof data.id, "string");
		assert.match(data.id, /^[a-z0-9][a-z0-9_-]*$/);
		// The scaffolded identity must survive the production gate unchanged.
		const localeResult = canonicalLocale(data.lang || "en");
		assert.ok(
			localeResult.ok,
			`scaffold lang rejected: ${localeResult?.error}`,
		);
		const identity = buildFeedUrn(data.id, localeResult.normalized);
		assert.ok(identity.ok, `scaffold id rejected: ${identity?.error}`);
		assert.match(identity.urn, /^urn:post:[a-z0-9_-]+:en$/);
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
		assert.match(readFileSync(created, "utf8"), /^---\ntitle: "race-post"/);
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

test("SEC-R11-04: new-post quotes YAML title/slug and blocks URL-encoded traversal", () => {
	const root = tempRoot("new-post-yaml-enc");
	const posts = path.join(root, "src", "content", "posts");
	const contentDir = path.join(root, "src", "content");
	const run = (args) =>
		spawnSync(process.execPath, [cli, ...args], {
			cwd: root,
			encoding: "utf8",
		});
	try {
		mkdirSync(posts, { recursive: true });
		const sentinel = path.join(contentDir, "SENTINEL.md");
		writeFileSync(sentinel, "USER-SENTINEL\n");

		// URL-encoded traversal variants must be blocked
		for (const payload of [
			"..%2fSENTINEL",
			"%2e%2e%2fSENTINEL",
			"%2e%2e/SENTINEL",
			"..%5cSENTINEL",
			"%252e%252e%252fSENTINEL",
		]) {
			const res = run([payload]);
			assert.notEqual(res.status, 0, `accepted encoded traversal: ${payload}`);
			assert.equal(readFileSync(sentinel, "utf8"), "USER-SENTINEL\n");
		}

		// YAML injection payload in title must be safely quoted as a plain string
		const yamlPayload = "hello: world";
		const res = run([yamlPayload]);
		assert.equal(res.status, 0, res.stderr);
		const created = path.join(posts, `${yamlPayload}.md`);
		const raw = readFileSync(created, "utf8");
		assert.match(raw, /^---\ntitle: "hello: world"\n/);
		const parsed = matter(raw);
		assert.equal(parsed.data.title, yamlPayload);
		assert.equal(parsed.data.slug, yamlPayload);

		const percentName = "100% complete";
		const percentResult = run([percentName]);
		assert.equal(percentResult.status, 0, percentResult.stderr);
		assert.equal(
			matter(readFileSync(path.join(posts, `${percentName}.md`), "utf8")).data
				.slug,
			percentName,
		);
		assert.equal(parsed.data.draft, false);

		// Multi-line YAML injection payload must not inject frontmatter keys
		if (process.platform !== "win32") {
			const multilinePayload = "post-name\ndraft: true";
			const res2 = run([multilinePayload]);
			assert.equal(res2.status, 0, res2.stderr);
			const created2 = path.join(posts, `${multilinePayload}.md`);
			const parsed2 = matter(readFileSync(created2, "utf8"));
			assert.equal(parsed2.data.title, multilinePayload);
			assert.equal(parsed2.data.draft, false);
		}
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("SEC-R11-05a: serializeJsonLd prevents </script> breakout and about.astro uses it", async () => {
	const schemaUtils = await import("../src/utils/schema-utils.ts");
	assert.equal(
		typeof schemaUtils.serializeJsonLd,
		"function",
		"serializeJsonLd must be exported from src/utils/schema-utils.ts",
	);

	assert.throws(() => schemaUtils.serializeJsonLd(undefined), {
		name: "TypeError",
		message: "JSON-LD data must be JSON serializable",
	});

	const payload = {
		"@type": "Person",
		name: '</script><script>alert("xss")</script><!-- -->',
		bio: "a & b \u2028 \u2029",
	};
	const serialized = schemaUtils.serializeJsonLd(payload);
	assert.equal(serialized.includes("</script>"), false);
	assert.equal(serialized.includes("<"), false);
	assert.equal(serialized.includes(">"), false);
	assert.equal(serialized.includes("&"), false);
	assert.equal(serialized.includes("\u2028"), false);
	assert.equal(serialized.includes("\u2029"), false);
	assert.deepEqual(JSON.parse(serialized), payload);

	const aboutSource = readFileSync(
		path.join(repoRoot, "src", "pages", "about.astro"),
		"utf8",
	);
	assert.match(aboutSource, /serializeJsonLd\s*\(\s*jsonLd\s*\)/);
	assert.doesNotMatch(aboutSource, /JSON\.stringify\s*\(\s*jsonLd\s*\)/);
	const postRouteSource = readFileSync(
		path.join(repoRoot, "src", "pages", "posts", "[...slug].astro"),
		"utf8",
	);
	assert.match(
		postRouteSource,
		/import\s+PostSlugPage\s+from\s+["']@\/components\/features\/PostSlugPage\.astro["']/,
	);
	assert.match(postRouteSource, /<PostSlugPage\s+\{\.\.\.Astro\.props\}\s*\/>/);

	const articleSource = readFileSync(
		path.join(repoRoot, "src", "components", "features", "PostSlugPage.astro"),
		"utf8",
	);
	assert.match(articleSource, /set:html=\{serializeJsonLd\(jsonLd\)\}/);
	assert.doesNotMatch(articleSource, /JSON\.stringify\s*\(\s*jsonLd\s*\)/);
});

test("SEC-R11-05b: Calendar renders titles as text and preserves post ID segments", () => {
	const source = readFileSync(
		path.join(repoRoot, "src", "components", "widget", "Calendar.astro"),
		"utf8",
	);
	const renderer = source.match(
		/^ {2}function renderPostList\([\s\S]+?^ {2}}$/m,
	);
	assert.ok(renderer, "expected the Calendar list renderer");

	const makeElement = () => ({
		children: [],
		append(...nodes) {
			this.children.push(...nodes);
		},
		appendChild(node) {
			this.children.push(node);
		},
		set innerHTML(_) {
			assert.fail("Post list must render titles without an HTML sink");
		},
	});
	const target = {
		replaceChildren(node) {
			this.fragment = node;
		},
	};
	const post = {
		id: "series/c++?#",
		title: "Title <b>literal</b>",
		published: "2026-01-01",
	};
	runInNewContext(`${renderer[0]}\nrenderPostList(target, [post]);`, {
		document: {
			createDocumentFragment: makeElement,
			createElement: makeElement,
		},
		postUrlPrefix: "/blog/posts/",
		target,
		post,
	});

	const [link] = target.fragment.children;
	assert.equal(link.href, "/blog/posts/series/c++%3F%23/");
	assert.equal(link.children[0].textContent, post.title);
});

test("SEC-R11-05c: renderTocItemHTML escapes text/attrs and rejects javascript: hrefs", () => {
	const xssHtml = renderTocItemHTML({
		headingId: 'sec" onclick="alert(1)',
		href: "javascript:alert(1)",
		depthLevel: 0,
		badgeKind: "index",
		badgeIndex: 1,
		text: '<img src=x onerror="alert(1)"> & "quote"',
		labelPrimary: true,
	});
	assert.equal(xssHtml.includes("javascript:"), false);
	assert.equal(xssHtml.includes("<img"), false);
	assert.equal(xssHtml.includes('onclick="alert(1)"'), false);
	assert.match(xssHtml, /href="#"/);
	assert.match(xssHtml, /&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
	assert.match(xssHtml, /data-heading-id="sec&quot; onclick=&quot;alert\(1\)"/);

	const safeHtml = renderTocItemHTML({
		headingId: "intro-1",
		href: "#intro-1",
		depthLevel: 1,
		badgeKind: "dot",
		text: "Introduction",
		labelPrimary: true,
	});
	assert.match(safeHtml, /href="#intro-1"/);
	assert.match(safeHtml, /data-heading-id="intro-1"/);
	assert.match(safeHtml, />Introduction</);
});

test("SEC-R11-08e: .gitignore ignores .env.* variants while keeping .env.example unignored", () => {
	const checkIgnore = (relPath) =>
		spawnSync("git", ["check-ignore", "--no-index", relPath], {
			cwd: repoRoot,
			encoding: "utf8",
		});

	for (const envFile of [
		".env",
		".env.local",
		".env.staging",
		".env.production",
		".env.development.local",
	]) {
		const res = checkIgnore(envFile);
		assert.equal(
			res.status,
			0,
			`${envFile} must be ignored by .gitignore (stdout=${res.stdout}, stderr=${res.stderr})`,
		);
	}

	const exampleRes = checkIgnore(".env.example");
	assert.notEqual(
		exampleRes.status,
		0,
		".env.example must NOT be ignored by .gitignore",
	);
});

test("SEC-R11-10a: og/[...slug].ts enforces src/public path containment and rejects symlinks", async () => {
	const ogPath = path.join(repoRoot, "src", "pages", "og", "[...slug].ts");
	const ogSource = readFileSync(ogPath, "utf8");
	assert.match(
		ogSource,
		/resolveWorkspacePath/,
		"og/[...slug].ts must use resolveWorkspacePath from scripts/lib/safe-path",
	);
	assert.match(
		ogSource,
		/isSafeRelativePath/,
		"og/[...slug].ts must validate imagePath with isSafeRelativePath",
	);
	assert.doesNotMatch(
		ogSource,
		/`\.\/src\/\$\{normalized\}`/,
		"og/[...slug].ts must not construct raw uncontained ./src/ paths",
	);

	// Execute the real resolveLocalImagePath exported from og/[...slug].ts
	// against real temp dirs, traversal payloads, and symlinks outside src/public.
	const { build } = await import("esbuild");
	const built = await build({
		entryPoints: [ogPath],
		bundle: true,
		format: "esm",
		platform: "node",
		write: false,
		external: ["node:*"],
		plugins: [
			{
				name: "stub-astro",
				setup(b) {
					b.onResolve(
						{ filter: /^(astro:content|@\/|takumi-js|sharp)/ },
						(args) => ({
							path: args.path,
							namespace: "stub",
						}),
					);
					b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
						contents:
							"export const getCollection = async () => []; export const ImageResponse = class {}; export const profileConfig = {}; export const siteConfig = {}; export const i18n = (k) => String(k); export const removeFileExtension = (s) => s; export default {};",
						loader: "js",
					}));
				},
			},
		],
	});
	const modUrl = `data:text/javascript;base64,${Buffer.from(built.outputFiles[0].text).toString("base64")}`;
	const ogMod = await import(modUrl);
	assert.equal(typeof ogMod.resolveLocalImagePath, "function");

	const workspace = tempRoot("og-containment");
	const outside = tempRoot("og-outside");
	try {
		const srcAssets = path.join(workspace, "src", "assets");
		const publicFavicon = path.join(workspace, "public", "favicon");
		mkdirSync(srcAssets, { recursive: true });
		mkdirSync(publicFavicon, { recursive: true });
		const validSrc = path.join(srcAssets, "avatar.png");
		const validPublic = path.join(publicFavicon, "icon.png");
		const secretFile = path.join(outside, "secret.png");
		writeFileSync(validSrc, "PNG");
		writeFileSync(validPublic, "PNG");
		writeFileSync(secretFile, "SECRET");

		assert.equal(
			ogMod.resolveLocalImagePath("assets/avatar.png", workspace),
			validSrc,
		);
		assert.equal(
			ogMod.resolveLocalImagePath("/favicon/icon.png", workspace),
			validPublic,
		);
		for (const bad of [
			"../secret.png",
			"/../../etc/passwd",
			"assets/../../secret.png",
			"C:\\Windows\\system.ini",
			"assets/a\0b.png",
		]) {
			assert.equal(
				ogMod.resolveLocalImagePath(bad, workspace),
				null,
				`og resolver accepted unsafe path: ${bad}`,
			);
		}
		if (canSymlink) {
			symlinkSync(secretFile, path.join(srcAssets, "escape-src.png"));
			symlinkSync(secretFile, path.join(publicFavicon, "escape-pub.png"));
			assert.equal(
				ogMod.resolveLocalImagePath("assets/escape-src.png", workspace),
				null,
				"og resolver accepted symlink escaping src/",
			);
			assert.equal(
				ogMod.resolveLocalImagePath("/favicon/escape-pub.png", workspace),
				null,
				"og resolver accepted symlink escaping public/",
			);
		}
	} finally {
		rmSync(workspace, { recursive: true, force: true });
		rmSync(outside, { recursive: true, force: true });
	}
});

test("SEC-R11-10b: subset-fonts.ts resolves font paths strictly inside public/ and rejects traversal/symlinks", async () => {
	const subsetSource = readFileSync(
		path.join(repoRoot, "scripts", "subset-fonts.ts"),
		"utf8",
	);
	assert.match(
		subsetSource,
		/resolveWorkspacePath/,
		"subset-fonts.ts must use resolveWorkspacePath from scripts/lib/safe-path",
	);
	assert.match(
		subsetSource,
		/export function resolveFontPath/,
		"subset-fonts.ts must export resolveFontPath for containment verification",
	);

	const subsetMod = await import("./subset-fonts.ts");
	const workspace = tempRoot("subset-fonts");
	const outside = tempRoot("subset-fonts-outside");
	try {
		const fontsDir = path.join(workspace, "public", "assets", "fonts");
		mkdirSync(fontsDir, { recursive: true });
		const validFont = path.join(fontsDir, "demo.woff2");
		writeFileSync(validFont, "FAKEFONT");
		const secretFile = path.join(outside, "secret.woff2");
		writeFileSync(secretFile, "SECRET");

		assert.equal(
			subsetMod.resolveFontPath("/assets/fonts/demo.woff2", workspace),
			validFont,
		);
		for (const bad of [
			"/../secret.woff2",
			"../../etc/passwd",
			"/assets/fonts/../../../secret.woff2",
			"C:\\Windows\\font.ttf",
			"/assets/fonts/a\0b.woff2",
		]) {
			assert.equal(
				subsetMod.resolveFontPath(bad, workspace),
				null,
				`accepted unsafe font path: ${bad}`,
			);
		}

		if (canSymlink) {
			symlinkSync(secretFile, path.join(fontsDir, "escape.woff2"));
			assert.equal(
				subsetMod.resolveFontPath("/assets/fonts/escape.woff2", workspace),
				null,
				"accepted symlinked font escaping public/",
			);
		}
	} finally {
		rmSync(workspace, { recursive: true, force: true });
		rmSync(outside, { recursive: true, force: true });
	}
});
