#!/usr/bin/env node
// W1 self-test for B2-W1-PAGEFIND (RC-02 multilingual/CJK Pagefind index hook).
//
// Installs the declared Pagefind test dependency into isolated temporary npm and
// pnpm consumer projects (no lifecycle scripts), runs the real astro:build:done
// hook over synthetic static output, and loads the generated Pagefind bundle in
// Node to issue real queries.
//
// Covered contract:
//   - English/Chinese/Japanese tokens are indexed and queryable.
//   - data-pagefind-ignore pages (private/draft/noindex/unlisted) produce zero
//     hits, including when custom excludeSelectors are configured.
//   - Output containment: the bundle destination must be a strict descendant of
//     the build directory; site dir, ancestors, traversal, absolute paths,
//     symlink aliases and directories holding unrelated content are rejected
//     before any destructive action.
//   - Dependency ownership: Pagefind is loaded only when the consumer project
//     (or the theme package) declares it; an undeclared ancestor copy is never
//     imported. Declared pnpm symlinks/workspaces keep working.
//   - Empty index: eligibility is measured from the generated index, not from
//     the scanned HTML count. An all-ignored site fails closed and publishes
//     nothing; mixed sites report the eligible count.
//   - Safe publication: the new bundle is staged and validated before it
//     replaces the previous one; failures preserve the previous index and leave
//     no half-published bundle or scratch residue. Concurrent writers are
//     rejected through an exclusive lock.
//
// Usage:
//   node poc/shared-poc/scripts/pagefind-selftest.mjs [--pm npm|pnpm|both]
//        [--evidence-dir <dir>] [--keep]
//
// Exit codes: 0 all assertions pass; 1 assertion failure; 2 module missing
// (TDD Red baseline) or harness/environment failure.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { lstat, mkdir, mkdtemp, open, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MODULE_PATH = path.resolve(HERE, "../theme/src/search-pagefind.js");
const PAGEFIND_VERSION = "1.6.0";
const LOCK_NAME = ".pagefind-hook.lock";
const PUBLISHED_MANIFEST_FILENAME = ".pagefind-published-manifest.json";

const argv = process.argv.slice(2);
const optionValue = (name) => {
	const index = argv.indexOf(name);
	return index >= 0 ? argv[index + 1] : undefined;
};
const pmOption = optionValue("--pm") ?? "both";
const evidenceDir = optionValue("--evidence-dir");
const keepTemp = argv.includes("--keep");

const packageManagers = pmOption === "both" ? ["npm", "pnpm"] : [pmOption];
if (!packageManagers.every((pm) => pm === "npm" || pm === "pnpm")) {
	console.error(`HARNESS_ERROR unknown --pm value: ${pmOption}`);
	process.exit(2);
}

let moduleUnderTest;
try {
	moduleUnderTest = await import(pathToFileURL(MODULE_PATH).href);
} catch (error) {
	console.error(`MODULE_MISSING ${path.relative(process.cwd(), MODULE_PATH)}`);
	console.error(`${error?.code ?? "ERROR"} ${error?.message ?? String(error)}`);
	process.exit(2);
}

const pagefindIntegration = moduleUnderTest.default;
const PagefindHookError = moduleUnderTest.PagefindHookError;
if (typeof pagefindIntegration !== "function" || typeof PagefindHookError !== "function") {
	console.error("HARNESS_ERROR search-pagefind.js must export default integration factory and PagefindHookError");
	process.exit(2);
}

// --- synthetic static output -------------------------------------------------

// [relative HTML path, <html lang>, visible text]
const ELIGIBLE_PAGES = [
	["index.html", "en", "HomePage public alpha apples"],
	["en/index.html", "en", "English apples harvest"],
	["zh/index.html", "zh", "中文 苹果 橙子"],
	["ja/index.html", "ja", "日本語 りんご オレンジ"],
	["control/index.html", "en", "CONTROLTOKEN control page"],
];

// [relative HTML path, <html lang>, visible text] — every page is ignored.
const IGNORED_PAGES = [
	["private/index.html", "en", "SENTINEL_PRIVATE private body"],
	["draft/index.html", "en", "SENTINEL_DRAFT draft body"],
	["noindex/index.html", "en", "SENTINEL_NOINDEX noindex body"],
	["unlisted/index.html", "en", "SENTINEL_UNLISTED unlisted body"],
];

const HIDDEN_PREFIXES = ["/private", "/draft", "/noindex", "/unlisted"];

async function writeHtmlPage(distDir, relative, lang, text, ignored) {
	const file = path.join(distDir, relative);
	await mkdir(path.dirname(file), { recursive: true });
	const bodyAttributes = ignored ? " data-pagefind-ignore" : "";
	const html = [
		"<!doctype html>",
		`<html lang="${lang}">`,
		`<body${bodyAttributes}>`,
		`<h1>${text}</h1>`,
		`<p>${text}</p>`,
		"</body>",
		"</html>",
		"",
	].join("\n");
	await writeFile(file, html, "utf8");
}

async function writeSyntheticSite(distDir, { eligible = ELIGIBLE_PAGES, ignored = IGNORED_PAGES } = {}) {
	await mkdir(distDir, { recursive: true });
	for (const [relative, lang, text] of eligible) await writeHtmlPage(distDir, relative, lang, text, false);
	for (const [relative, lang, text] of ignored) await writeHtmlPage(distDir, relative, lang, text, true);
}

async function clearHtmlFiles(dir) {
	for (const entry of await readdir(dir, { withFileTypes: true })) {
		const absolute = path.join(dir, entry.name);
		if (entry.isDirectory()) await clearHtmlFiles(absolute);
		else if (entry.name.endsWith(".html")) await rm(absolute, { force: true });
	}
}

// --- Node-side Pagefind query harness ---------------------------------------

