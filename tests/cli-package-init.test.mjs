import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	chmodSync,
	copyFileSync,
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	renameSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const cliSource = join(ROOT, "src/integration/cli.mjs");
const rangeSource = join(ROOT, "src/integration/version-range.mjs");
const peerRangesSource = join(ROOT, "src/integration/peer-ranges.mjs");
const peers = {
	astro: "^7.4.5",
	svelte: "^5.57.3",
	"@astrojs/svelte": "^9.1.2",
	sharp: "^0.35.5",
	"@astrojs/check": "^0.9.12",
	typescript: "^6.0.3",
};

function findPackageRoot(entry, expectedName) {
	let dir = dirname(entry);
	while (true) {
		try {
			const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
			if (pkg.name === expectedName) return dir;
		} catch {
			// Keep walking through pnpm's virtual store layout.
		}
		const parent = dirname(dir);
		if (parent === dir)
			throw new Error(`Could not find ${expectedName} package root`);
		dir = parent;
	}
}

function createFixture({
	type = "commonjs",
	tsconfig,
	astroConfig,
	astroConfigFilename = "astro.config.mjs",
	createPackageJson = true,
	includeJsoncParser = true,
	includeYaml = true,
	/** `"peerDependencies"` (published shape) or `"dependencies"` (source-repo shape). */
	themeDependencyField = "peerDependencies",
} = {}) {
	const root = mkdtempSync(join(tmpdir(), "shirones-cli-package-init-"));
	const packageRoot = join(root, "node_modules", "shirones");
	const project = join(root, "project");
	const template = join(packageRoot, "template");
	mkdirSync(join(packageRoot, "bin"), { recursive: true });
	mkdirSync(join(packageRoot, "node_modules"), { recursive: true });
	mkdirSync(join(template, "shirones/content/posts"), { recursive: true });
	mkdirSync(join(template, "public"), { recursive: true });
	mkdirSync(project, { recursive: true });

	copyFileSync(cliSource, join(packageRoot, "bin/cli.mjs"));
	copyFileSync(rangeSource, join(packageRoot, "bin/version-range.mjs"));
	copyFileSync(peerRangesSource, join(packageRoot, "bin/peer-ranges.mjs"));
	if (includeJsoncParser) {
		const jsoncParserRoot = findPackageRoot(
			require.resolve("jsonc-parser"),
			"jsonc-parser",
		);
		cpSync(jsoncParserRoot, join(packageRoot, "node_modules/jsonc-parser"), {
			recursive: true,
		});
	}
	if (includeYaml) {
		const yamlRoot = findPackageRoot(require.resolve("yaml"), "yaml");
		cpSync(yamlRoot, join(packageRoot, "node_modules/yaml"), {
			recursive: true,
		});
	}

	writeFileSync(
		join(packageRoot, "package.json"),
		`${JSON.stringify(
			{
				name: "shirones",
				version: "1.0.0",
				type: "module",
				packageManager: "pnpm@11.28.2",
				[themeDependencyField]: peers,
			},
			null,
			2,
		)}\n`,
	);
	writeFileSync(
		join(template, "astro.config.mjs"),
		'import { defineConfig } from "astro/config";\n' +
			'import shirones from "shirones";\n' +
			"export default defineConfig({ integrations: [shirones()] });\n",
	);
	writeFileSync(
		join(template, "shirones/content/posts/example.md"),
		"# Example\n",
	);
	writeFileSync(join(template, "public/favicon.svg"), "<svg/>\n");

	if (createPackageJson) {
		const projectPackage = {
			name: "existing-astro-project",
			version: "1.0.0",
			private: true,
			...(type == null ? {} : { type }),
			packageManager: "pnpm@11.28.2",
			dependencies: { ...peers, shirones: "^1.0.0" },
		};
		writeFileSync(
			join(project, "package.json"),
			`${JSON.stringify(projectPackage, null, 2)}\n`,
		);
	}
	if (tsconfig !== undefined)
		writeFileSync(join(project, "tsconfig.json"), tsconfig);
	if (astroConfig !== undefined)
		writeFileSync(join(project, astroConfigFilename), astroConfig);

	const fakeBin = join(root, "fake-bin");
	mkdirSync(fakeBin);
	const pnpmCommand = join(
		fakeBin,
		process.platform === "win32" ? "pnpm.cmd" : "pnpm",
	);
	writeFileSync(
		pnpmCommand,
		process.platform === "win32"
			? '@echo off\r\nif "%~1"=="--version" echo 11.28.2\r\nexit /b 0\r\n'
			: '#!/bin/sh\nif [ "$1" = "--version" ]; then printf "11.28.2\\n"; fi\nexit 0\n',
	);
	if (process.platform !== "win32") chmodSync(pnpmCommand, 0o755);
	// Windows environment names are case-insensitive but the object can still
	// carry both `Path` and `PATH`; reuse the existing key so the fake bin wins.
	const pathKey =
		Object.keys(process.env).find((name) => name.toLowerCase() === "path") ??
		"PATH";
	const env = {
		...process.env,
		[pathKey]: `${fakeBin}${delimiter}${process.env[pathKey] ?? ""}`,
	};

	return {
		root,
		project,
		runCli(args) {
			return spawnSync(
				process.execPath,
				[join(packageRoot, "bin/cli.mjs"), ...args],
				{
					cwd: project,
					encoding: "utf8",
					timeout: 30_000,
					env,
				},
			);
		},
		runInit() {
			return this.runCli(["init"]);
		},
		cleanup() {
			rmSync(root, { recursive: true, force: true });
		},
	};
}

