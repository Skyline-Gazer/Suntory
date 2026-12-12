// WP-L5-PKG — boundary tests (contract §5 P-01..P-04, P-06, §15 TDD).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parseAllDocuments } from "yaml";
import {
	assertDeployAdapterAbsent,
	assertExportsSurface,
	assertNoInstallScripts,
	auditManifest,
	auditTarballInventory,
	defaultRepoRoot,
	readPackageManifest,
} from "./check-package-boundary.mjs";

const repoRoot = defaultRepoRoot();

function npmPackDryRunPaths() {
	const out = execFileSync(
		"npm",
		["pack", "--dry-run", "--json", "--ignore-scripts"],
		{
			cwd: repoRoot,
			encoding: "utf8",
			maxBuffer: 64 * 1024 * 1024,
		},
	);
	const data = JSON.parse(out);
	const entry = Array.isArray(data) ? data[0] : data;
	return (entry.files ?? []).map((f) => f.path);
}

test("P-01/P-02/P-04: published manifest matches suntory-theme contract", () => {
	auditManifest(repoRoot);
});

test("P-01: npm pack inventory excludes starter and dev-only trees", () => {
	const paths = npmPackDryRunPaths();
	auditTarballInventory(paths);
	assert.ok(!paths.some((p) => p.startsWith("starter/")));
	assert.ok(
		!paths.some((p) => p === "docs/README.md" || p.startsWith("docs/")),
	);
});

test("P-02 negative: legacy ./integration export is rejected", () => {
	const base = readPackageManifest(repoRoot).exports;
	const mutated = {
		exports: {
			...base,
			"./integration": "./dist/integration/index.js",
		},
	};
	assert.throws(() => assertExportsSurface(mutated), /legacy export/);
});

test("P-03 RETROSPECTIVE_REGRESSION: postinstall marker is rejected", () => {
	const pkg = readPackageManifest(repoRoot);
	assert.throws(
		() =>
			assertNoInstallScripts({
				...pkg,
				scripts: { ...(pkg.scripts ?? {}), postinstall: "node evil.js" },
			}),
		/postinstall/,
	);
});

test("P-04 negative: deploy adapter in dependencies fails audit", () => {
	const pkg = readPackageManifest(repoRoot);
	const deps = { ...(pkg.dependencies ?? {}) };
	deps["@astrojs/cloudflare"] = "^14.4.10";
	assert.throws(
		() => assertDeployAdapterAbsent({ ...pkg, dependencies: deps }),
		/cloudflare/,
	);
});

test("P-04 negative: vendored adapter path in tarball fails inventory audit", () => {
	assert.throws(
		() =>
			auditTarballInventory([
				"package.json",
				"node_modules/@astrojs/cloudflare/index.js",
			]),
		/forbidden|adapter/i,
	);
});

for (const section of [
	"optionalDependencies",
	"bundledDependencies",
	"bundleDependencies",
]) {
	test(`P-04 negative: deploy adapter in ${section} fails audit`, () => {
		const adapter = "@astrojs/cloudflare";
		const block =
			section === "optionalDependencies"
				? { [adapter]: "^14.4.10" }
				: [adapter];
		assert.throws(
			() => assertDeployAdapterAbsent({ [section]: block }),
			new RegExp(section),
		);
	});
}

test("P-04: astro-icon owns its @iconify/utils dependency", () => {
	const { dependencies } = readPackageManifest(repoRoot);
	assert.ok(dependencies["astro-icon"]);
	assert.ok(dependencies.yaml);
	assert.equal(dependencies["@iconify/utils"], undefined);
});

function assertTakumiPin(specifier, resolved) {
	assert.match(
		specifier,
		/^\d+\.\d+\.\d+$/,
		"takumi-js must be pinned exactly",
	);
	assert.equal(specifier, resolved, "takumi-js must match pnpm-lock.yaml");
}

test("P-06: packed takumi-js matches the repository resolution exactly", (t) => {
	const dir = mkdtempSync(join(tmpdir(), "suntory-pack-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const filename = execFileSync(
		"npm",
		["pack", "--ignore-scripts", "--silent", "--pack-destination", dir],
		{ cwd: repoRoot, encoding: "utf8" },
	).trim();
	const manifest = execFileSync(
		"tar",
		["-xOf", join(dir, filename), "package/package.json"],
		{ encoding: "utf8" },
	);
	// pnpm 12 stores the package manager and project in separate YAML documents.
	const lock = parseAllDocuments(
		readFileSync(join(repoRoot, "pnpm-lock.yaml"), "utf8"),
	).at(-1);
	assertTakumiPin(
		JSON.parse(manifest).dependencies["takumi-js"],
		lock.getIn(["importers", ".", "dependencies", "takumi-js", "version"]),
	);
});

test("P-06 controls: accept the locked pin and reject ranges or drift", () => {
	assertTakumiPin("2.22.1", "2.22.1");
	assert.throws(() => assertTakumiPin("^2.22.1", "2.22.1"), /pinned exactly/);
	assert.throws(() => assertTakumiPin("2.23.2", "2.22.1"), /match pnpm-lock/);
});
