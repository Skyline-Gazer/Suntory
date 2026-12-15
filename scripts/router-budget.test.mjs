/**
 * L5-WP-11B router budget gate (ICR-OD-10 = D, F-29).
 *
 * Enforces the frozen `Performance_Budget = B` router invariants after the Swup
 * retirement cutover:
 *   1. 0 B router JS — zero `@swup/*` dependencies, zero swup integration in
 *      `astro.config.mjs`, and zero swup/router module imports in the built
 *      `dist/_astro/*.js` bundles.
 *   2. `<= 1.0 KB` gz router CSS delta — the CSS `@view-transition` router block
 *      added in `src/styles/transition.css` must gzip to `<= 1024` bytes.
 *   3. Pure MPA fallback — the router block must not require any client-side JS;
 *      browsers without cross-document view transitions simply do a full page load.
 *   4. `prefers-reduced-motion` opt-out — the router block must disable
 *      `@view-transition` navigation and view-transition animations when the user
 *      prefers reduced motion.
 *
 * Run: node --import tsx --test scripts/router-budget.test.mjs
 * The dist-based cases skip gracefully when `dist/` has not been built yet; CI
 * runs them after `pnpm build`.
 */
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { gzipSync } from "node:zlib";

const repoRoot = path.resolve(import.meta.dirname, "..");

/** Frozen ceiling: router CSS delta must stay at or below 1.0 KB gzipped. */
const ROUTER_CSS_BUDGET_GZ_BYTES = 1024;

const ROUTER_BLOCK_BEGIN = "/* @view-transition router css: begin";
const ROUTER_BLOCK_END = "/* @view-transition router css: end */";

/**
 * Module-specifier patterns that indicate a client-side router dependency.
 * Defensive `window.swup` feature checks in unretired components do NOT match
 * these patterns (they are inert without the module), so the scan proves that
 * no router library is imported by any shipped bundle.
 */