test("init creates a new ESM package manifest for an empty project", (t) => {
	const fixture = createFixture({
		createPackageJson: false,
		includeJsoncParser: false,
	});
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	const pkg = JSON.parse(
		readFileSync(join(fixture.project, "package.json"), "utf8"),
	);
	assert.equal(pkg.type, "module");
});

test("init reads the theme's requirements from a source-repo shaped manifest", (t) => {
	// Running `init` from a source checkout has no `peerDependencies`; the
	// requirements live flat in `dependencies`. The CLI must repair the same
	// six project-root requirements the published package would, or a fresh
	// project misses e.g. `svelte` and fails its first build.
	const fixture = createFixture({
		createPackageJson: false,
		themeDependencyField: "dependencies",
	});
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	const pkg = JSON.parse(
		readFileSync(join(fixture.project, "package.json"), "utf8"),
	);
	for (const [name, range] of Object.entries(peers)) {
		assert.equal(pkg.dependencies[name], range);
	}
});

test("help and info do not eagerly load the tsconfig parser", (t) => {
	const fixture = createFixture({ includeJsoncParser: false });
	t.after(() => fixture.cleanup());

	for (const command of ["help", "info"]) {
		const result = fixture.runCli([command]);
		assert.equal(result.status, 0, result.stderr);
	}
});

test("an existing tsconfig parser failure occurs before init mutates the project", (t) => {
	const fixture = createFixture({
		includeJsoncParser: false,
		tsconfig: `{"compilerOptions": {}}\n`,
	});
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /missing its jsonc-parser runtime dependency/);
	assert.equal(existsSync(join(fixture.project, "shirones")), false);
	assert.equal(existsSync(join(fixture.project, "public")), false);
	assert.equal(existsSync(join(fixture.project, "astro.config.mjs")), false);
	assert.equal(existsSync(join(fixture.project, ".shirones-backup")), false);
});

test("init preserves an existing CommonJS package type", (t) => {
	const fixture = createFixture({ type: "commonjs" });
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	const pkg = JSON.parse(
		readFileSync(join(fixture.project, "package.json"), "utf8"),
	);
	assert.equal(pkg.type, "commonjs");
});

test("init does not add a package type to an existing project that omitted it", (t) => {
	const fixture = createFixture({ type: null });
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	const pkg = JSON.parse(
		readFileSync(join(fixture.project, "package.json"), "utf8"),
	);
	assert.equal(Object.hasOwn(pkg, "type"), false);
});

