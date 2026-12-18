// WP-L5-DEP-COMPAT — strict consumer installs and MDX render assertions.

import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
	installThemeTarball,
	runConsumerBuild,
	runWithRegistry,
	scaffoldConsumerSite,
} from "./consumer-contract.mjs";

const MODULE_ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const FIXTURE_ROOT = join(MODULE_ROOT, "scripts/fixtures/wp-l5-dep-compat");

export function installThemeTarballStrict(
	siteRoot,
	tarballPath,
	packageManager,
) {
	const pkgPath = join(siteRoot, "package.json");
	const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
	delete pkg.dependencies?.["suntory-theme"];
	writeFileSync(pkgPath, `${JSON.stringify(pkg, null, "\t")}\n`);
	const spec = tarballPath.startsWith("file:")
		? tarballPath
		: `file:${tarballPath}`;
	if (packageManager === "npm") {
		runWithRegistry(
			"npm",
			[
				"install",
				"--no-fund",
				"--no-audit",
				"--strict-peer-deps",
				spec.replace(/^file:/, ""),
			],
			siteRoot,
		);
		return;
	}
	if (packageManager === "pnpm") {
		runWithRegistry(
			"pnpm",
			["add", "--strict-peer-dependencies", spec],
			siteRoot,
		);
		return;
	}
	throw new Error(`unsupported package manager: ${packageManager}`);
}

export function seedMdxFixture(siteRoot) {
	const pagesDir = join(siteRoot, "src", "pages");
	const fixtureDir = join(pagesDir, "dep-compat-fixture");
	mkdirSync(fixtureDir, { recursive: true });
	for (const name of ["index.mdx", "ProbePanel.astro"]) {
		copyFileSync(join(FIXTURE_ROOT, name), join(fixtureDir, name));
	}
}

export function assertMdxFixtureRendered(distRoot) {
	const htmlPath = join(distRoot, "dep-compat-fixture", "index.html");
	if (!existsSync(htmlPath)) {
		throw new Error(`missing MDX fixture output: ${htmlPath}`);
	}
	const html = readFileSync(htmlPath, "utf8");
	if (!html.includes("Probe 2026")) {
		throw new Error("MDX frontmatter export not rendered");
	}
	if (!html.includes('data-dep-compat-mdx-component="from-component"')) {
		throw new Error("MDX component not rendered");
	}
	if (!html.includes("fenced-code-block")) {
		throw new Error("MDX fenced code block not rendered");
	}
}

export function finalizeConsumerBuildRecord(record) {
	if (record.blocked) {
		throw new Error("BLOCKED_CAPACITY");
	}
	if (record.status !== 0 || record.signal || record.error) {
		const detail = [
			record.signal ? `signal ${record.signal}` : null,
			record.error,
			record.status != null ? `exit ${record.status}` : null,
		]
			.filter(Boolean)
			.join(", ");
		const failure = new Error(
			detail ? `consumer build failed (${detail})` : "consumer build failed",
		);
		failure.retryable = isRetryableConsumerBuildFailure(failure, record);
		throw failure;
	}
	return record;
}

export function isRetryableConsumerBuildFailure(error, record) {
	const parts = [
		String(error?.message ?? error ?? ""),
		record?.stderr ?? "",
		record?.stdout ?? "",
	];
	return parts.some(
		(text) =>
			text.includes("CannotFetchFontFile") || text.includes("fetch failed"),
	);
}

export function runConsumerBuildWithRetry(
	siteRoot,
	baseUrl = "/",
	packageManager = "npm",
	attempts = 4,
) {
	let lastError;
	for (let attempt = 1; attempt <= attempts; attempt += 1) {
		try {
			const record = runConsumerBuild(siteRoot, baseUrl, packageManager);
			return finalizeConsumerBuildRecord(record);
		} catch (error) {
			if (error?.message === "BLOCKED_CAPACITY") {
				throw error;
			}
			lastError = error;
			const retryable = error?.retryable === true;
			if (!retryable || attempt === attempts) {
				throw error;
			}
		}
	}
	throw lastError;
}

export function runStrictConsumerScenario({
	siteRoot,
	tarballPath,
	packageManager,
	baseUrl = "/",
}) {
	scaffoldConsumerSite(siteRoot);
	seedMdxFixture(siteRoot);
	installThemeTarballStrict(siteRoot, tarballPath, packageManager);
	runConsumerBuildWithRetry(siteRoot, baseUrl, packageManager);
	assertMdxFixtureRendered(join(siteRoot, "dist"));
}

/** Non-strict path retained for tests that expect failure. */
export { installThemeTarball, runConsumerBuild, scaffoldConsumerSite };
