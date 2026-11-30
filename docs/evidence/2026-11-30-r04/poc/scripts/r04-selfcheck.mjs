#!/usr/bin/env node
// R4 PoC self-check: exercises the AI-native authoring contract end to end with asserts.
import { execSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const run = (cmd, opts = {}) =>
	execSync(cmd, { encoding: "utf8", stdio: opts.pipe ? "pipe" : ["ignore", "pipe", "pipe"], ...opts });
const sha = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
let failures = 0;
const ok = (cond, label, detail = "") => {
	if (cond) console.log(`PASS ${label}`);
	else {
		failures++;
		console.log(`FAIL ${label}${detail ? ` — ${detail}` : ""}`);
	}
};

// 1. Native schema derivation
run("npx astro sync", { stdio: "pipe" });
const schemaPath = ".astro/collections/posts.schema.json";
ok(fs.existsSync(schemaPath), "astro sync generates .astro/collections/posts.schema.json");
const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
ok(schema.properties && schema.properties.title, "schema exposes contract properties");
ok(schema.additionalProperties === false, "strict schema: additionalProperties=false");

// 2. Validator on real content: all valid
let res = run("node scripts/validate-content.mjs src/content/posts --json", { stdio: "pipe" });
let parsed = JSON.parse(res);
ok(parsed.ok === true && parsed.diagnostics.length === 0, "valid content passes validation");

// 3. Seeded invalid fixtures produce deterministic key-path diagnostics
res = run("node scripts/validate-content.mjs scripts/fixtures/invalid --json || true", { stdio: "pipe" });
parsed = JSON.parse(res);
const diags = parsed.diagnostics;
const find = (f, p) => diags.find((d) => d.file.endsWith(f) && d.path === p);
ok(find("unknown-key.md", "$.categry"), "unknown key detected with key path", JSON.stringify(diags));
ok(find("bad-type.md", "$.published"), "bad date type detected at $.published");
ok(find("missing-title.md", "$"), "missing required title detected");
ok(find("redact-check.md", "$.unknownKey"), "second unknown key in same file detected");
ok(diags.some((d) => d.file.endsWith("malformed-yaml.md") && d.keyword === "yaml_parse"), "malformed YAML yields parse diagnostic without crash");
ok(diags.some((d) => d.file.endsWith("spaced-password.md") && d.path === "$.unknownKey"), "spaced-password fixture detected");
const SENTINELS = ["zulu top secret phrase 7", "quiet vault phrase 99", "{{SECRET_"];
ok(!SENTINELS.some((s) => res.includes(s)), "validator output never echoes secrets (sentinel, quoted, spaced)");
ok(diags.every((d) => d.path && d.keyword && d.hint !== undefined), "diagnostics carry path/keyword/hint");

// 3b. Missing target: explicit error + nonzero exit
let missCode = 0,
	missOut = "";
try {
	execSync("node scripts/validate-content.mjs src/content/no-such-dir", { encoding: "utf8", stdio: "pipe" });
} catch (e) {
	missCode = e.status;
	missOut = String(e.stdout || "") + String(e.stderr || "");
}
ok(missCode === 3 && missOut.includes("does not exist"), "missing target: explicit error, exit 3");

// 4. Validator is read-only: SHA-256 of every fixture file before/after
const walkFiles = (dir) =>
	fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		const p = path.join(dir, e.name);
		return e.isDirectory() ? walkFiles(p) : [p];
	});
const hashTree = (dirs) =>
	dirs
		.flatMap(walkFiles)
		.sort()
		.map((p) => `${p}=${crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex")}`)
		.join("\n");
const before = hashTree(["src/content/posts", "scripts/fixtures/invalid"]);
run("node scripts/validate-content.mjs src/content/posts", { stdio: "pipe" });
run("node scripts/validate-content.mjs scripts/fixtures/invalid || true", { stdio: "pipe" });
const after = hashTree(["src/content/posts", "scripts/fixtures/invalid"]);
ok(before === after, "validator run leaves every fixture file byte-identical (SHA-256)");

// 5. Agent flow: create -> update -> rename -> delete (template copy, no template engine)
run("mkdir -p src/content/posts && cp templates/post.md src/content/posts/agent-post.md", { stdio: "pipe" });
run("sed -i \"s/^title: ''/title: 'Agent Authored Post'/\" src/content/posts/agent-post.md", { stdio: "pipe" });
run("sed -i \"s/^published: .*/published: 2026-05-01T08:00:00Z/\" src/content/posts/agent-post.md", { stdio: "pipe" });
res = run("node scripts/validate-content.mjs src/content/posts/agent-post.md", { stdio: "pipe" });
ok(res.includes("all frontmatter valid"), "agent: create from template validates");
run("sed -i \"s/^title: .*/title: 'Agent Edited Post'/\" src/content/posts/agent-post.md", { stdio: "pipe" });
res = run("node scripts/validate-content.mjs src/content/posts/agent-post.md", { stdio: "pipe" });
ok(res.includes("all frontmatter valid"), "agent: update title validates");
run("mv src/content/posts/agent-post.md src/content/posts/agent-post-renamed.md", { stdio: "pipe" });
res = run("node scripts/validate-content.mjs src/content/posts/agent-post-renamed.md", { stdio: "pipe" });
ok(res.includes("all frontmatter valid"), "agent: rename (identity = file path) validates");
run("rm src/content/posts/agent-post-renamed.md", { stdio: "pipe" });
res = run("node scripts/validate-content.mjs src/content/posts", { stdio: "pipe" });
ok(res.includes("all frontmatter valid"), "agent: delete restores valid tree");

// 6. Build: machine-readable index + slug override + no leaks
run("npx astro build", { stdio: "pipe" });
const idxPath = "dist/content-index.json";
ok(fs.existsSync(idxPath), "build emits dist/content-index.json");
const idx = JSON.parse(fs.readFileSync(idxPath, "utf8"));
const pair = idx.items.filter((i) => i.translationKey === "hello-world");
ok(pair.length === 2 && pair.map((p) => p.lang).sort().join(",") === "en,zh", "translation pair linked by translationKey");
ok(!idx.items.some((i) => i.id.includes("sketch")), "draft excluded from index");
const enc = idx.items.find((i) => i.id === "encrypted");
ok(enc && enc.encrypted === true && enc.description === "", "encrypted post flagged, description redacted");
ok(!fs.readFileSync(idxPath, "utf8").includes("p4ssw0rd-redact-me"), "index never contains password value");
ok(idx.items.some((i) => i.id === "my-custom-slug"), "slug frontmatter overrides entry id");

// 7. Determinism: consecutive builds produce byte-identical index
const h1 = sha(idxPath);
run("npx astro build", { stdio: "pipe" });
ok(sha(idxPath) === h1, "index is deterministic across builds (byte-identical)");

// 8. No network in contract tooling
const src = ["scripts/validate-content.mjs", "src/pages/content-index.json.ts"]
	.map((f) => fs.readFileSync(f, "utf8"))
	.join("\n");
ok(!/\b(fetch|XMLHttpRequest)\s*\(|\bhttps?\.(request|get)\s*\(|net\.[cC]onnect\s*\(/.test(src), "no network APIs in validate/index tooling");

console.log(failures ? `\n${failures} FAILURE(S)` : "\nSELF-CHECK PASSED");
process.exit(failures ? 1 : 0);