test("init --update recognizes pnpm YAML keys with inline comments", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());

	const initial = fixture.runInit();
	assert.equal(initial.status, 0, initial.stderr);
	const workspaceFile = join(fixture.project, "pnpm-workspace.yaml");
	writeFileSync(
		workspaceFile,
		[
			"allowBuilds: # retain the pnpm 11 comment",
			"  esbuild: set this to true or false",
			"  custom-native: true",
			"onlyBuiltDependencies: # retain the pnpm 10 comment",
			"  - custom-native",
			"",
		].join("\n"),
	);

	const updated = fixture.runCli(["init", "--update"]);
	assert.equal(updated.status, 0, updated.stderr);
	const workspace = readFileSync(workspaceFile, "utf8");
	assert.equal((workspace.match(/^allowBuilds:/gm) ?? []).length, 1);
	assert.equal((workspace.match(/^onlyBuiltDependencies:/gm) ?? []).length, 1);
	assert.match(workspace, /^allowBuilds: # retain the pnpm 11 comment$/m);
	assert.match(workspace, /^ {2}esbuild: true$/m);
	assert.match(workspace, /^ {2}sharp: true$/m);
	assert.match(workspace, /^ {2}custom-native: true$/m);
	assert.match(
		workspace,
		/^onlyBuiltDependencies: # retain the pnpm 10 comment$/m,
	);
	assert.match(workspace, /^ {2}- custom-native$/m);

	const repeated = fixture.runCli(["init", "--update"]);
	assert.equal(repeated.status, 0, repeated.stderr);
	assert.equal(readFileSync(workspaceFile, "utf8"), workspace);
});

test("init --update rewrites flow-style pnpm YAML keys instead of duplicating them", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());

	const initial = fixture.runInit();
	assert.equal(initial.status, 0, initial.stderr);
	const workspaceFile = join(fixture.project, "pnpm-workspace.yaml");
	writeFileSync(
		workspaceFile,
		[
			"allowBuilds: { esbuild: false, custom-native: true }",
			'onlyBuiltDependencies: ["custom-native"]',
			"",
		].join("\n"),
	);

	const updated = fixture.runCli(["init", "--update"]);
	assert.equal(updated.status, 0, updated.stderr);
	const workspace = readFileSync(workspaceFile, "utf8");
	assert.equal((workspace.match(/^allowBuilds:/gm) ?? []).length, 1);
	assert.equal((workspace.match(/^onlyBuiltDependencies:/gm) ?? []).length, 1);
	assert.match(workspace, /^ {2}esbuild: true$/m);
	assert.match(workspace, /^ {2}sharp: true$/m);
	assert.match(workspace, /^ {2}custom-native: true$/m);
	assert.match(workspace, /^ {2}- custom-native$/m);
	assert.deepEqual(require("yaml").parse(workspace), {
		allowBuilds: { esbuild: true, sharp: true, "custom-native": true },
		onlyBuiltDependencies: ["custom-native"],
	});

	const repeated = fixture.runCli(["init", "--update"]);
	assert.equal(repeated.status, 0, repeated.stderr);
	assert.equal(readFileSync(workspaceFile, "utf8"), workspace);
});

test("init --update repairs empty flow-style pnpm YAML keys", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());

	const initial = fixture.runInit();
	assert.equal(initial.status, 0, initial.stderr);
	const workspaceFile = join(fixture.project, "pnpm-workspace.yaml");
	writeFileSync(workspaceFile, "allowBuilds: {}\nonlyBuiltDependencies: []\n");

	const updated = fixture.runCli(["init", "--update"]);
	assert.equal(updated.status, 0, updated.stderr);
	const workspace = readFileSync(workspaceFile, "utf8");
	assert.deepEqual(require("yaml").parse(workspace), {
		allowBuilds: { esbuild: true, sharp: true },
		onlyBuiltDependencies: [],
	});
});

