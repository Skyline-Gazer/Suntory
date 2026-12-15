import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
	appendFileSync,
	cpSync,
	globSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { after, test } from "node:test";

const root = resolve(import.meta.dirname, "..");
const scratch = mkdtempSync(join(tmpdir(), "r7-"));
after(() => rmSync(scratch, { recursive: true, force: true }));
const consumer = join(scratch, "consumer");
const read = (path) => readFileSync(path, "utf8");
const names = ["llms.txt", "llms-full.txt"];
const routes = [...names, "posts/[...slug].md"];

test("R7.1 all exports use the same post selection function", () => {
	for (const route of routes) {
		const source = read(join(root, "src/pages", `${route}.ts`));
		assert.ok(
			source.includes("getExportPosts("),
			`${route} bypasses getExportPosts`,
		);
		assert.doesNotMatch(source, /\.data\.(?:draft|private|unlisted|noindex)/);
	}
});

// Extract only the packed theme. Reuse the locked third-party dependency graph
// so this test needs neither a registry nor another package manager install.
const archive = join(
	scratch,
	execFileSync("npm", ["pack", "--silent", "--pack-destination", scratch], {
		cwd: root,
		encoding: "utf8",
	})
		.trim()
		.split("\n")
		.at(-1),
);
const members = execFileSync("tar", ["tf", archive], {
	encoding: "utf8",
}).split("\n");
test("R7.6 npm pack contains root, locale and mirror routes", () => {
	for (const route of [...routes, ...names.map((name) => `[locale]/${name}`)]) {
		const path = `package/src/pages/${route}.ts`;
		assert.ok(members.includes(path), path);
	}
});
cpSync(join(root, "starter"), consumer, {
	recursive: true,
	filter: (path) =>
		!["node_modules", ".astro", "dist"].includes(basename(path)),
});
const modules = join(consumer, "node_modules");
const theme = join(modules, "suntory-theme");
mkdirSync(theme, { recursive: true });
execFileSync("tar", ["xf", archive, "--strip-components=1", "-C", theme]);
const manifest = JSON.parse(read(join(theme, "package.json")));
for (const dep of Object.keys({
	...manifest.dependencies,
	...manifest.peerDependencies,
})) {
	mkdirSync(dirname(join(modules, dep)), { recursive: true });
	symlinkSync(join(root, "node_modules", dep), join(modules, dep), "dir");
}
test("R7.1 packed schema rejects legacy private posts before publication", async () => {
	const { suntoryCollections } = await import(
		join(theme, "dist/collections/index.js")
	);
	const schema = suntoryCollections().posts.schema;
	const post = {
		id: "control",
		title: "Control",
		published: new Date("2024-01-01"),
	};
	assert.ok(schema.safeParse(post).success);
	const result = schema.safeParse({ ...post, private: true });
	assert.equal(result.success, false);
	assert.match(result.error.message, /Legacy field .*private.* was removed/);
});

