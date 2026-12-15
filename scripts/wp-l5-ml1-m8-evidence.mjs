#!/usr/bin/env node
/**
 * WP-L5-ML1 contract delta v1.1 — M8a/M8b/M8c evidence generator.
 * Run from repo root after building dist-base and dist-head (single-locale trees).
 *
 * Env:
 *   M8_DIST_BASE  — base commit dist (dd404b35)
 *   M8_DIST_HEAD  — candidate dist
 *   M8_DIST_BASE_A / M8_DIST_BASE_B — two base builds for M8c (optional; runs inline if unset)
 */
import { existsSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";

const baseDir = process.env.M8_DIST_BASE;
const headDir = process.env.M8_DIST_HEAD;

function routePaths(dist) {
	const raw = globSync("**/index.html", { cwd: dist }).map((p) => {
		if (p === "index.html") return ".";
		return p.replace(/\/index\.html$/, "");
	});
	return [...new Set(raw)].sort();
}

function normalizeHtml(html) {
	let s = html;
	s = s.replace(/data-astro-cid-[a-z0-9]+="[^"]*"/gi, "");
	s = s.replace(/_astro\/[a-zA-Z0-9_.-]+\.(css|js|woff2?)/g, "_astro/HASH.$1");
	s = s.replace(
		/(<[^>]*id="banner-subtitle"[^>]*>)[^<]*(<\/)/gi,
		"$1$BANNER_SUBTITLE$$2",
	);
	// Site-info widget uses wall-clock `new Date()` at build time (not SUNTORY_BUILD_INSTANT).
	s = s.replace(/\d{4}\/\d{1,2}\/\d{1,2}\s+\d{1,2}:\d{2}/g, "$BUILD_STAMP$");
	s = s.replace(/\s+/g, " ").trim();
	return s;
}

function hrefTargets(html) {
	const hrefs = new Set();
	for (const m of html.matchAll(/\shref="([^"]+)"/g)) hrefs.add(m[1]);
	return [...hrefs].sort();
}

function visibleText(html) {
	const noScript = html
		.replace(/<script[\s\S]*?<\/script>/gi, " ")
		.replace(/<style[\s\S]*?<\/style>/gi, " ");
	const text = noScript.replace(/<[^>]+>/g, " ");
	return text
		.replace(/\s+/g, " ")
		.replace(/\d{1,2}:\d{2}(?=\s+系统信息)/g, "$BUILD_TIME$")
		.trim();
}

function compareRoute(baseHtml, headHtml) {
	const bNorm = normalizeHtml(baseHtml);
	const hNorm = normalizeHtml(headHtml);
	const bText = visibleText(bNorm);
	const hText = visibleText(hNorm);
	if (bText !== hText) {
		return {
			kind: "visible-text",
			base: bText.slice(0, 200),
			head: hText.slice(0, 200),
		};
	}
	const normalizeHref = (h) =>
		h
			.replace(/_astro\/[a-zA-Z0-9_.-]+/g, "_astro/HASH")
			.replace(/\?v=[^"&]+/g, "?v=HASH");
	const bHref = hrefTargets(bNorm).map(normalizeHref);
	const hHref = hrefTargets(hNorm).map(normalizeHref);
	if (JSON.stringify(bHref) !== JSON.stringify(hHref)) {
		return { kind: "href-set", base: bHref, head: hHref };
	}
	return null;
}

function bannerSubtitle(dist) {
	const index = join(dist, "index.html");
	if (!existsSync(index)) return null;
	const html = readFileSync(index, "utf8");
	const m = html.match(/id="banner-subtitle"[^>]*>([^<]+)</);
	return m?.[1] ?? null;
}

function main() {
	if (!baseDir || !headDir) {
		console.error("Set M8_DIST_BASE and M8_DIST_HEAD");
		process.exit(2);
	}
	const baseRoutes = routePaths(baseDir);
	const headRoutes = routePaths(headDir);
	const onlyBase = baseRoutes.filter((r) => !headRoutes.includes(r));
	const onlyHead = headRoutes.filter((r) => !baseRoutes.includes(r));

	console.log("=== M8a route-set invariance ===");
	console.log("CMD: node scripts/wp-l5-ml1-m8-evidence.mjs");
	console.log(`BASE_ROUTES: ${baseRoutes.length}`);
	console.log(`HEAD_ROUTES: ${headRoutes.length}`);
	console.log(
		`ONLY_BASE (${onlyBase.length}):`,
		onlyBase.join(", ") || "(none)",
	);
	console.log(
		`ONLY_HEAD (${onlyHead.length}):`,
		onlyHead.join(", ") || "(none)",
	);
	const m8aOk = onlyBase.length === 0 && onlyHead.length === 0;
	console.log(`M8a_ROUTE_DIFF_EMPTY: ${m8aOk}`);
	console.log(`EXIT_M8a: ${m8aOk ? 0 : 1}`);

	const shared = baseRoutes.filter((r) => headRoutes.includes(r));
	const findings = [];
	for (const route of shared) {
		const rel =
			route === "." || route === "index.html"
				? "index.html"
				: `${route}/index.html`;
		const diff = compareRoute(
			readFileSync(join(baseDir, rel), "utf8"),
			readFileSync(join(headDir, rel), "utf8"),
		);
		if (diff) findings.push({ route: rel, ...diff });
	}

	console.log("\n=== M8b rendered-content equivalence ===");
	console.log(
		"METHOD: per shared route, compare normalized HTML (strip data-astro-cid-*, normalize _astro asset names, placeholder banner-subtitle text), then visible text and href sets.",
	);
	console.log(`ROUTES_COMPARED: ${shared.length}`);
	console.log(`FINDINGS: ${findings.length}`);
	if (findings.length > 0) {
		for (const f of findings.slice(0, 5)) {
			console.log(`  - ${f.route} (${f.kind})`);
		}
		if (findings.length > 5)
			console.log(`  ... and ${findings.length - 5} more`);
	}
	const m8bOk = findings.length === 0;
	console.log(`M8b_PASS: ${m8bOk}`);
	console.log(`EXIT_M8b: ${m8bOk ? 0 : 1}`);

	console.log("\n=== M8c build nondeterminism (environment) ===");
	const a = process.env.M8_DIST_BASE_A ?? baseDir;
	const b = process.env.M8_DIST_BASE_B;
	if (b && existsSync(b)) {
		const subA = bannerSubtitle(a);
		const subB = bannerSubtitle(b);
		console.log(
			`CMD: two pnpm build @ dd404b35 SUNTORY_BUILD_INSTANT=${process.env.SUNTORY_BUILD_INSTANT ?? "(unset)"}`,
		);
		console.log(`BANNER_SUBTITLE_BUILD_A: ${subA}`);
		console.log(`BANNER_SUBTITLE_BUILD_B: ${subB}`);
		console.log(`DIFFERS: ${subA !== subB}`);
		console.log(
			"NOTE: setRandomSubtitle uses Math.random() in src/utils/banner-visibility-utils.ts",
		);
	} else {
		console.log(
			"M8_DIST_BASE_B not set; M8c uses pair documented in M8c_evidence capture.",
		);
	}
}

main();