test("init --update leaves a flow-style pnpm value spread over lines unchanged", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());

	const initial = fixture.runInit();
	assert.equal(initial.status, 0, initial.stderr);
	const workspaceFile = join(fixture.project, "pnpm-workspace.yaml");
	const workspace = [
		"allowBuilds: {",
		"  custom-native: true",
		"}",
		"onlyBuiltDependencies: [",
		"  custom-native",
		"]",
		"",
	].join("\n");
	writeFileSync(workspaceFile, workspace);

	const updated = fixture.runCli(["init", "--update"]);
	assert.equal(updated.status, 0, updated.stderr);
	assert.equal(readFileSync(workspaceFile, "utf8"), workspace);
});

test("init --update leaves an anchored flow-style pnpm value alone", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());

	const initial = fixture.runInit();
	assert.equal(initial.status, 0, initial.stderr);
	const workspaceFile = join(fixture.project, "pnpm-workspace.yaml");
	writeFileSync(
		workspaceFile,
		[
			"allowBuilds: { esbuild: false }",
			"onlyBuiltDependencies: &native [custom-native]",
			"ignoredOptionalDependencies: *native",
			"",
		].join("\n"),
	);

	const updated = fixture.runCli(["init", "--update"]);
	assert.equal(updated.status, 0, updated.stderr);
	const workspace = readFileSync(workspaceFile, "utf8");
	assert.match(
		workspace,
		/^onlyBuiltDependencies: &native \[custom-native\]$/m,
	);
	assert.match(workspace, /^ignoredOptionalDependencies: \*native$/m);
	assert.deepEqual(
		require("yaml").parse(workspace).ignoredOptionalDependencies,
		["custom-native"],
	);
});

// `public/` belongs to the user once the project is scaffolded: the real
// template ships tens of megabytes of demo media, and deleting it must neither
// show up as drift nor be undone by `--update`. Only `--public` re-adds it.
function createPrunedPublicFixture(t) {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());

	const initial = fixture.runInit();
	assert.equal(initial.status, 0, initial.stderr);
	const asset = join(fixture.project, "public/favicon.svg");
	assert.equal(existsSync(asset), true);
	rmSync(asset);
	const own = join(fixture.project, "public/own.txt");
	writeFileSync(own, "mine\n");
	return { fixture, asset, own };
}

test("a template asset deleted from public is not reported as drift", (t) => {
	const { fixture, asset } = createPrunedPublicFixture(t);

	const info = fixture.runCli(["info"]);
	assert.equal(info.status, 0, info.stderr);
	assert.match(info.stdout, /up to date/);
	assert.doesNotMatch(info.stdout, /difference\(s\)/);
	assert.doesNotMatch(info.stdout, /favicon\.svg/);

	const check = fixture.runCli(["init"]);
	assert.equal(check.status, 0, check.stderr);
	assert.match(check.stdout, /Up to date\./);
	assert.doesNotMatch(check.stdout, /favicon\.svg/);
	assert.equal(existsSync(asset), false);
});

test("init --update does not re-add assets deleted from public", (t) => {
	const { fixture, asset, own } = createPrunedPublicFixture(t);

	const updated = fixture.runCli(["init", "--update"]);
	assert.equal(updated.status, 0, updated.stderr);
	assert.equal(existsSync(asset), false);
	assert.equal(readFileSync(own, "utf8"), "mine\n");
	assert.match(updated.stdout, /init --public/);
});

test("init --public re-adds missing public assets and touches nothing else", (t) => {
	const { fixture, asset, own } = createPrunedPublicFixture(t);
	const example = join(fixture.project, "shirones/content/posts/example.md");
	rmSync(example);

	const restored = fixture.runCli(["init", "--public"]);
	assert.equal(restored.status, 0, restored.stderr);
	assert.equal(readFileSync(asset, "utf8"), "<svg/>\n");
	assert.equal(readFileSync(own, "utf8"), "mine\n");
	assert.equal(existsSync(example), false);

	writeFileSync(asset, "<svg>edited</svg>\n");
	const repeated = fixture.runCli(["init", "--public"]);
	assert.equal(repeated.status, 0, repeated.stderr);
	assert.equal(readFileSync(asset, "utf8"), "<svg>edited</svg>\n");
	assert.equal(existsSync(join(fixture.project, ".shirones-backup")), false);
});

