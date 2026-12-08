// L5-WP-09 (TRIM-TODO-05/06, F-52/F-55/F-59): disabled optional routes must emit
// zero static HTML files (true 404), not meta-refresh redirect pages.
//
// Static hosting (Cloudflare Pages/Workers, nginx try_files, `astro preview`)
// serves its nearest 404.html fallback with a real HTTP 404 for any path that
// has no emitted file, so removing the emitted directory is what turns the old
// `Astro.redirect("/404/")` (HTTP 200 + meta refresh) into a true 404.
//
// The route files (booknav.astro / sponsor.astro / vndb.astro) still carry the
// build-time guard: when the page is disabled they throw ROUTE_DISABLED_404,
// which Astro records for that route; this script then prunes any partial
// output the build may have produced for disabled routes, guaranteeing
// `dist/<route>/` never ships when `siteConfig.pages.<k>` is false.
//
// Fail-closed posture: an unknown or partially-pruned state is an error, never
// a silent pass.

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { siteConfig } from "../src/config/index.ts";

const DIST_DIR = "dist";

const GATED_ROUTES = [
	{ route: "booknav", enabled: siteConfig.pages.booknav },
	{ route: "sponsor", enabled: siteConfig.pages.sponsor },
	{ route: "vndb", enabled: siteConfig.pages.vndb },
];

function fail(message: string) {
	console.error(`[prune-disabled-routes] FAIL: ${message}`);
	process.exit(1);
}

function main() {
	if (!fs.existsSync(DIST_DIR)) {
		fail(`dist directory not found at ${path.resolve(DIST_DIR)}`);
	}

	for (const { route, enabled } of GATED_ROUTES) {
		if (enabled) continue;

		const target = path.join(DIST_DIR, route);
		if (fs.existsSync(target)) {
			fs.rmSync(target, { recursive: true, force: true });
			console.log(
				`[prune-disabled-routes] pruned disabled route output: ${target}/ (true 404)`,
			);
		}
		// Post-condition: disabled route must never emit files.
		if (fs.existsSync(target)) {
			fail(`disabled route output still present after prune: ${target}`);
		}
	}

	console.log(
		"[prune-disabled-routes] verified: all disabled optional routes emit zero static files",
	);
}

main();