function installFileFetchShim() {
	if (globalThis.__suntoryPagefindFetchShim) return;
	const realFetch = globalThis.fetch;
	globalThis.fetch = async (input) => {
		const url = typeof input === "string" ? input : input?.url;
		if (typeof url === "string" && url.startsWith("file:")) {
			const filePath = fileURLToPath(url.split("?")[0]);
			const body = await readFile(filePath);
			const contentType = filePath.endsWith(".wasm")
				? "application/wasm"
				: filePath.endsWith(".json")
					? "application/json"
					: "application/octet-stream";
			return new Response(body, { status: 200, headers: { "Content-Type": contentType } });
		}
		return realFetch(input);
	};
	globalThis.__suntoryPagefindFetchShim = true;
}

function sitePathOf(resultUrl, siteDir) {
	const raw = String(resultUrl);
	// Pagefind's Node backend reports file-backed pages as "/file:<absolute path>".
	const candidate = raw.startsWith("/file:") ? raw.slice("/file:".length) : raw;
	try {
		const parsed = new URL(candidate);
		if (parsed.protocol === "file:") {
			const relative = path.relative(siteDir, fileURLToPath(parsed));
			return `/${relative.split(path.sep).join("/")}`;
		}
		return parsed.pathname;
	} catch {
		if (path.isAbsolute(candidate)) {
			const relative = path.relative(siteDir, candidate);
			if (!relative.startsWith("..")) return `/${relative.split(path.sep).join("/")}`;
		}
		return raw;
	}
}

function hits(results, sitePath) {
	return results.some((url) => url === sitePath || url.startsWith(`${sitePath}/`));
}

async function createQuerier(outputDir, siteDir) {
	installFileFetchShim();
	globalThis.document = { currentScript: null, querySelector: () => ({ getAttribute: () => "unknown" }) };
	const bundle = await import(pathToFileURL(path.join(outputDir, "pagefind.js")).href);
	const basePath = pathToFileURL(`${outputDir}${path.sep}`).href;
	return async (language, term) => {
		globalThis.document = {
			currentScript: null,
			querySelector: () => ({ getAttribute: () => language }),
		};
		const instance = bundle.createInstance({ basePath });
		try {
			await instance.init();
			const search = await instance.search(term);
			const data = await Promise.all(search.results.map((result) => result.data()));
			return data.map((entry) => sitePathOf(entry.url, siteDir));
		} finally {
			await instance.destroy();
		}
	};
}

// --- deterministic digest helpers -------------------------------------------

async function walkRelative(dir, base = dir, acc = []) {
	for (const entry of await readdir(dir, { withFileTypes: true })) {
		const absolute = path.join(dir, entry.name);
		if (entry.isDirectory()) await walkRelative(absolute, base, acc);
		else acc.push(path.relative(base, absolute).split(path.sep).join("/"));
	}
	return acc.sort();
}

async function digestTree(dir) {
	const entries = [];
	for (const relative of await walkRelative(dir)) {
		const body = await readFile(path.join(dir, ...relative.split("/")));
		entries.push({ file: relative, sha256: createHash("sha256").update(body).digest("hex") });
	}
	return entries;
}

// --- consumer + install -----------------------------------------------------

function commandWorks(command, args) {
	const result = spawnSync(command, args, { encoding: "utf8", env: process.env, timeout: 180_000 });
	return result.status === 0;
}

function resolvePackageManager(pm) {
	if (commandWorks(pm, ["--version"])) return { command: pm, prefix: [] };
	// GitHub-hosted runners do not always expose pnpm on PATH; Node ships corepack.
	if (pm === "pnpm" && commandWorks("corepack", ["--version"]) && commandWorks("corepack", ["pnpm", "--version"])) {
		return { command: "corepack", prefix: ["pnpm"] };
	}
	return null;
}

function runPackageManager(pm, cwd) {
	const resolved = resolvePackageManager(pm);
	if (!resolved) {
		return { ok: false, status: null, stdout: "", stderr: `${pm} is not available` };
	}
	const args =
		pm === "npm"
			? ["install", `pagefind@${PAGEFIND_VERSION}`, "--ignore-scripts", "--no-audit", "--no-fund", "--loglevel=error"]
			: ["add", `pagefind@${PAGEFIND_VERSION}`, "--ignore-scripts", "--reporter=silent"];
	const result = spawnSync(resolved.command, [...resolved.prefix, ...args], {
		cwd,
		encoding: "utf8",
		env: process.env,
		timeout: 180_000,
	});
	return {
		ok: result.status === 0,
		status: result.status,
		stdout: result.stdout ?? "",
		stderr: result.stderr ?? "",
	};
}