test("init --update --public refreshes the scaffold and re-adds public assets", (t) => {
	const { fixture, asset, own } = createPrunedPublicFixture(t);
	rmSync(join(fixture.project, "src/icons"), { recursive: true });

	const updated = fixture.runCli(["init", "--update", "--public"]);
	assert.equal(updated.status, 0, updated.stderr);
	assert.equal(readFileSync(asset, "utf8"), "<svg/>\n");
	assert.equal(readFileSync(own, "utf8"), "mine\n");
	assert.equal(existsSync(join(fixture.project, "src/icons")), true);
});

test("init adds aliases to JSONC tsconfig and preserves comments", (t) => {
	const fixture = createFixture({
		tsconfig: `{
  // Keep this project note when adding Shirone aliases.
  "compilerOptions": {
    "strict": true,
  },
}
`,
	});
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	const updated = readFileSync(join(fixture.project, "tsconfig.json"), "utf8");
	assert.match(updated, /Keep this project note/);
	const parseErrors = [];
	const parsed = require("jsonc-parser").parse(updated, parseErrors, {
		allowTrailingComma: true,
	});
	assert.deepEqual(parseErrors, []);
	assert.equal(parsed.compilerOptions.baseUrl, ".");
	assert.deepEqual(parsed.compilerOptions.paths["@/*"], [
		"./node_modules/shirones/src/*",
	]);
});

test("init preserves a tsconfig BOM and tab indentation", (t) => {
	const fixture = createFixture({
		tsconfig: `\uFEFF{\n\t"compilerOptions": {\n\t\t"strict": true\n\t}\n}\n`,
	});
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	const updated = readFileSync(join(fixture.project, "tsconfig.json"), "utf8");
	assert.ok(updated.startsWith("\uFEFF"));
	assert.match(updated, /\n\t\t"paths": \{/);
	const parseErrors = [];
	const parsed = require("jsonc-parser").parse(updated.slice(1), parseErrors, {
		allowTrailingComma: true,
	});
	assert.deepEqual(parseErrors, []);
	assert.deepEqual(parsed.compilerOptions.paths["@/*"], [
		"./node_modules/shirones/src/*",
	]);
});

test("init resolves added paths relative to an existing baseUrl and keeps four-space indentation", (t) => {
	const fixture = createFixture({
		tsconfig: `{
    "compilerOptions": {
        "baseUrl": "./src",
        "strict": true
    }
}
`,
	});
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	const updated = readFileSync(join(fixture.project, "tsconfig.json"), "utf8");
	assert.match(updated, /\n {8}"paths": \{/);
	const parseErrors = [];
	const parsed = require("jsonc-parser").parse(updated, parseErrors, {
		allowTrailingComma: true,
	});
	assert.deepEqual(parseErrors, []);
	assert.deepEqual(parsed.compilerOptions.paths["@/*"], [
		"../node_modules/shirones/src/*",
	]);
});

test("init writes stable package-link aliases instead of resolved store paths", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());
	// pnpm-style layout: the real package lives in the virtual store, and the
	// project's node_modules only holds a symlink to it.
	const store = join(
		fixture.root,
		".pnpm",
		"shirones@1.0.0",
		"node_modules",
		"shirones",
	);
	mkdirSync(dirname(store), { recursive: true });
	mkdirSync(join(fixture.root, "node_modules", "shirones", "src"));
	renameSync(join(fixture.root, "node_modules", "shirones"), store);
	symlinkSync(
		store,
		join(fixture.root, "node_modules", "shirones"),
		"junction",
	);
	mkdirSync(join(fixture.project, "node_modules"));
	symlinkSync(
		store,
		join(fixture.project, "node_modules", "shirones"),
		"junction",
	);

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	const updated = readFileSync(join(fixture.project, "tsconfig.json"), "utf8");
	const parseErrors = [];
	const parsed = require("jsonc-parser").parse(updated, parseErrors, {
		allowTrailingComma: true,
	});
	assert.deepEqual(parseErrors, []);
	// The alias targets the stable `node_modules` link, never the store path:
	// `require.resolve` would leak the version-specific `.pnpm` location,
	// which stops selecting the theme after an upgrade.
	assert.deepEqual(parsed.compilerOptions.paths["@/*"], [
		"./node_modules/shirones/src/*",
	]);
	assert.doesNotMatch(updated, /\.pnpm/);
});

