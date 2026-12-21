import assert from "node:assert/strict";
import {
	existsSync,
	readdirSync,
	readFileSync,
	rmSync,
	unlinkSync,
} from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parsePostsFrontmatter } from "../src/collections.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function astroFrontmatterHelperUrl() {
	const store = join(root, "node_modules/.pnpm");
	const dir = readdirSync(store).find((name) =>
		name.startsWith("@astrojs+internal-helpers@"),
	);
	if (!dir) throw new Error("missing @astrojs/internal-helpers in pnpm store");
	return pathToFileURL(
		join(
			store,
			dir,
			"node_modules/@astrojs/internal-helpers/dist/frontmatter.js",
		),
	).href;
}

const { parseFrontmatter } = await import(astroFrontmatterHelperUrl());

const starter = join(root, "starter");
const scaffoldName = "starter-new-post-test-scaffold";
const scaffoldPath = join(starter, "content/posts", `${scaffoldName}.md`);

test("starter new-post module matches theme run module (safe-path import only)", () => {
	const themeRun = readFileSync(
		join(root, "scripts/lib/new-post-run.mjs"),
		"utf8",
	);
	const starterRun = readFileSync(
		join(starter, "scripts/lib/new-post-run.mjs"),
		"utf8",
	);
	assert.equal(
		themeRun.replace('from "./safe-path.ts"', 'from "./safe-path.mjs"'),
		starterRun,
	);
});

test("starter npm run new-post creates content/posts scaffold", async () => {
	if (existsSync(scaffoldPath)) rmSync(scaffoldPath);
	const prevCwd = process.cwd();
	const { runNewPostFromArgv } = await import(
		pathToFileURL(join(starter, "scripts/lib/new-post-run.mjs")).href
	);
	process.chdir(starter);
	try {
		runNewPostFromArgv({
			postsRelDir: "./content/posts/",
			postsLabel: "content/posts",
			argv: [scaffoldName],
			usageCommand: "npm run new-post -- <name>",
		});
	} finally {
		process.chdir(prevCwd);
	}
	assert.ok(existsSync(scaffoldPath));
	const body = readFileSync(scaffoldPath, "utf8");
	assert.match(body, /^---\ntitle: "starter-new-post-test-scaffold"/);
	assert.match(body, /\nid: /);
	assert.match(body, /\nslug: /);
	assert.match(
		body,
		/^published: \d{4}-\d{2}-\d{2}T00:00:00\.000Z$/m,
		"published must be an unquoted UTC ISO timestamp for Astro content collections",
	);
	const { frontmatter } = parseFrontmatter(body);
	const parsed = parsePostsFrontmatter(frontmatter);
	assert.ok(parsed.published instanceof Date);
	unlinkSync(scaffoldPath);
});

test("starter new-post rejects literal -- (pnpm forwards npm-style separator)", async () => {
	const dashPath = join(starter, "content/posts", "--.md");
	if (existsSync(dashPath)) rmSync(dashPath);
	const prevCwd = process.cwd();
	const { runNewPostFromArgv } = await import(
		pathToFileURL(join(starter, "scripts/lib/new-post-run.mjs")).href
	);
	process.chdir(starter);
	const origExit = process.exit;
	let exitCode;
	process.exit = (code) => {
		exitCode = code;
		throw new Error("process.exit");
	};
	try {
		assert.throws(
			() =>
				runNewPostFromArgv({
					postsRelDir: "./content/posts/",
					postsLabel: "content/posts",
					argv: ["--"],
					usageCommand: "pnpm new-post <name>",
				}),
			/err|process\.exit/,
		);
		assert.equal(exitCode, 1);
		assert.equal(existsSync(dashPath), false);
	} finally {
		process.exit = origExit;
		process.chdir(prevCwd);
	}
});