const ROUTER_JS_PATTERNS = [
	/@swup\//, // @swup/astro, @swup/* plugins
	/(["'])swup\1/, // bare "swup" module specifier
	/(["'])(swup|@swup\/[\w-]+)\.(m?js|mjs)\1/, // relative specifier to a swup module
];

function readRepoFile(relativePath) {
	return readFileSync(path.join(repoRoot, relativePath), "utf8");
}

function listDistFiles(rootDir, extensions, found = []) {
	for (const entry of readdirSync(rootDir, { withFileTypes: true })) {
		const fullPath = path.join(rootDir, entry.name);
		if (entry.isDirectory()) {
			listDistFiles(fullPath, extensions, found);
		} else if (extensions.some((ext) => entry.name.endsWith(ext))) {
			found.push(fullPath);
		}
	}
	return found;
}

test("package.json retires all @swup dependencies and the only-allow preinstall lock-in (#18)", () => {
	const pkg = JSON.parse(readRepoFile("package.json"));
	for (const section of [
		"dependencies",
		"devDependencies",
		"optionalDependencies",
		"peerDependencies",
	]) {
		const deps = pkg[section] ?? {};
		for (const name of Object.keys(deps)) {
			assert.ok(
				!/@swup\//.test(name) && name !== "swup",
				`${section} must not contain Swup dependency "${name}"`,
			);
		}
	}
	assert.equal(
		pkg.scripts?.preinstall,
		undefined,
		"the `npx only-allow pnpm` preinstall lock-in must be removed (#18)",
	);
});

test("astro.config.mjs registers no swup integration", () => {
	const config = readRepoFile("astro.config.mjs");
	assert.doesNotMatch(
		config,
		/@swup\/astro|from\s*["'][^"']*swup|import\s*\(\s*["'][^"']*swup/,
		"astro.config.mjs must not import or register the swup() integration",
	);
	assert.doesNotMatch(
		config,
		/\bswup\s*\(\s*\{/,
		"astro.config.mjs must not register a swup({...}) integration entry",
	);
});

test("Swup-only runtime hooks module src/utils/swup-transitions.ts is deleted", () => {
	assert.equal(
		existsSync(path.join(repoRoot, "src", "utils", "swup-transitions.ts")),
		false,
		"src/utils/swup-transitions.ts must be deleted (Swup retirement)",
	);
});

test("built dist ships 0 B router JS (no swup/router module imports in dist/_astro/*.js)", (t) => {
	const distDir = path.join(repoRoot, "dist");
	if (!existsSync(distDir)) {
		t.skip(
			"dist/ not built yet — run `pnpm build` first; CI runs this after build",
		);
		return;
	}
	const jsFiles = listDistFiles(distDir, [".js", ".mjs"]);
	assert.ok(jsFiles.length > 0, "dist must contain built JS bundles to scan");
	for (const file of jsFiles) {
		const source = readFileSync(file, "utf8");
		for (const pattern of ROUTER_JS_PATTERNS) {
			assert.doesNotMatch(
				source,
				pattern,
				`${path.relative(repoRoot, file)} must not import a swup/router module`,
			);
		}
	}
});

test("built dist CSS contains the @view-transition router rules", (t) => {
	const distDir = path.join(repoRoot, "dist");
	if (!existsSync(distDir)) {
		t.skip(
			"dist/ not built yet — run `pnpm build` first; CI runs this after build",
		);
		return;
	}
	const cssFiles = listDistFiles(distDir, [".css"]);
	assert.ok(cssFiles.length > 0, "dist must contain built CSS bundles to scan");
	const withRouterRule = cssFiles.filter((file) =>
		readFileSync(file, "utf8").includes("@view-transition"),
	);
	assert.ok(
		withRouterRule.length > 0,
		"at least one built CSS bundle must contain the @view-transition router rules",
	);
});

test("router CSS delta is <= 1.0 KB gzipped (ICR-OD-10=D budget)", () => {
	const transitionCss = readRepoFile(
		path.join("src", "styles", "transition.css"),
	);
	const begin = transitionCss.indexOf(ROUTER_BLOCK_BEGIN);
	const end = transitionCss.indexOf(ROUTER_BLOCK_END);
	assert.ok(
		begin !== -1 && end !== -1 && end > begin,
		() =>
			`src/styles/transition.css must contain the marked @view-transition router block (${ROUTER_BLOCK_BEGIN} ... ${ROUTER_BLOCK_END})`,
	);
	const routerBlock = transitionCss.slice(begin, end + ROUTER_BLOCK_END.length);
	const gzBytes = gzipSync(Buffer.from(routerBlock, "utf8")).length;
	assert.ok(
		gzBytes <= ROUTER_CSS_BUDGET_GZ_BYTES,
		`router CSS delta is ${gzBytes} B gzipped, budget is ${ROUTER_CSS_BUDGET_GZ_BYTES} B`,
	);
});

test("router CSS block enables cross-document view transitions with pure MPA fallback and prefers-reduced-motion opt-out", () => {
	const routerBlock = (() => {
		const transitionCss = readRepoFile(
			path.join("src", "styles", "transition.css"),
		);
		const begin = transitionCss.indexOf(ROUTER_BLOCK_BEGIN);
		const end = transitionCss.indexOf(ROUTER_BLOCK_END);
		if (begin === -1 || end === -1 || end <= begin) return "";
		return transitionCss.slice(begin, end + ROUTER_BLOCK_END.length);
	})();
	assert.ok(routerBlock.length > 0, "router block must exist");

	// Cross-document view transitions enabled (ICR-OD-10 = D).
	assert.match(
		routerBlock,
		/@view-transition\s*\{[^}]*navigation\s*:\s*auto/,
		"router block must enable @view-transition { navigation: auto }",
	);

	// Pure MPA fallback: no client-side JS involved anywhere in the block.
	assert.doesNotMatch(
		routerBlock,
		/window\.|document\.|<script|addEventListener|import\(/i,
		"router block must be pure CSS (0 B router JS); unsupported browsers fall back to a plain MPA page load",
	);

	// prefers-reduced-motion opt-out.
	const reducedMotionBlock = routerBlock.match(
		/@media\s*\(?\s*prefers-reduced-motion\s*:\s*reduce\s*\)?\s*\{([\s\S]*?)\n\}/,
	);
	assert.ok(
		reducedMotionBlock,
		"router block must contain a @media (prefers-reduced-motion: reduce) opt-out",
	);
	assert.match(
		reducedMotionBlock[1],
		/navigation\s*:\s*none/,
		"reduced-motion opt-out must disable @view-transition navigation",
	);
	assert.match(
		reducedMotionBlock[1],
		/animation\s*:\s*none/,
		"reduced-motion opt-out must disable ::view-transition animations",
	);
});