test("malformed tsconfig does not leave a partially initialized project", (t) => {
	const fixture = createFixture({
		tsconfig: `{
  "compilerOptions": [
}
`,
	});
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /Could not parse tsconfig.json/);
	assert.equal(existsSync(join(fixture.project, "shirones")), false);
	assert.equal(existsSync(join(fixture.project, "public")), false);
	assert.equal(existsSync(join(fixture.project, "astro.config.mjs")), false);
	assert.equal(existsSync(join(fixture.project, ".shirones-backup")), false);
});

test("a comment mentioning the package does not make an unwired Astro config look wired", (t) => {
	const original = "// planning to add shirones later\nexport default {};\n";
	const fixture = createFixture({ astroConfig: original });
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /did not register the theme/);
	const active = readFileSync(
		join(fixture.project, "astro.config.mjs"),
		"utf8",
	);
	assert.match(active, /integrations:\s*\[shirones\(\)\]/);
	assert.equal(
		readFileSync(
			join(fixture.project, ".shirones-backup/astro.config.mjs"),
			"utf8",
		),
		original,
	);
});

test("a string containing import-like text does not make an Astro config look wired", (t) => {
	const original =
		"const docs = 'import theme from \"shirones\"';\n" +
		"const theme = () => ({});\n" +
		"export default { integrations: [theme()] };\n";
	const fixture = createFixture({ astroConfig: original });
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /did not register the theme/);
	assert.match(
		readFileSync(join(fixture.project, "astro.config.mjs"), "utf8"),
		/integrations:\s*\[shirones\(\)\]/,
	);
});

test("a statically imported integration call in the integrations array is preserved", (t) => {
	const original =
		"// Keep custom site settings.\n" +
		'import theme from "shirones";\n' +
		"export default { integrations: [theme()] };\n";
	const fixture = createFixture({ astroConfig: original });
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /already wires the theme in/);
	assert.equal(
		readFileSync(join(fixture.project, "astro.config.mjs"), "utf8"),
		original,
	);
});

test("a string with an astral character before the import does not shift Astro config analysis", (t) => {
	const original =
		`const banner = "🌸\u{1F680}";\n` +
		'import theme from "shirones";\n' +
		"export default { integrations: [theme()] };\n";
	const fixture = createFixture({ astroConfig: original });
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /already wires the theme in/);
	assert.equal(
		readFileSync(join(fixture.project, "astro.config.mjs"), "utf8"),
		original,
	);
	assert.equal(existsSync(join(fixture.project, ".shirones-backup")), false);
});

test("an Astro config with a locally imported integration is preserved as uncertain", (t) => {
	const original =
		'import integrations from "./astro-integrations.mjs";\n' +
		"export default { integrations };\n";
	const fixture = createFixture({ astroConfig: original });
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 1, result.stderr);
	assert.doesNotMatch(result.stdout, /Done\./);
	assert.match(result.stdout, /may wire shirones indirectly/);
	assert.equal(
		readFileSync(join(fixture.project, "astro.config.mjs"), "utf8"),
		original,
	);
	assert.equal(existsSync(join(fixture.project, ".shirones-backup")), false);
});

test("an Astro config re-exporting a local base config is preserved as uncertain", (t) => {
	const original = 'export { default } from "./astro.config.shared.mjs";\n';
	const fixture = createFixture({ astroConfig: original });
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 1, result.stderr);
	assert.doesNotMatch(result.stdout, /Done\./);
	assert.match(result.stdout, /may wire shirones indirectly/);
	assert.equal(
		readFileSync(join(fixture.project, "astro.config.mjs"), "utf8"),
		original,
	);
	assert.equal(existsSync(join(fixture.project, ".shirones-backup")), false);
});