async function makeConsumerRoot(privateRoot, pm, manifest = { name: `pagefind-w1-${pm}-consumer`, private: true, type: "module" }) {
	const dir = await mkdtemp(path.join(privateRoot, `${pm}-consumer-`));
	await writeFile(path.join(dir, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
	return dir;
}

const silentLogger = { info() {}, warn() {}, error() {} };

async function invokeHook(consumerDir, siteDir, options = {}) {
	const integration = pagefindIntegration(options);
	await integration.hooks["astro:config:done"]({
		config: { root: pathToFileURL(`${consumerDir}${path.sep}`) },
	});
	return await integration.hooks["astro:build:done"]({
		dir: pathToFileURL(`${siteDir}${path.sep}`),
		logger: silentLogger,
	});
}

async function hookError(consumerDir, siteDir, options) {
	try {
		await invokeHook(consumerDir, siteDir, options);
		return null;
	} catch (error) {
		return error;
	}
}

// --- assertions -------------------------------------------------------------

const rows = [];
function record(pm, name, expected, actual, ok) {
	rows.push({ pm, case: name, expected: String(expected), actual: String(actual), status: ok ? "PASS" : "FAIL" });
}
function check(pm, name, actual, expected) {
	record(pm, name, expected, actual, actual === expected);
}
function checkTrue(pm, name, value, detail = "") {
	record(pm, name, true, detail ? `${Boolean(value)} (${detail})` : Boolean(value), Boolean(value));
}
function checkError(pm, name, error, expectedCode) {
	check(pm, name, error?.code ?? "NO_ERROR", expectedCode);
}

async function fileContent(file) {
	try {
		return await readFile(file, "utf8");
	} catch {
		return null;
	}
}

async function scratchEntries(dir) {
	if (!existsSync(dir)) return [];
	return (await readdir(dir)).filter(
		(name) => name === LOCK_NAME || name.startsWith(".pagefind-stage-") || name.startsWith(".pagefind-old-"),
	);
}

// --- suite ------------------------------------------------------------------

async function runSuiteForPackageManager(pm, privateRoot) {
	const consumerDir = await makeConsumerRoot(privateRoot, pm);
	const siteDir = path.join(consumerDir, "dist");
	const outputDir = path.join(siteDir, "_pagefind");

	const install = runPackageManager(pm, consumerDir);
	checkTrue(pm, "install.succeeded", install.ok, install.ok ? "" : `exit ${install.status}`);

	const installedManifest = path.join(consumerDir, "node_modules", "pagefind", "package.json");
	checkTrue(pm, "install.declared_dependency_present", existsSync(installedManifest));
	if (existsSync(installedManifest)) {
		const manifest = JSON.parse(await readFile(installedManifest, "utf8"));
		check(pm, "install.version", manifest.version, PAGEFIND_VERSION);
		checkTrue(pm, "install.no_postinstall_script", !manifest.scripts?.postinstall);
	}
	if (pm === "pnpm") {
		const linkPath = path.join(consumerDir, "node_modules", "pagefind");
		const stats = existsSync(linkPath) ? await lstat(linkPath) : null;
		checkTrue(pm, "install.pnpm_declared_symlink_accepted", stats?.isSymbolicLink() === true);
	}

	await writeSyntheticSite(siteDir);
	const sentinelBefore = await readFile(path.join(siteDir, "private/index.html"), "utf8");
	const firstRun = await invokeHook(consumerDir, siteDir);
	checkTrue(pm, "hook.output_entry_present", existsSync(path.join(outputDir, "pagefind-entry.json")));
	checkTrue(pm, "publish.manifest_present_with_bundle", existsSync(path.join(outputDir, PUBLISHED_MANIFEST_FILENAME)));
	check(pm, "index.eligible_count_accurate", firstRun?.pageCount, ELIGIBLE_PAGES.length);
	const firstDigest = await digestTree(outputDir);

	// Determinism: rerun the hook over the same input, including the previously
	// written bundle, and require byte-identical output.
	await invokeHook(consumerDir, siteDir);
	const secondDigest = await digestTree(outputDir);
	checkTrue(pm, "index.deterministic", JSON.stringify(firstDigest) === JSON.stringify(secondDigest));
	checkTrue(pm, "site.pages_intact_after_publish", (await readFile(path.join(siteDir, "private/index.html"), "utf8")) === sentinelBefore);

	const reindexSite = path.join(consumerDir, "dist-content-reindex");
	await writeSyntheticSite(reindexSite, { eligible: [["index.html", "en", "REINDEXALPHA marker"]], ignored: [] });
	const reindexOutput = path.join(reindexSite, "_pagefind");
	const reindexFirst = await invokeHook(consumerDir, reindexSite);
	check(pm, "reindex.first_count", reindexFirst?.pageCount, 1);
	let reindexQuery = await createQuerier(reindexOutput, reindexSite);
	check(pm, "reindex.first_term.hits", (await reindexQuery("en", "REINDEXALPHA")).length, 1);
	await writeHtmlPage(reindexSite, "index.html", "en", "REINDEXBETA marker", false);
	const reindexBetaError = await hookError(consumerDir, reindexSite);
	checkTrue(pm, "reindex.after_edit.succeeds", reindexBetaError === null, reindexBetaError?.code ?? "ok");
	if (reindexBetaError === null) {
		reindexQuery = await createQuerier(reindexOutput, reindexSite);
		check(pm, "reindex.after_edit.new_term.hits", (await reindexQuery("en", "REINDEXBETA")).length, 1);
		check(pm, "reindex.after_edit.old_term_absent", (await reindexQuery("en", "REINDEXALPHA")).length, 0);
		await writeHtmlPage(reindexSite, "index.html", "en", "REINDEXGAMMA marker", false);
		const reindexGammaError = await hookError(consumerDir, reindexSite);
		checkTrue(pm, "reindex.second_edit.succeeds", reindexGammaError === null, reindexGammaError?.code ?? "ok");
		if (reindexGammaError === null) {
			reindexQuery = await createQuerier(reindexOutput, reindexSite);
			check(pm, "reindex.second_edit.new_term.hits", (await reindexQuery("en", "REINDEXGAMMA")).length, 1);
			check(pm, "reindex.second_edit.prior_term_absent", (await reindexQuery("en", "REINDEXBETA")).length, 0);
		}
	}

	const query = await createQuerier(outputDir, siteDir);
	const en = await query("en", "apples");
	checkTrue(pm, "query.en.apples.hits_en", hits(en, "/en"));
	checkTrue(pm, "query.en.control.hits_control", hits(await query("en", "CONTROLTOKEN"), "/control"));
	checkTrue(pm, "query.zh.pingguo.hits_zh", hits(await query("zh", "苹果"), "/zh"));
	checkTrue(pm, "query.ja.ringo.hits_ja", hits(await query("ja", "りんご"), "/ja"));

	for (const [name, term] of [
		["private", "SENTINEL_PRIVATE"],
		["draft", "SENTINEL_DRAFT"],
		["noindex", "SENTINEL_NOINDEX"],
		["unlisted", "SENTINEL_UNLISTED"],
	]) {
		check(pm, `exclude.${name}.zero_hits`, (await query("en", term)).length, 0);
	}
	const leaked = en.filter((url) => HIDDEN_PREFIXES.some((prefix) => url.startsWith(prefix)));
	checkTrue(pm, "exclude.hidden_absent_from_public_results", leaked.length === 0, leaked.join(","));

	// B2 — dependency ownership.
	const missingConsumer = await makeConsumerRoot(privateRoot, `${pm}-missing`);
	const missingSite = path.join(missingConsumer, "dist");
	await writeSyntheticSite(missingSite);
	const missingError = await hookError(missingConsumer, missingSite);
	checkError(pm, "failclosed.missing_pagefind.code", missingError, "PAGEFIND_MISSING");
	checkTrue(pm, "failclosed.missing_pagefind.no_output", !existsSync(path.join(missingSite, "_pagefind")));

	const fakeWorkspace = await mkdtemp(path.join(privateRoot, `${pm}-fake-ws-`));
	const fakePackage = path.join(fakeWorkspace, "node_modules", "pagefind");
	await mkdir(fakePackage, { recursive: true });
	const marker = path.join(fakeWorkspace, "imported.marker");
	await writeFile(
		path.join(fakePackage, "package.json"),
		`${JSON.stringify({ name: "pagefind", version: "9.9.9", type: "module", main: "./index.js" }, null, 2)}\n`,
		"utf8",
	);
	await writeFile(
		path.join(fakePackage, "index.js"),
		`import { writeFileSync } from "node:fs";\nwriteFileSync(${JSON.stringify(marker)}, "imported");\nthrow new Error("undeclared ancestor must not be imported");\n`,
		"utf8",
	);
	const undeclaredConsumer = await makeConsumerRoot(fakeWorkspace, `${pm}-undeclared`, {
		name: "undeclared-consumer",
		private: true,
		type: "module",
	});
	const undeclaredSite = path.join(undeclaredConsumer, "dist");
	await writeSyntheticSite(undeclaredSite);
	const undeclaredError = await hookError(undeclaredConsumer, undeclaredSite);
	checkError(pm, "dependency.undeclared_ancestor.rejected", undeclaredError, "PAGEFIND_MISSING");
	checkTrue(pm, "dependency.undeclared_ancestor.not_imported", !existsSync(marker));

	const declaredConsumer = await makeConsumerRoot(privateRoot, `${pm}-declared`, {
		name: "declared-not-installed",
		private: true,
		type: "module",
		dependencies: { pagefind: PAGEFIND_VERSION },
	});
	const declaredSite = path.join(declaredConsumer, "dist");
	await writeSyntheticSite(declaredSite);
	checkError(pm, "dependency.declared_not_installed.rejected", await hookError(declaredConsumer, declaredSite), "PAGEFIND_MISSING");

	const parentWithCopy = await mkdtemp(path.join(privateRoot, `${pm}-parent-copy-`));
	await writeFile(
		path.join(parentWithCopy, "package.json"),
		`${JSON.stringify({ name: "parent-with-pagefind-copy", private: true, type: "module" }, null, 2)}\n`,
		"utf8",
	);
	const parentInstall = runPackageManager(pm, parentWithCopy);
	checkTrue(pm, "dependency.parent_copy.install_succeeded", parentInstall.ok, parentInstall.ok ? "" : `exit ${parentInstall.status}`);
	const orphanConsumer = await makeConsumerRoot(parentWithCopy, `${pm}-orphan-copy`, {
		name: "orphan-declared-consumer",
		private: true,
		type: "module",
		dependencies: { pagefind: PAGEFIND_VERSION },
	});
	const orphanSite = path.join(orphanConsumer, "dist");
	await writeSyntheticSite(orphanSite);
	const orphanError = await hookError(orphanConsumer, orphanSite);
	checkError(pm, "dependency.unrelated_parent_copy.rejected", orphanError, "PAGEFIND_MISSING");
	const parentMarker = path.join(parentWithCopy, "node_modules", "pagefind", "imported.marker");
	checkTrue(pm, "dependency.unrelated_parent_copy.parent_unused", !existsSync(parentMarker));
	checkTrue(pm, "dependency.unrelated_parent_copy.no_output", !existsSync(path.join(orphanSite, "_pagefind")));

	if (pm === "npm") {
		const braceRoot = await mkdtemp(path.join(privateRoot, "npm-brace-ws-"));
		await writeFile(
			path.join(braceRoot, "package.json"),
			`${JSON.stringify({ name: "brace-ws-root", private: true, workspaces: ["{apps,packages}/*"] }, null, 2)}\n`,
			"utf8",
		);
		const braceMember = path.join(braceRoot, "apps", "site");
		await mkdir(braceMember, { recursive: true });
		await writeFile(
			path.join(braceMember, "package.json"),
			`${JSON.stringify({ name: "brace-site", private: true, type: "module", dependencies: { pagefind: PAGEFIND_VERSION } }, null, 2)}\n`,
			"utf8",
		);
		const braceInstall = spawnSync("npm", ["install", "--ignore-scripts", "--no-audit", "--no-fund", "--loglevel=error"], {
			cwd: braceRoot,
			encoding: "utf8",
			env: process.env,
			timeout: 180_000,
		});
		checkTrue(pm, "workspace.npm_brace.install_succeeded", braceInstall.status === 0, `exit ${braceInstall.status}`);
		const braceSite = path.join(braceMember, "dist");
		await writeSyntheticSite(braceSite, { eligible: [["index.html", "en", "BRACEWS token"]], ignored: [] });
		const braceHookError = await hookError(braceMember, braceSite);
		checkTrue(
			pm,
			"workspace.npm_brace.index_published",
			braceHookError === null && existsSync(path.join(braceSite, "_pagefind", "pagefind-entry.json")),
			braceHookError?.code ?? "",
		);

		const nonMemberRoot = await mkdtemp(path.join(privateRoot, "npm-nonmember-ws-"));
		await writeFile(
			path.join(nonMemberRoot, "package.json"),
			`${JSON.stringify({ name: "nonmember-ws-root", private: true, workspaces: ["packages/*"] }, null, 2)}\n`,
			"utf8",
		);
		const nonMember = path.join(nonMemberRoot, "apps", "site");
		await mkdir(nonMember, { recursive: true });
		await writeFile(
			path.join(nonMember, "package.json"),
			`${JSON.stringify({ name: "nonmember-site", private: true, type: "module", dependencies: { pagefind: PAGEFIND_VERSION } }, null, 2)}\n`,
			"utf8",
		);
		await spawnSync("npm", ["install", `pagefind@${PAGEFIND_VERSION}`, "--ignore-scripts", "--no-audit", "--no-fund", "--loglevel=error"], {
			cwd: nonMemberRoot,
			encoding: "utf8",
			env: process.env,
			timeout: 180_000,
		});
		const nonMemberSite = path.join(nonMember, "dist");
		await writeSyntheticSite(nonMemberSite, { eligible: [["index.html", "en", "NONMEMBER token"]], ignored: [] });
		checkError(pm, "workspace.npm_nonmember.rejected", await hookError(nonMember, nonMemberSite), "PAGEFIND_MISSING");
	}

	if (pm === "pnpm") {
		const inlineRoot = await mkdtemp(path.join(privateRoot, "pnpm-inline-ws-"));
		await writeFile(path.join(inlineRoot, ".npmrc"), "node-linker=hoisted\n", "utf8");
		await writeFile(path.join(inlineRoot, "pnpm-workspace.yaml"), 'packages: ["apps/*"]\n', "utf8");
		await writeFile(
			path.join(inlineRoot, "package.json"),
			`${JSON.stringify({ name: "inline-ws-root", private: true }, null, 2)}\n`,
			"utf8",
		);
		const inlineMember = path.join(inlineRoot, "apps", "site");
		await mkdir(inlineMember, { recursive: true });
		await writeFile(
			path.join(inlineMember, "package.json"),
			`${JSON.stringify({ name: "inline-site", private: true, type: "module", dependencies: { pagefind: PAGEFIND_VERSION } }, null, 2)}\n`,
			"utf8",
		);
		const resolved = resolvePackageManager("pnpm");
		const inlineInstall = resolved
			? spawnSync(resolved.command, [...resolved.prefix, "install", "--ignore-scripts", "--reporter=silent"], {
					cwd: inlineRoot,
					encoding: "utf8",
					env: process.env,
					timeout: 180_000,
				})
			: { status: 1 };
		checkTrue(pm, "workspace.pnpm_inline.install_succeeded", inlineInstall.status === 0, `exit ${inlineInstall.status}`);
		const inlineSite = path.join(inlineMember, "dist");
		await writeSyntheticSite(inlineSite, { eligible: [["index.html", "en", "INLINEWS token"]], ignored: [] });
		const inlineHookError = await hookError(inlineMember, inlineSite);
		checkTrue(
			pm,
			"workspace.pnpm_inline.index_published",
			inlineHookError === null && existsSync(path.join(inlineSite, "_pagefind", "pagefind-entry.json")),
			inlineHookError?.code ?? "",
		);

		const blockRoot = await mkdtemp(path.join(privateRoot, "pnpm-block-ws-"));
		await writeFile(path.join(blockRoot, ".npmrc"), "node-linker=hoisted\n", "utf8");
		await writeFile(path.join(blockRoot, "pnpm-workspace.yaml"), "packages:\n  - 'packages/*'\n", "utf8");
		await writeFile(
			path.join(blockRoot, "package.json"),
			`${JSON.stringify({ name: "block-ws-root", private: true }, null, 2)}\n`,
			"utf8",
		);
		const blockMember = path.join(blockRoot, "apps", "site");
		await mkdir(blockMember, { recursive: true });
		await writeFile(
			path.join(blockMember, "package.json"),
			`${JSON.stringify({ name: "block-site", private: true, type: "module", dependencies: { pagefind: PAGEFIND_VERSION } }, null, 2)}\n`,
			"utf8",
		);
		if (resolved) {
			spawnSync(resolved.command, [...resolved.prefix, "install", `pagefind@${PAGEFIND_VERSION}`, "-w", "--ignore-scripts", "--reporter=silent"], {
				cwd: blockRoot,
				encoding: "utf8",
				env: process.env,
				timeout: 180_000,
			});
		}
		const blockSite = path.join(blockMember, "dist");
		await writeSyntheticSite(blockSite, { eligible: [["index.html", "en", "BLOCKWS token"]], ignored: [] });
		checkError(pm, "workspace.pnpm_nonmember.rejected", await hookError(blockMember, blockSite), "PAGEFIND_MISSING");
	}

	// B3 — empty index measured from the generated index.
	const ignoredSite = path.join(consumerDir, "dist-all-ignored");
	await writeSyntheticSite(ignoredSite, { eligible: [], ignored: IGNORED_PAGES });
	const ignoredError = await hookError(consumerDir, ignoredSite);
	checkError(pm, "empty.all_ignored.fails_closed", ignoredError, "PAGEFIND_EMPTY");
	checkTrue(pm, "empty.all_ignored.no_output", !existsSync(path.join(ignoredSite, "_pagefind")));

	const emptySite = path.join(consumerDir, "dist-empty");
	await mkdir(emptySite, { recursive: true });
	const emptyError = await hookError(consumerDir, emptySite);
	checkError(pm, "failclosed.empty_site.code", emptyError, "PAGEFIND_EMPTY");
	checkTrue(pm, "failclosed.empty_site.no_output", !existsSync(path.join(emptySite, "_pagefind")));

	const preserveSite = path.join(consumerDir, "dist-preserve");
	await writeSyntheticSite(preserveSite, { eligible: ELIGIBLE_PAGES, ignored: [] });
	await invokeHook(consumerDir, preserveSite);
	const preserveDigest = await digestTree(path.join(preserveSite, "_pagefind"));
	await clearHtmlFiles(preserveSite);
	await writeSyntheticSite(preserveSite, { eligible: [], ignored: IGNORED_PAGES });
	checkError(pm, "empty.all_ignored.previous_index_preserved", await hookError(consumerDir, preserveSite), "PAGEFIND_EMPTY");
	checkTrue(
		pm,
		"empty.all_ignored.previous_index_unchanged",
		JSON.stringify(await digestTree(path.join(preserveSite, "_pagefind"))) === JSON.stringify(preserveDigest),
	);

	// B4 — safe publication.
	const lockPath = path.join(siteDir, LOCK_NAME);
	const lockHandle = await open(lockPath, "wx");
	await lockHandle.close();
	const lockError = await hookError(consumerDir, siteDir);
	checkError(pm, "publish.concurrent_writer.rejected", lockError, "PAGEFIND_CONCURRENT");
	checkTrue(
		pm,
		"publish.concurrent_writer.previous_index_unchanged",
		JSON.stringify(await digestTree(outputDir)) === JSON.stringify(secondDigest),
	);
	await rm(lockPath, { force: true });
	checkTrue(pm, "publish.no_scratch_residue", (await scratchEntries(siteDir)).length === 0, (await scratchEntries(siteDir)).join(","));

	const retrySite = path.join(consumerDir, "dist-retry");
	await writeSyntheticSite(retrySite, { eligible: [["index.html", "en", "RETRYTOKEN page"]], ignored: [] });
	await invokeHook(consumerDir, retrySite);
	const retryOutput = path.join(retrySite, "_pagefind");
	const retryDigestBefore = await digestTree(retryOutput);
	const retrySentinel = await readFile(path.join(retrySite, "index.html"), "utf8");
	process.env.SUNTORY_PAGEFIND_W1_TEST_ABORT_WRITE = "1";
	const abortError = await hookError(consumerDir, retrySite);
	delete process.env.SUNTORY_PAGEFIND_W1_TEST_ABORT_WRITE;
	checkError(pm, "publish.abort_write.fails_closed", abortError, "PAGEFIND_INDEX_FAILED");
	checkTrue(
		pm,
		"publish.abort_write.previous_index_unchanged",
		JSON.stringify(await digestTree(retryOutput)) === JSON.stringify(retryDigestBefore),
	);
	checkTrue(pm, "publish.abort_write.site_sentinel_intact", (await readFile(path.join(retrySite, "index.html"), "utf8")) === retrySentinel);
	checkTrue(pm, "publish.abort_write.no_scratch_residue", (await scratchEntries(retrySite)).length === 0, (await scratchEntries(retrySite)).join(","));
	await invokeHook(consumerDir, retrySite);
	checkTrue(pm, "publish.abort_write.retry_succeeds", existsSync(path.join(retryOutput, "pagefind-entry.json")));

	const stageIoSite = path.join(consumerDir, "dist-stage-io");
	await writeSyntheticSite(stageIoSite, { eligible: [["index.html", "en", "STAGEIOTOKEN page"]], ignored: [] });
	await invokeHook(consumerDir, stageIoSite);
	const stageIoOutput = path.join(stageIoSite, "_pagefind");
	const stageIoDigestBefore = await digestTree(stageIoOutput);
	process.env.SUNTORY_PAGEFIND_W1_TEST_STAGE_IO_ERROR = "1";
	const stageIoError = await hookError(consumerDir, stageIoSite);
	delete process.env.SUNTORY_PAGEFIND_W1_TEST_STAGE_IO_ERROR;
	checkError(pm, "publish.stage_io_error.fails_closed", stageIoError, "PAGEFIND_INDEX_FAILED");
	checkTrue(
		pm,
		"publish.stage_io_error.previous_index_unchanged",
		JSON.stringify(await digestTree(stageIoOutput)) === JSON.stringify(stageIoDigestBefore),
	);
	checkTrue(pm, "publish.stage_io_error.no_scratch_residue", (await scratchEntries(stageIoSite)).length === 0, (await scratchEntries(stageIoSite)).join(","));
	await invokeHook(consumerDir, stageIoSite);
	checkTrue(pm, "publish.stage_io_error.retry_succeeds", existsSync(path.join(stageIoOutput, "pagefind-entry.json")));

	// R3 — ownership manifest must not be stranded after a failed republication.
	const manifestSite = path.join(consumerDir, "dist-manifest-repub");
	await writeSyntheticSite(manifestSite, { eligible: [["index.html", "en", "MANIFESTREPUB alpha"]], ignored: [] });
	const manifestOutput = path.join(manifestSite, "_pagefind");
	const manifestFile = path.join(manifestOutput, PUBLISHED_MANIFEST_FILENAME);
	await invokeHook(consumerDir, manifestSite);
	checkTrue(pm, "publish.manifest_repub.initial_bundle", existsSync(path.join(manifestOutput, "pagefind-entry.json")));
	await writeHtmlPage(manifestSite, "index.html", "en", "MANIFESTREPUB beta", false);
	const manifestDigestBefore = await digestTree(manifestOutput);
	const manifestSentinel = await readFile(path.join(manifestSite, "index.html"), "utf8");
	process.env.SUNTORY_PAGEFIND_W1_TEST_MANIFEST_PREP_FAIL = "1";
	const manifestPrepError = await hookError(consumerDir, manifestSite);
	delete process.env.SUNTORY_PAGEFIND_W1_TEST_MANIFEST_PREP_FAIL;
	checkError(pm, "publish.manifest_prep_fail.fails_closed", manifestPrepError, "PAGEFIND_INDEX_FAILED");
	checkTrue(
		pm,
		"publish.manifest_prep_fail.bundle_unchanged",
		JSON.stringify(await digestTree(manifestOutput)) === JSON.stringify(manifestDigestBefore),
	);
	checkTrue(pm, "publish.manifest_prep_fail.manifest_retained", existsSync(manifestFile));
	checkTrue(pm, "publish.manifest_prep_fail.site_sentinel_intact", (await readFile(path.join(manifestSite, "index.html"), "utf8")) === manifestSentinel);
	checkTrue(pm, "publish.manifest_prep_fail.no_scratch_residue", (await scratchEntries(manifestSite)).length === 0, (await scratchEntries(manifestSite)).join(","));
	const manifestRetryError = await hookError(consumerDir, manifestSite);
	checkTrue(pm, "publish.manifest_prep_fail.retry_succeeds", manifestRetryError === null, manifestRetryError?.code ?? "ok");
	if (manifestRetryError === null) {
		checkTrue(pm, "publish.manifest_prep_fail.retry_manifest_present", existsSync(manifestFile));
	}

	// B5 — mandatory ignore markers survive custom exclude selectors.
	const customSite = path.join(consumerDir, "dist-custom-selectors");
	await mkdir(path.join(customSite, "public"), { recursive: true });
	await writeFile(
		path.join(customSite, "public/index.html"),
		'<!doctype html><html lang="en"><body><nav class="nav">NAVTOKEN navigation</nav><p>PUBLICCUSTOM body</p></body></html>\n',
		"utf8",
	);
	await writeHtmlPage(customSite, "hidden/index.html", "en", "SENTINEL_CUSTOM hidden", true);
	await invokeHook(consumerDir, customSite, { excludeSelectors: [".nav"] });
	const customQuery = await createQuerier(path.join(customSite, "_pagefind"), customSite);
	checkTrue(pm, "exclude.custom_selectors.public_hit", hits(await customQuery("en", "PUBLICCUSTOM"), "/public"));
	check(pm, "exclude.custom_selectors.custom_selector_excluded", (await customQuery("en", "NAVTOKEN")).length, 0);
	check(pm, "exclude.custom_selectors.ignore_marker_excluded", (await customQuery("en", "SENTINEL_CUSTOM")).length, 0);

	// B1 — output containment. Every case must be rejected before any write.
	const containmentCases = [
		["dot", { outputSubdir: "." }, "PAGEFIND_OUTPUT_UNSAFE"],
		["traversal", { outputSubdir: "../escape" }, "PAGEFIND_OPTIONS"],
		["nested_traversal", { outputSubdir: "a/../../b" }, "PAGEFIND_OPTIONS"],
		["absolute_outside", { outputDir: path.join(privateRoot, `outside-${pm}`) }, "PAGEFIND_OUTPUT_UNSAFE"],
		["site_dir", { outputDir: null }, "PAGEFIND_OUTPUT_UNSAFE"],
		["symlink_alias", { outputSubdir: "link" }, "PAGEFIND_OUTPUT_UNSAFE"],
		["unrelated_content", { outputSubdir: "occupied" }, "PAGEFIND_OUTPUT_UNSAFE"],
	];
	for (const [name, rawOptions] of containmentCases) {
		const caseSite = path.join(consumerDir, `dist-containment-${name}`);
		await writeSyntheticSite(caseSite, { eligible: [["index.html", "en", "SITEB1SENTINEL page"]], ignored: [] });
		const sentinelFile = path.join(caseSite, "index.html");
		const sentinelContent = await readFile(sentinelFile, "utf8");
		await writeFile(path.join(caseSite, "asset.txt"), "ASSET-SENTINEL", "utf8");
		const outsideDir = path.join(consumerDir, `outside-${name}`);
		if (name === "symlink_alias") {
			await mkdir(outsideDir, { recursive: true });
			await writeFile(path.join(outsideDir, "keep.txt"), "OUTSIDE-SENTINEL", "utf8");
			await symlink(outsideDir, path.join(caseSite, "link"));
		}
		if (name === "unrelated_content") {
			await mkdir(path.join(caseSite, "occupied"), { recursive: true });
			await writeFile(path.join(caseSite, "occupied", "keep.txt"), "OCCUPIED-SENTINEL", "utf8");
		}
		const options = name === "site_dir" ? { outputDir: caseSite } : rawOptions;
		const error = await hookError(consumerDir, caseSite, options);
		checkError(pm, `containment.${name}.rejected`, error, containmentCases.find(([n]) => n === name)[2]);
		checkTrue(pm, `containment.${name}.site_sentinel_intact`, (await fileContent(sentinelFile)) === sentinelContent);
		checkTrue(pm, `containment.${name}.asset_intact`, existsSync(path.join(caseSite, "asset.txt")));
		if (name === "symlink_alias") {
			checkTrue(pm, "containment.symlink_alias.outside_intact", existsSync(path.join(outsideDir, "keep.txt")));
			checkTrue(
				pm,
				"containment.symlink_alias.outside_no_index",
				!existsSync(path.join(outsideDir, "pagefind-entry.json")),
			);
		}
		if (name === "unrelated_content") {
			checkTrue(pm, "containment.unrelated_content.keep_intact", existsSync(path.join(caseSite, "occupied", "keep.txt")));
		}
		if (name === "absolute_outside") {
			checkTrue(pm, "containment.absolute_outside.not_created", !existsSync(path.join(privateRoot, `outside-${pm}`)));
		}
	}

	const bundleAssetSite = path.join(consumerDir, "dist-bundle-extra-asset");
	await writeSyntheticSite(bundleAssetSite, { eligible: [["index.html", "en", "BUNDLEASSET page"]], ignored: [] });
	await invokeHook(consumerDir, bundleAssetSite);
	const bundleOutput = path.join(bundleAssetSite, "_pagefind");
	const extraAsset = path.join(bundleOutput, "extra-asset.dat");
	await writeFile(extraAsset, "EXTRA-SENTINEL", "utf8");
	const bundleDigestWithExtra = await digestTree(bundleOutput);
	const bundleSentinel = await readFile(path.join(bundleAssetSite, "index.html"), "utf8");
	const bundleAssetError = await hookError(consumerDir, bundleAssetSite);
	checkError(pm, "containment.existing_bundle_extra_asset.rejected", bundleAssetError, "PAGEFIND_OUTPUT_UNSAFE");
	checkTrue(
		pm,
		"containment.existing_bundle_extra_asset.index_unchanged",
		JSON.stringify(await digestTree(bundleOutput)) === JSON.stringify(bundleDigestWithExtra),
	);
	checkTrue(pm, "containment.existing_bundle_extra_asset.extra_preserved", (await fileContent(extraAsset)) === "EXTRA-SENTINEL");
	checkTrue(pm, "containment.existing_bundle_extra_asset.site_sentinel_intact", (await readFile(path.join(bundleAssetSite, "index.html"), "utf8")) === bundleSentinel);
	checkTrue(pm, "containment.existing_bundle_extra_asset.no_scratch", (await scratchEntries(bundleAssetSite)).length === 0, (await scratchEntries(bundleAssetSite)).join(","));

	const fakeBundleSite = path.join(consumerDir, "dist-fake-bundle");
	await writeSyntheticSite(fakeBundleSite, { eligible: [["index.html", "en", "FAKEBUNDLE page"]], ignored: [] });
	const fakeOutput = path.join(fakeBundleSite, "_pagefind");
	await mkdir(fakeOutput, { recursive: true });
	await writeFile(
		path.join(fakeOutput, "pagefind-entry.json"),
		`${JSON.stringify({ version: "1.6.0", languages: { en: { page_count: 1 } } }, null, 2)}\n`,
		"utf8",
	);
	await writeFile(path.join(fakeOutput, "orphan-only.dat"), "ORPHAN-SENTINEL", "utf8");
	checkError(pm, "containment.fake_bundle_with_orphan.rejected", await hookError(consumerDir, fakeBundleSite), "PAGEFIND_OUTPUT_UNSAFE");
	checkTrue(pm, "containment.fake_bundle_with_orphan.orphan_preserved", (await fileContent(path.join(fakeOutput, "orphan-only.dat"))) === "ORPHAN-SENTINEL");

	// Ancestor containment is last: a defective hook would delete the consumer
	// project, so no later assertion should depend on it.
	const ancestorSite = path.join(consumerDir, "dist-containment-ancestor");
	await writeSyntheticSite(ancestorSite, { eligible: [["index.html", "en", "ANCESTORSENTINEL page"]], ignored: [] });
	const ancestorError = await hookError(consumerDir, ancestorSite, { outputDir: consumerDir });
	checkError(pm, "containment.ancestor.rejected", ancestorError, "PAGEFIND_OUTPUT_UNSAFE");

	return { consumerDir, digest: firstDigest };
}

// --- main -------------------------------------------------------------------

const privateRoot = await mkdtemp(path.join(tmpdir(), "suntory-pagefind-w1-"));
const digests = [];
const suiteErrors = [];
try {
	for (const pm of packageManagers) {
		try {
			const { digest } = await runSuiteForPackageManager(pm, privateRoot);
			for (const entry of digest) digests.push({ pm, ...entry });
		} catch (error) {
			suiteErrors.push({ pm, code: error?.code ?? "ERROR", message: error?.message ?? String(error) });
			record(pm, "suite.completed", "no exception", `${error?.code ?? "ERROR"}: ${error?.message ?? error}`, false);
		}
	}
} finally {
	if (!keepTemp) await rm(privateRoot, { recursive: true, force: true });
	else console.error(`KEEP_TEMP ${privateRoot}`);
}

// Deterministic TSV: package manager, assertion, expected, actual, status.
const header = ["pm", "case", "expected", "actual", "status"];
const tsv = [header.join("\t"), ...rows.map((row) => header.map((key) => row[key]).join("\t"))].join("\n") + "\n";
process.stdout.write(tsv);

const failed = rows.filter((row) => row.status === "FAIL");
if (evidenceDir) {
	await mkdir(evidenceDir, { recursive: true });
	const digestTsv = ["pm\tfile\tsha256", ...digests.map((entry) => `${entry.pm}\t${entry.file}\t${entry.sha256}`)].join("\n") + "\n";
	await writeFile(path.join(evidenceDir, "pagefind-selftest.tsv"), tsv, "utf8");
	await writeFile(path.join(evidenceDir, "pagefind-index-digests.tsv"), digestTsv, "utf8");
	const sums = [
		`${createHash("sha256").update(tsv).digest("hex")}  pagefind-selftest.tsv`,
		`${createHash("sha256").update(digestTsv).digest("hex")}  pagefind-index-digests.tsv`,
	].join("\n");
	await writeFile(path.join(evidenceDir, "SHA256SUMS"), `${sums}\n`, "utf8");
}

if (suiteErrors.length > 0) {
	for (const error of suiteErrors) console.error(`SUITE_ERROR ${error.pm} ${error.code} ${error.message}`);
}
if (failed.length > 0) {
	console.error(`FAIL ${failed.length} of ${rows.length} assertions`);
	process.exit(1);
}
console.error(`PASS ${rows.length} assertions across ${packageManagers.join(",")}`);
