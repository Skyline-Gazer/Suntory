#!/usr/bin/env node
// W1 self-test for B2-W1-ATTACH-CONTAIN (ICR-OD-05=A Page Bundle strict containment).
//
// Contract under test (frozen work-package spec):
//   - Eligible leaf-bundle attachments copy deterministically to
//     posts/<id>/<file> (and locale-prefixed equivalents).
//   - OUT-0369/0371/0373: parent traversal, absolute paths and percent-encoded
//     local escapes fail closed before any build output is written.
//   - Private, draft, scheduled, expired and legacy-protected entries copy
//     zero attachment bytes even when the bundle references files.
//   - Contained internal symlinks resolve safely without double counting
//     (OUT-0368/0377); escaping symlinks and symlinked bundle roots fail
//     closed (OUT-0378).
//   - Two attachments targeting the same destination fail closed with a
//     collision error; previously copied stale artifacts are cleaned without
//     touching unrelated build output.
//
// Usage:
//   node poc/shared-poc/scripts/attachments-selftest.mjs [--evidence-dir <dir>] [--keep]
//
// Exit codes: 0 all assertions pass; 1 assertion failure; 2 module missing
// (TDD Red baseline) or harness failure.

import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MODULE_PATH = path.resolve(HERE, "../theme/src/attachments.js");

const argv = process.argv.slice(2);
const optionValue = (name) => {
  const index = argv.indexOf(name);
  return index >= 0 ? argv[index + 1] : undefined;
};
const evidenceDir = optionValue("--evidence-dir");
const keepTemp = argv.includes("--keep");

let moduleUnderTest;
try {
  moduleUnderTest = await import(pathToFileURL(MODULE_PATH).href);
} catch (error) {
  console.error(`MODULE_MISSING ${path.relative(process.cwd(), MODULE_PATH)}`);
  console.error(`${error?.code ?? "ERROR"} ${error?.message ?? String(error)}`);
  process.exit(2);
}

const REQUIRED_EXPORTS = [
  "AttachmentError",
  "isSafeAttachmentReference",
  "validateAttachments",
  "publishAttachments",
  "cleanupStaleAttachments",
];
for (const name of REQUIRED_EXPORTS) {
  if (typeof moduleUnderTest[name] !== "function") {
    console.error(`HARNESS_ERROR attachments.js must export ${name}`);
    process.exit(2);
  }
}

const {
  AttachmentError,
  isSafeAttachmentReference,
  validateAttachments,
  publishAttachments,
  cleanupStaleAttachments,
} = moduleUnderTest;

// --- assertions -------------------------------------------------------------

const rows = [];
function record(name, expected, actual, ok) {
  rows.push({ case: name, expected: String(expected), actual: String(actual), status: ok ? "PASS" : "FAIL" });
}
function check(name, actual, expected) {
  record(name, expected, actual, actual === expected);
}
function checkTrue(name, value, detail = "") {
  record(name, true, detail ? `${Boolean(value)} (${detail})` : Boolean(value), Boolean(value));
}
function checkError(name, fn, expectedCode) {
  try {
    fn();
    record(name, expectedCode, "NO_ERROR", false);
  } catch (error) {
    const code = error?.code ?? error?.name ?? "ERROR";
    record(name, expectedCode, code, code === expectedCode);
  }
}

// --- filesystem harness -----------------------------------------------------

const root = fs.mkdtempSync(path.join(os.tmpdir(), "suntory-attach-"));
const contentRoot = path.join(root, "content");
const postsRoot = path.join(contentRoot, "posts");
const sharedRoot = path.join(contentRoot, "shared");
fs.mkdirSync(postsRoot, { recursive: true });
fs.mkdirSync(sharedRoot, { recursive: true });

const config = {
  buildInstant: "2026-06-01T00:00:00Z",
  site: { timeZone: "UTC" },
  isProd: true,
  preview: { private: false },
};

const digests = [];