test("a package re-export is preserved as uncertain", (t) => {
	const original = 'export { default } from "shirones";\n';
	const fixture = createFixture({ astroConfig: original });
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 1, result.stderr);
	assert.doesNotMatch(result.stdout, /Done\./);
	assert.match(result.stdout, /may wire shirones indirectly/);
	assert.equal(
		readFileSync(join(fixture.project, "astro.config.mjs"), "utf8"),
		original,
	);
	assert.equal(existsSync(join(fixture.project, ".shirones-backup")), false);
});

test("an inline CommonJS require call in astro.config.cjs is preserved", (t) => {
	const original =
		"module.exports = { integrations: [require('shirones').shirones()] };\n";
	const fixture = createFixture({
		astroConfig: original,
		astroConfigFilename: "astro.config.cjs",
	});
	t.after(() => fixture.cleanup());

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /already wires the theme in/);
	assert.equal(
		readFileSync(join(fixture.project, "astro.config.cjs"), "utf8"),
		original,
	);
});

test("a malformed package.json fails before init moves any project files", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());
	const manifest = join(fixture.project, "package.json");
	const broken = '{ "name": "broken",\n';
	writeFileSync(manifest, broken);

	const result = fixture.runInit();
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /Could not parse package\.json/);
	assert.equal(readFileSync(manifest, "utf8"), broken);
	assert.equal(existsSync(join(fixture.project, "shirones")), false);
	assert.equal(existsSync(join(fixture.project, "public")), false);
	assert.equal(existsSync(join(fixture.project, "astro.config.mjs")), false);
	assert.equal(existsSync(join(fixture.project, ".shirones-backup")), false);
});

test("init accepts a package.json with a UTF-8 BOM", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());
	const manifest = join(fixture.project, "package.json");
	writeFileSync(manifest, `\uFEFF${readFileSync(manifest, "utf8")}`);

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	const pkg = JSON.parse(readFileSync(manifest, "utf8").replace(/^\uFEFF/, ""));
	assert.equal(pkg.name, "existing-astro-project");
	assert.equal(existsSync(join(fixture.project, ".shirones-backup")), false);
});

test("multiple Astro configs are reported before init backs any of them up", (t) => {
	const original = "export default {};\n";
	const fixture = createFixture({ astroConfig: original });
	t.after(() => fixture.cleanup());
	const second = join(fixture.project, "astro.config.ts");
	writeFileSync(second, original);

	const result = fixture.runInit();
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /Multiple Astro configs found/);
	assert.equal(
		readFileSync(join(fixture.project, "astro.config.mjs"), "utf8"),
		original,
	);
	assert.equal(readFileSync(second, "utf8"), original);
	assert.equal(existsSync(join(fixture.project, "shirones")), false);
	assert.equal(existsSync(join(fixture.project, ".shirones-backup")), false);
});

test("init --update refuses a malformed manifest before repairing drift", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());
	assert.equal(fixture.runInit().status, 0);

	// `--update` restores template files the project is missing; this one must
	// stay missing when the manifest cannot be read.
	rmSync(join(fixture.project, "public/favicon.svg"));
	writeFileSync(join(fixture.project, "package.json"), "{ not json\n");

	const result = fixture.runCli(["init", "--update"]);
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /Could not parse package\.json/);
	assert.equal(existsSync(join(fixture.project, "public/favicon.svg")), false);
});

test("init moves the starter's src/assets svgs and keeps a user's own", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());
	const assets = join(fixture.project, "src/assets");
	mkdirSync(assets, { recursive: true });
	const ownSvg =
		'<svg xmlns="http://www.w3.org/2000/svg"><text>mine</text></svg>\n';
	writeFileSync(join(assets, "astro.svg"), ownSvg);
	copyFileSync(
		join(ROOT, "tests/fixtures/starter-assets/background.svg"),
		join(assets, "background.svg"),
	);

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);

	assert.equal(readFileSync(join(assets, "astro.svg"), "utf8"), ownSvg);
	assert.equal(existsSync(join(assets, "background.svg")), false);
	assert.equal(
		readFileSync(
			join(fixture.project, ".shirones-backup/src/assets/background.svg"),
			"utf8",
		).length,
		readFileSync(
			join(ROOT, "tests/fixtures/starter-assets/background.svg"),
			"utf8",
		).length,
	);
});

