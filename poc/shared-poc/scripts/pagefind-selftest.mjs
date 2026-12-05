#!/usr/bin/env node
// W1 self-test for B2-W1-PAGEFIND (RC-02 multilingual/CJK Pagefind index hook).
//
// The test installs the declared Pagefind test dependency into isolated temporary
// npm and pnpm consumer directories (no lifecycle scripts), runs the module's
// real astro:build:done hook over synthetic static output, then loads the
// generated Pagefind bundle in Node and issues real queries.
//
// It proves, per package manager:
//   - the hook writes a Pagefind bundle under the build output;
//   - English, Chinese and Japanese tokens are indexed and queryable;
//   - pages carrying data-pagefind-ignore (private/draft/noindex/unlisted
//     representatives) produce zero hits and never appear in public results;
//   - identical input produces byte-identical index output;
//   - a consumer without Pagefind fails closed (non-zero, no silent empty index);
//   - an empty site fails closed instead of shipping an empty index.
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
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MODULE_PATH = path.resolve(HERE, "../theme/src/search-pagefind.js");
const PAGEFIND_VERSION = "1.6.0";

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

// [relative HTML path, <html lang>, visible text, ignored?]
const SITE_PAGES = [
	["index.html", "en", "HomePage public alpha apples", false],
	["en/index.html", "en", "English apples harvest", false],
	["zh/index.html", "zh", "中文 苹果 橙子", false],
	["ja/index.html", "ja", "日本語 りんご オレンジ", false],
	["control/index.html", "en", "CONTROLTOKEN control page", false],
	["private/index.html", "en", "SENTINEL_PRIVATE private body", true],
	["draft/index.html", "en", "SENTINEL_DRAFT draft body", true],
	["noindex/index.html", "en", "SENTINEL_NOINDEX noindex body", true],
	["unlisted/index.html", "en", "SENTINEL_UNLISTED unlisted body", true],
];

const HIDDEN_PREFIXES = ["/private", "/draft", "/noindex", "/unlisted"];

async function writeSyntheticSite(distDir, pages = SITE_PAGES) {
	for (const [relative, lang, text, ignored] of pages) {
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

async function makeConsumerRoot(privateRoot, pm) {
	const dir = await mkdtemp(path.join(privateRoot, `${pm}-consumer-`));
	await writeFile(
		path.join(dir, "package.json"),
		`${JSON.stringify({ name: `pagefind-w1-${pm}-consumer`, private: true, type: "module" }, null, 2)}\n`,
		"utf8",
	);
	return dir;
}

const silentLogger = { info() {}, warn() {}, error() {} };

async function invokeHook(consumerDir, siteDir) {
	const integration = pagefindIntegration({});
	await integration.hooks["astro:config:done"]({
		config: { root: pathToFileURL(`${consumerDir}${path.sep}`) },
	});
	await integration.hooks["astro:build:done"]({
		dir: pathToFileURL(`${siteDir}${path.sep}`),
		logger: silentLogger,
	});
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

async function runSuiteForPackageManager(pm, privateRoot) {
	const consumerDir = await makeConsumerRoot(privateRoot, pm);
	const siteDir = path.join(consumerDir, "dist");

	const install = runPackageManager(pm, consumerDir);
	checkTrue(pm, "install.succeeded", install.ok, install.ok ? "" : `exit ${install.status}`);

	const installedManifest = path.join(consumerDir, "node_modules", "pagefind", "package.json");
	checkTrue(pm, "install.declared_dependency_present", existsSync(installedManifest));
	if (existsSync(installedManifest)) {
		const manifest = JSON.parse(await readFile(installedManifest, "utf8"));
		check(pm, "install.version", manifest.version, PAGEFIND_VERSION);
		checkTrue(pm, "install.no_postinstall_script", !manifest.scripts?.postinstall);
	}

	await writeSyntheticSite(siteDir);
	const outputDir = path.join(siteDir, "_pagefind");

	await invokeHook(consumerDir, siteDir);
	checkTrue(pm, "hook.output_entry_present", existsSync(path.join(outputDir, "pagefind-entry.json")));
	const firstDigest = await digestTree(outputDir);

	// Determinism: rerun the hook over the same input, including the previously
	// written bundle, and require byte-identical output.
	await invokeHook(consumerDir, siteDir);
	const secondDigest = await digestTree(outputDir);
	checkTrue(pm, "index.deterministic", JSON.stringify(firstDigest) === JSON.stringify(secondDigest));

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

	// Fail closed: consumer without Pagefind must not produce an index.
	const missingConsumer = await makeConsumerRoot(privateRoot, `${pm}-missing`);
	const missingSite = path.join(missingConsumer, "dist");
	await writeSyntheticSite(missingSite);
	let missingError = null;
	try {
		await invokeHook(missingConsumer, missingSite);
	} catch (error) {
		missingError = error;
	}
	check(pm, "failclosed.missing_pagefind.code", missingError?.code ?? "NO_ERROR", "PAGEFIND_MISSING");
	checkTrue(pm, "failclosed.missing_pagefind.no_output", !existsSync(path.join(missingSite, "_pagefind")));

	// Fail closed: an empty site must not ship a silent empty index.
	const emptySite = path.join(consumerDir, "dist-empty");
	await mkdir(emptySite, { recursive: true });
	let emptyError = null;
	try {
		await invokeHook(consumerDir, emptySite);
	} catch (error) {
		emptyError = error;
	}
	check(pm, "failclosed.empty_site.code", emptyError?.code ?? "NO_ERROR", "PAGEFIND_EMPTY");
	checkTrue(pm, "failclosed.empty_site.no_output", !existsSync(path.join(emptySite, "_pagefind")));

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