function post(id, extra) {
	writeFileSync(
		join(consumer, "content/posts", `${id}.md`),
		`---
title: ${id}
id: ${id}
published: 2024-01-01
${extra}
---
Body of ${id}
`,
	);
}
const hidden = ["unlisted", "draft", "noindex"];
for (const flag of hidden) post(`hidden-${flag}`, `${flag}: true`);
post("article", "slug: article.md");
function build(base) {
	rmSync(join(consumer, "dist"), { recursive: true, force: true });
	execFileSync(join(root, "node_modules/.bin/astro"), ["build", "--force"], {
		cwd: consumer,
		env: { ...process.env, BASE_URL: base },
		stdio: ["ignore", "ignore", "inherit"],
	});
	const dist = join(consumer, "dist");
	return new Map(
		globSync(["**/llms*.txt", "posts/**/*.md", "**/posts/**/index.html"], {
			cwd: dist,
		}).map((path) => [path, read(join(dist, path))]),
	);
}
const single = build("/");
test("R7.2 hidden articles never enter either text export or any mirror, direct HTML remains", () => {
	for (const flag of hidden) {
		const slug = `hidden-${flag}`;
		assert.equal(
			single.has(`posts/${slug}/index.html`),
			flag !== "draft",
			slug,
		);
		for (const [file, text] of single) {
			if (file.endsWith(".html")) continue;
			assert.ok(
				!file.includes(slug) && !text.includes(slug),
				`${slug} leaked into ${file}`,
			);
		}
	}
});
test("R7.3 single locale exports are byte-identical to populated root exports", () => {
	for (const name of names) {
		assert.match(single.get(name), /posts\/hello\//);
		assert.equal(single.get(`en/${name}`), single.get(name), `en/${name}`);
	}
});

appendFileSync(join(consumer, "suntory.config.yaml"), "\n    - ja\n");
post("japanese", "lang: ja");
const first = build("/blog/");
const second = build("/blog/");
for (const name of names)
	test(`R7.3 + R7.6 packed consumer splits ${name} by language`, () => {
		for (const [prefix, slugs] of [
			["", ["article", "hello"]],
			["en/", ["article", "hello"]],
			["ja/", ["japanese"]],
		]) {
			const output = first.get(prefix + name);
			assert.ok(output, prefix + name);
			assert.deepEqual(
				[...output.matchAll(/\/posts\/([^/]+)\//g)].map((m) => m[1]).sort(),
				slugs,
				prefix + name,
			);
			assert.doesNotMatch(output, /hidden-/);
			if (name === "llms-full.txt") {
				for (const id of ["article", "hello", "japanese"]) {
					assert.equal(
						output.includes(id === "hello" ? "Welcome." : `Body of ${id}`),
						slugs.includes(id),
						`${prefix + name} ${id}`,
					);
				}
			}
		}
	});
function checkUrl(href, base) {
	const url = new URL(href, "https://example.test");
	assert.equal(url.origin, "https://example.test");
	assert.ok(
		url.pathname.startsWith(base) && !url.pathname.startsWith("/blog/blog/"),
		`wrong base ${href}`,
	);
}
for (const [base, output] of [
	["/", single],
	["/blog/", first],
]) {
	test(`R7.4 canonical HTML targets and exactly one base prefix at ${base}`, () => {
		for (const [file, text] of output) {
			if (file.endsWith(".html")) continue;
			for (const [href] of text.matchAll(/https:\/\/[^\s)]+/g))
				checkUrl(href, base);
		}
		for (const slug of base === "/"
			? ["hello", "article"]
			: ["hello", "article", "japanese"]) {
			const prefix = slug === "japanese" ? "ja/" : "";
			const target = `${base}${prefix}posts/${slug}/`;
			assert.ok(output.has(`${prefix}posts/${slug}/index.html`));
			assert.ok(
				output
					.get(`${prefix}llms.txt`)
					.includes(`(https://example.test${target})`),
				target,
			);
			assert.ok(
				output
					.get(`${prefix}llms-full.txt`)
					.includes(`Source: https://example.test${target}\n`),
				target,
			);
			if (slug !== "japanese") {
				assert.ok(
					output.get(`posts/${slug}.md`).includes(`source: ${target}\n`),
					target,
				);
			}
		}
	});
}
test("R7.4 negative control detects a doubled prefix", () => {
	assert.throws(
		() => checkUrl("https://example.test/blog/blog/posts/hello/", "/blog/"),
		/wrong base/,
	);
});
test("R7.5 consecutive builds emit the same complete set and bytes", () => {
	const files = [
		"posts/article.md",
		"posts/hello.md",
		...["", "en/", "ja/"].flatMap((prefix) =>
			names.map((name) => prefix + name),
		),
	].sort();
	for (const output of [first, second]) {
		assert.deepEqual(
			[...output.keys()].filter((file) => !file.endsWith(".html")).sort(),
			files,
		);
	}
	for (const file of files)
		assert.equal(first.get(file), second.get(file), file);
});