test("a starter asset checked out with CRLF line endings is still moved", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());
	const assets = join(fixture.project, "src/assets");
	mkdirSync(assets, { recursive: true });
	const starter = readFileSync(
		join(ROOT, "tests/fixtures/starter-assets/astro.svg"),
		"utf8",
	).replaceAll(/\r\n/g, "\n");
	writeFileSync(join(assets, "astro.svg"), starter.replaceAll("\n", "\r\n"));

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	assert.equal(existsSync(join(assets, "astro.svg")), false);
});

test("init leaves a starter asset path it cannot read", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());
	const unreadable = join(fixture.project, "src/assets/astro.svg");
	mkdirSync(unreadable, { recursive: true });

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	assert.equal(existsSync(unreadable), true);
	assert.match(result.stdout, /could not be read/);
});

test("init skips hidden directories when scanning for starter page leftovers", (t) => {
	if (process.platform === "win32" || process.getuid?.() === 0) t.skip();
	const fixture = createFixture();
	t.after(() => fixture.cleanup());
	const privateDir = join(fixture.project, "src/pages/.private");
	mkdirSync(privateDir, { recursive: true });
	chmodSync(privateDir, 0o000);

	const result = fixture.runInit();
	chmodSync(privateDir, 0o755);
	assert.equal(result.status, 0, result.stderr);
	assert.doesNotMatch(result.stdout, /\.private/);
});

test("init skips unreadable directories and keeps readable sibling leftovers", (t) => {
	if (process.platform === "win32" || process.getuid?.() === 0) t.skip();
	const fixture = createFixture();
	t.after(() => fixture.cleanup());
	const unreadable = join(fixture.project, "src/pages/private");
	mkdirSync(unreadable, { recursive: true });
	mkdirSync(join(fixture.project, "src/pages/blog"), { recursive: true });
	writeFileSync(
		join(fixture.project, "src/pages/blog/[tag].astro"),
		"---\n---\n",
	);
	chmodSync(unreadable, 0o000);

	const result = fixture.runInit();
	chmodSync(unreadable, 0o755);
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /still contains blog\/\[tag\]\.astro/);
});

test("init reports nested starter pages as leftovers, not just top-level files", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());
	mkdirSync(join(fixture.project, "src/pages/blog"), { recursive: true });
	writeFileSync(
		join(fixture.project, "src/pages/blog/[tag].astro"),
		"---\n---\n",
	);

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	assert.match(result.stdout, /blog\/\[tag\]\.astro/);
});

test("init bumps an outdated devDependency in place instead of moving it", (t) => {
	const fixture = createFixture();
	t.after(() => fixture.cleanup());
	// A project that keeps astro in devDependencies pins an outdated range;
	// the bump must not silently promote it to a production dependency.
	const projectPackage = {
		name: "existing-astro-project",
		version: "1.0.0",
		private: true,
		type: "module",
		packageManager: "pnpm@11.28.2",
		dependencies: {
			shirones: "^1.0.0",
			svelte: peers.svelte,
			"@astrojs/svelte": peers["@astrojs/svelte"],
		},
		devDependencies: {
			astro: "5.0.0",
			sharp: peers.sharp,
			"@astrojs/check": peers["@astrojs/check"],
			typescript: peers.typescript,
		},
	};
	writeFileSync(
		join(fixture.project, "package.json"),
		`${JSON.stringify(projectPackage, null, 2)}\n`,
	);

	const result = fixture.runInit();
	assert.equal(result.status, 0, result.stderr);
	const pkg = JSON.parse(
		readFileSync(join(fixture.project, "package.json"), "utf8"),
	);
	assert.equal(pkg.devDependencies.astro, peers.astro);
	assert.equal(pkg.dependencies.astro, undefined);
	assert.equal(pkg.dependencies.svelte, peers.svelte);
});