function bundle(name, files = {}) {
  const dir = path.join(postsRoot, name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.md"), "---\ntitle: x\n---\n");
  for (const [relative, body] of Object.entries(files)) {
    const file = path.join(dir, ...relative.split("/"));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  }
  return dir;
}

function entry(urlId, bundleName, options = {}) {
  const dir = bundle(bundleName, options.files ?? {});
  const result = {
    urlId,
    file: path.join(dir, "index.md"),
    data: { published: "2020-01-01", ...(options.data ?? {}) },
    body: options.body ?? "",
  };
  if (options.attachments !== undefined) result.attachments = options.attachments;
  return result;
}

function freshOutput(name) {
  const dir = path.join(root, "dist", name);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function outPath(outputRoot, relative) {
  return path.join(outputRoot, ...relative.split("/"));
}
function exists(outputRoot, relative) {
  return fs.existsSync(outPath(outputRoot, relative));
}
function read(outputRoot, relative) {
  return fs.readFileSync(outPath(outputRoot, relative), "utf8");
}
function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
function digestOf(outputRoot, relative) {
  digests.push({ file: relative, sha256: sha256(fs.readFileSync(outPath(outputRoot, relative))) });
}

function runPublish(name, entries, outputRoot) {
  return publishAttachments({ entries, contentRoot, outputRoot, config });
}

try {
  // --- positive: deterministic eligible copy --------------------------------
  {
    const output = freshOutput("eligible");
    const post = entry("hello", "hello", {
      files: { "photo.png": "PNGDATA", "docs/a.pdf": "PDFDATA" },
      attachments: ["photo.png", "docs/a.pdf"],
    });
    const result = runPublish("eligible", [post], output);
    check("eligible.photo.bytes", read(output, "posts/hello/photo.png"), "PNGDATA");
    check("eligible.docs.bytes", read(output, "posts/hello/docs/a.pdf"), "PDFDATA");
    check("eligible.copied.order", result.copied.map((file) => file.path).join(","), "posts/hello/docs/a.pdf,posts/hello/photo.png");
    checkTrue("eligible.index_md.absent", !exists(output, "posts/hello/index.md"));
    digestOf(output, "posts/hello/photo.png");
    digestOf(output, "posts/hello/docs/a.pdf");
  }

  // --- positive: default bundle scan excludes markdown and directories ------
  {
    const output = freshOutput("scan");
    const post = entry("scan", "scan", { files: { "photo.png": "SCANBYTES", "docs/a.pdf": "NOPE" } });
    const result = runPublish("scan", [post], output);
    check("scan.files", result.copied.map((file) => file.path).join(","), "posts/scan/photo.png");
    check("scan.bytes", read(output, "posts/scan/photo.png"), "SCANBYTES");
  }

  // --- positive: locale-prefixed output -------------------------------------
  {
    const output = freshOutput("locale");
    const post = entry("ja/hello", "ja/hello", { files: { "photo.png": "JA" }, attachments: ["photo.png"] });
    runPublish("locale", [post], output);
    check("locale.prefix.bytes", read(output, "posts/ja/hello/photo.png"), "JA");
  }

  // --- positive: contained symlink resolves; duplicate realpath deduped -----
  {
    fs.writeFileSync(path.join(sharedRoot, "real.png"), "REALBYTES");
    const output = freshOutput("symlink");
    const dir = path.join(postsRoot, "linked");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.md"), "---\ntitle: x\n---\n");
    fs.symlinkSync(path.join(sharedRoot, "real.png"), path.join(dir, "link.png"));
    const post = { urlId: "linked", file: path.join(dir, "index.md"), data: { published: "2020-01-01" }, body: "", attachments: ["link.png"] };
    runPublish("symlink", [post], output);
    check("symlink.contained.bytes", read(output, "posts/linked/link.png"), "REALBYTES");
  }
  {
    const output = freshOutput("dedup");
    const dir = path.join(postsRoot, "dedup");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.md"), "---\ntitle: x\n---\n");
    fs.symlinkSync(path.join(sharedRoot, "real.png"), path.join(dir, "a.png"));
    fs.symlinkSync(path.join(sharedRoot, "real.png"), path.join(dir, "b.png"));
    const post = { urlId: "dedup", file: path.join(dir, "index.md"), data: { published: "2020-01-01" }, body: "", attachments: ["a.png", "b.png"] };
    const result = runPublish("dedup", [post], output);
    check("symlink.dedupe.copied", result.copied.map((file) => file.path).join(","), "posts/dedup/a.png");
    checkTrue("symlink.dedupe.b_absent", !exists(output, "posts/dedup/b.png"));
    check("symlink.dedupe.count", result.deduplicated.length, 1);
  }

  // --- positive: stale cleanup preserves unrelated build output -------------
  {
    const output = freshOutput("stale");
    fs.mkdirSync(path.join(output, "posts", "stale"), { recursive: true });
    fs.writeFileSync(path.join(output, "posts", "stale", "index.html"), "<html>keep</html>");
    const first = entry("stale", "stale", { files: { "old.png": "OLD" }, attachments: ["old.png"] });
    runPublish("stale", [first], output);
    checkTrue("stale.old.present", exists(output, "posts/stale/old.png"));
    fs.writeFileSync(path.join(postsRoot, "stale", "new.png"), "NEW");
    const second = { ...first, attachments: ["new.png"] };
    const result = runPublish("stale", [second], output);
    checkTrue("stale.old.removed", !exists(output, "posts/stale/old.png"));
    check("stale.new.bytes", read(output, "posts/stale/new.png"), "NEW");
    check("stale.index_html.kept", read(output, "posts/stale/index.html"), "<html>keep</html>");
    check("stale.removed", result.removed.join(","), "posts/stale/old.png");
  }

  // --- negative: output collision -------------------------------------------
  {
    const output = freshOutput("collision");
    const first = entry("dup", "dup1", { files: { "a.png": "ONE" }, attachments: ["a.png"] });
    const second = entry("dup", "dup2", { files: { "a.png": "TWO" }, attachments: ["a.png"] });
    checkError("collision.duplicate_urlid", () => runPublish("collision", [first, second], output), "ATTACHMENT_COLLISION");
  }

  // --- negative: lexical and encoded escapes --------------------------------
  function expectReference(name, reference, code) {
    const post = entry(`ref-${name}`, `ref-${name}`, { files: { "keep.txt": "K" }, attachments: [reference] });
    checkError(`negative.${name}`, () => validateAttachments({ entries: [post], contentRoot, config }), code);
  }
  expectReference("traversal", "../secret.png", "ATTACHMENT_TRAVERSAL");
  expectReference("absolute", "/etc/passwd", "ATTACHMENT_ABSOLUTE");
  expectReference("percent", "..%2Fsecret.png", "ATTACHMENT_ENCODED_ESCAPE");
  expectReference("double_percent", "%252e%252e%252fsecret.png", "ATTACHMENT_ENCODED_ESCAPE");
  expectReference("encoded_dots", "%2e%2e/secret.png", "ATTACHMENT_ENCODED_ESCAPE");
  expectReference("backslash", "..\\secret.png", "ATTACHMENT_BACKSLASH");
  expectReference("nul", "a\0b", "ATTACHMENT_NUL");
  expectReference("empty", "", "ATTACHMENT_EMPTY");
  expectReference("missing", "nope.png", "ATTACHMENT_MISSING");

  {
    const post = entry("ref-directory", "ref-directory", { files: { "sub/keep.txt": "K" }, attachments: ["sub"] });
    checkError("negative.directory", () => validateAttachments({ entries: [post], contentRoot, config }), "ATTACHMENT_NOT_FILE");
  }

  // --- negative: escaping symlink and symlinked bundle root -----------------
  {
    const outside = path.join(root, "outside-secret.txt");
    fs.writeFileSync(outside, "SECRET");
    const output = freshOutput("escape");
    const dir = path.join(postsRoot, "escape");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.md"), "---\ntitle: x\n---\n");
    fs.symlinkSync(outside, path.join(dir, "escape.png"));
    const post = { urlId: "escape", file: path.join(dir, "index.md"), data: { published: "2020-01-01" }, body: "", attachments: ["escape.png"] };
    checkError("negative.symlink_escape", () => runPublish("escape", [post], output), "ATTACHMENT_SYMLINK_ESCAPE");
    checkTrue("negative.symlink_escape.zero_bytes", !exists(output, "posts/escape/escape.png"));
  }
  {
    const realDir = path.join(postsRoot, "realbundle");
    fs.mkdirSync(realDir, { recursive: true });
    fs.writeFileSync(path.join(realDir, "index.md"), "---\ntitle: x\n---\n");
    fs.writeFileSync(path.join(realDir, "photo.png"), "BYTES");
    const linkDir = path.join(postsRoot, "symbundle");
    fs.symlinkSync(realDir, linkDir, "dir");
    const post = { urlId: "symbundle", file: path.join(linkDir, "index.md"), data: { published: "2020-01-01" }, body: "", attachments: ["photo.png"] };
    checkError("negative.symlink_root", () => validateAttachments({ entries: [post], contentRoot, config }), "ATTACHMENT_SYMLINK_ROOT");
  }

  // --- negative: unsafe url id ----------------------------------------------
  {
    const post = entry("urlid", "urlid", { files: { "a.png": "A" }, attachments: ["a.png"] });
    post.urlId = "../evil";
    checkError("negative.urlid", () => validateAttachments({ entries: [post], contentRoot, config }), "ATTACHMENT_URLID");
  }

  // --- eligibility: zero attachment bytes -----------------------------------
  function expectIneligible(name, data, body) {
    const output = freshOutput(`ineligible-${name}`);
    const post = entry(`ineligible-${name}`, `ineligible-${name}`, { files: { "photo.png": "BYTES" }, attachments: ["photo.png"], data, body });
    const result = runPublish(`ineligible-${name}`, [post], output);
    check(`ineligible.${name}.copied`, result.copied.length, 0);
    checkTrue(`ineligible.${name}.zero_bytes`, !exists(output, `posts/ineligible-${name}/photo.png`));
    check(`ineligible.${name}.reason`, result.entries[0].reason, name);
  }
  expectIneligible("private", { private: true });
  expectIneligible("draft", { draft: true });
  expectIneligible("scheduled", { published: "2026-07-01" });
  expectIneligible("expired", { published: "2020-01-01", expiresAt: "2021-01-01" });
  expectIneligible("legacy", { password: "x" });
  {
    const output = freshOutput("ineligible-legacy-body");
    const post = entry("ineligible-legacy-body", "ineligible-legacy-body", {
      files: { "photo.png": "BYTES" },
      attachments: ["photo.png"],
      body: ":::encrypt\nsecret",
    });
    const result = runPublish("ineligible-legacy-body", [post], output);
    check("ineligible.legacy_body.copied", result.copied.length, 0);
    checkTrue("ineligible.legacy_body.zero_bytes", !exists(output, "posts/ineligible-legacy-body/photo.png"));
    check("ineligible.legacy_body.reason", result.entries[0].reason, "legacy");
  }

  // --- negative: manifest path escape ---------------------------------------
  {
    const output = freshOutput("manifest");
    const manifestPath = path.join(output, "manifest.json");
    fs.writeFileSync(manifestPath, JSON.stringify({ version: 1, files: [{ path: "../escape.png", sha256: "x", size: 1 }] }));
    checkError(
      "negative.manifest_escape",
      () => cleanupStaleAttachments({ outputRoot: output, expected: [], managedPrefixes: ["posts/"], manifestPath }),
      "ATTACHMENT_OUTPUT_ESCAPE",
    );
  }

  // --- transition: a now-private entry loses previously copied bytes -------
  {
    const output = freshOutput("transition");
    const post = entry("transition", "transition", { files: { "photo.png": "BYTES" }, attachments: ["photo.png"] });
    runPublish("transition", [post], output);
    checkTrue("transition.initial.present", exists(output, "posts/transition/photo.png"));
    const privatePost = { ...post, data: { ...post.data, private: true } };
    const result = runPublish("transition", [privatePost], output);
    check("transition.private.copied", result.copied.length, 0);
    checkTrue("transition.private.zero_bytes", !exists(output, "posts/transition/photo.png"));
    check("transition.private.removed", result.removed.join(","), "posts/transition/photo.png");
  }

  // --- determinism ----------------------------------------------------------
  {
    const output = freshOutput("determinism");
    const post = entry("determinism", "determinism", { files: { "a.png": "A", "b.png": "B" }, attachments: ["b.png", "a.png"] });
    const first = runPublish("determinism", [post], output);
    const manifestPath = path.join(output, ".suntory", "attachments-manifest.json");
    const firstManifest = fs.readFileSync(manifestPath, "utf8");
    const second = runPublish("determinism", [post], output);
    const secondManifest = fs.readFileSync(manifestPath, "utf8");
    check("determinism.copied_order", first.copied.map((file) => file.path).join(","), "posts/determinism/a.png,posts/determinism/b.png");
    check("determinism.manifest_stable", sha256(secondManifest), sha256(firstManifest));
    check("determinism.republish_copies", second.copied.length, first.copied.length);
  }

  // --- direct reference predicate ------------------------------------------
  check("predicate.safe", isSafeAttachmentReference("docs/a.pdf").ok, true);
  check("predicate.traversal", isSafeAttachmentReference("../x").code, "ATTACHMENT_TRAVERSAL");
  check("predicate.absolute", isSafeAttachmentReference("/x").code, "ATTACHMENT_ABSOLUTE");
} finally {
  if (!keepTemp) fs.rmSync(root, { recursive: true, force: true });
  else console.error(`KEEP_TEMP ${root}`);
}

// --- deterministic evidence ------------------------------------------------

const header = ["case", "expected", "actual", "status"];
const tsv = [header.join("\t"), ...rows.map((row) => header.map((key) => row[key]).join("\t"))].join("\n") + "\n";
process.stdout.write(tsv);

const failed = rows.filter((row) => row.status === "FAIL");
if (evidenceDir) {
  fs.mkdirSync(evidenceDir, { recursive: true });
  const digestTsv = ["file\tsha256", ...digests.map((item) => `${item.file}\t${item.sha256}`)].join("\n") + "\n";
  fs.writeFileSync(path.join(evidenceDir, "attachments-selftest.tsv"), tsv, "utf8");
  fs.writeFileSync(path.join(evidenceDir, "attachments-output-digests.tsv"), digestTsv, "utf8");
  const sums = [
    `${sha256(tsv)}  attachments-selftest.tsv`,
    `${sha256(digestTsv)}  attachments-output-digests.tsv`,
  ].join("\n");
  fs.writeFileSync(path.join(evidenceDir, "SHA256SUMS"), `${sums}\n`, "utf8");
}

if (failed.length > 0) {
  console.error(`FAIL ${failed.length} of ${rows.length} assertions`);
  process.exit(1);
}
console.error(`PASS ${rows.length} assertions`);
