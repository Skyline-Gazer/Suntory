// Issue #16 & #21 — packed-theme content diagnostics & starter astro check verification.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, test } from "node:test";

const repoRoot = resolve(import.meta.dirname, "..");
const astroBin = join(repoRoot, "node_modules/.bin/astro");
const pkg = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"));

const workRoot = mkdtempSync(join(tmpdir(), "suntory-content-diag-"));
after(() => rmSync(workRoot, { recursive: true, force: true }));

execFileSync("node", ["scripts/build-theme-package.mjs"], {
	cwd: repoRoot,
	stdio: "pipe",
});
const tarballName = execFileSync(
	"npm",
	["pack", "--ignore-scripts", "--silent", "--pack-destination", workRoot],
	{ cwd: repoRoot, encoding: "utf8" },
).trim();
const tarballPath = join(workRoot, tarballName);

function createPackedStarterSite(label) {
	const site = join(workRoot, label);
	cpSync(join(repoRoot, "starter"), site, { recursive: true });
	const themeDir = join(site, "node_modules", "suntory-theme");
	mkdirSync(themeDir, { recursive: true });
	execFileSync(
		"tar",
		["-xzf", tarballPath, "-C", themeDir, "--strip-components=1"],
		{ stdio: "pipe" },
	);
	const deps = Object.keys({
		...pkg.dependencies,
		...pkg.peerDependencies,
		"@astrojs/check": true,
		typescript: true,
	});
	for (const dep of deps) {
		const src = join(repoRoot, "node_modules", dep);
		if (!existsSync(src)) continue;
		const dst = join(site, "node_modules", dep);
		mkdirSync(dirname(dst), { recursive: true });
		if (!existsSync(dst)) {
			symlinkSync(src, dst, "dir");
		}
	}
	return site;
}

test("#21: starter project passes astro check out of the box", () => {
	const site = createPackedStarterSite("starter-check");
	const res = spawnSync(astroBin, ["check"], { cwd: site, encoding: "utf8" });
	assert.equal(res.status, 0, `${res.stdout}\n${res.stderr}`);
	assert.match(`${res.stdout}\n${res.stderr}`, /0 errors/);
});

test("#16.1: duplicate slug in one collection fails closed naming both files", () => {
	const site = createPackedStarterSite("duplicate-slug");
	writeFileSync(
		join(site, "content/posts/a.md"),
		"---\ntitle: Post A\npublished: 2026-01-01\nid: post-a\nslug: shared-slug\n---\nA\n",
	);
	writeFileSync(
		join(site, "content/posts/b.md"),
		"---\ntitle: Post B\npublished: 2026-01-02\nid: post-b\nslug: shared-slug\n---\nB\n",
	);
	const res = spawnSync(astroBin, ["build"], { cwd: site, encoding: "utf8" });
	const output = `${res.stdout}\n${res.stderr}`;
	assert.notEqual(res.status, 0, "duplicate slug must fail the build");
	assert.match(output, /shared-slug/);
	assert.match(output, /content\/posts\/a\.md/);
	assert.match(output, /content\/posts\/b\.md/);
});

test("#16.2: unknown frontmatter key fails closed naming file and key", () => {
	const site = createPackedStarterSite("unknown-frontmatter");
	writeFileSync(
		join(site, "content/posts/hello.md"),
		"---\ntitle: Hello\npublished: 2026-01-01\nid: hello\ntypoKey: unexpected\n---\nHi\n",
	);
	const res = spawnSync(astroBin, ["build"], { cwd: site, encoding: "utf8" });
	const output = `${res.stdout}\n${res.stderr}`;
	assert.notEqual(res.status, 0, "unknown frontmatter key must fail the build");
	assert.match(output, /typoKey/);
	assert.match(output, /content\/posts\/hello\.md/);
});

test("#16.3: missing content directory fails closed naming the path", () => {
	const site = createPackedStarterSite("missing-content");
	rmSync(join(site, "content"), { recursive: true, force: true });
	const res = spawnSync(astroBin, ["build"], { cwd: site, encoding: "utf8" });
	const output = `${res.stdout}\n${res.stderr}`;
	assert.notEqual(
		res.status,
		0,
		"missing content directory must fail the build",
	);
	assert.match(output, /CONTENT_ROOT_MISSING/);
	assert.match(output, /\bcontent\b/);
});

test("#16.4: legitimate all-drafts empty site builds with exit 0", () => {
	const site = createPackedStarterSite("all-drafts");
	writeFileSync(
		join(site, "content/posts/hello.md"),
		"---\ntitle: Draft Only\npublished: 2026-01-01\nid: hello\ndraft: true\n---\nDraft\n",
	);
	const res = spawnSync(astroBin, ["build"], { cwd: site, encoding: "utf8" });
	assert.equal(res.status, 0, `${res.stdout}\n${res.stderr}`);
	assert.ok(existsSync(join(site, "dist/index.html")));
	assert.ok(existsSync(join(site, "dist/404.html")));
});
