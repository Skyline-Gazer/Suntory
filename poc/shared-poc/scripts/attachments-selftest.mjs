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

import { spawnSync } from "node:child_process";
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

function runPublish(name, entries, outputRoot, extra = {}) {
  return publishAttachments({ entries, contentRoot, outputRoot, config, ...extra });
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

  // --- regression: existing unmanaged output (rendered index.html) ----------
  {
    const output = freshOutput("unmanaged-overwrite");
    fs.mkdirSync(path.join(output, "posts", "hello"), { recursive: true });
    fs.writeFileSync(path.join(output, "posts", "hello", "index.html"), "<html>rendered-post</html>");
    const post = entry("hello", "hello-idx", {
      files: { "index.html": "<html>hijacked</html>" },
      attachments: ["index.html"],
    });
    checkError("regression.overwrite_rendered_html", () => runPublish("unmanaged-overwrite", [post], output), "ATTACHMENT_COLLISION");
    check("regression.overwrite_rendered_html.preserved", read(output, "posts/hello/index.html"), "<html>rendered-post</html>");
  }

  // --- regression: owned attachment updates, but externally replaced one does not
  {
    const output = freshOutput("owned-vs-replaced");
    const post = entry("owned", "owned", { files: { "a.png": "V1" }, attachments: ["a.png"] });
    runPublish("owned-v1", [post], output);
    check("regression.owned.v1", read(output, "posts/owned/a.png"), "V1");

    // Updating an attachment we still own succeeds.
    fs.writeFileSync(path.join(postsRoot, "owned", "a.png"), "V2");
    runPublish("owned-v2", [post], output);
    check("regression.owned.v2", read(output, "posts/owned/a.png"), "V2");

    // If another build step replaces the file, publish rejects overwrite and stale cleanup preserves it.
    fs.writeFileSync(path.join(output, "posts", "owned", "a.png"), "EXTERNAL_BUILD_OUTPUT");
    fs.writeFileSync(path.join(postsRoot, "owned", "a.png"), "V3");
    checkError("regression.externally_replaced.no_overwrite", () => runPublish("owned-v3", [post], output), "ATTACHMENT_COLLISION");
    check("regression.externally_replaced.intact_after_overwrite", read(output, "posts/owned/a.png"), "EXTERNAL_BUILD_OUTPUT");

    const emptyPost = { ...post, attachments: [] };
    const staleRes = runPublish("owned-stale", [emptyPost], output);
    check("regression.externally_replaced.preserved_on_stale", read(output, "posts/owned/a.png"), "EXTERNAL_BUILD_OUTPUT");
    check("regression.externally_replaced.not_in_removed", staleRes.removed.length, 0);
  }

  // --- regression: file vs directory ancestor/descendant collision ----------
  {
    const output = freshOutput("dir-collision");
    const parent = entry("guide", "guide-parent", { files: { maps: "FILE_BYTES" }, attachments: ["maps"] });
    const child = entry("guide/maps", "guide-child", { files: { "city.pdf": "PDF_BYTES" }, attachments: ["city.pdf"] });
    checkError("regression.dir_collision.validate", () => validateAttachments({ entries: [parent, child], contentRoot, config }), "ATTACHMENT_COLLISION");
    checkError("regression.dir_collision.publish", () => runPublish("dir-collision", [parent, child], output), "ATTACHMENT_COLLISION");
    checkTrue("regression.dir_collision.no_partial_file", !exists(output, "posts/guide/maps"));
    checkTrue("regression.dir_collision.no_manifest", !exists(output, ".suntory/attachments-manifest.json"));
  }

  // --- regression: case-only destination collision --------------------------
  {
    const post = entry("case-post", "case-post", {
      files: { "Photo.png": "UPPER", "photo.png": "LOWER" },
      attachments: ["Photo.png", "photo.png"],
    });
    checkError("regression.case_collision.exact", () => validateAttachments({ entries: [post], contentRoot, config }), "ATTACHMENT_COLLISION");

    const parent = entry("case-guide", "case-guide-p", { files: { Maps: "FILE" }, attachments: ["Maps"] });
    const child = entry("case-guide/maps", "case-guide-c", { files: { "city.pdf": "PDF" }, attachments: ["city.pdf"] });
    checkError("regression.case_collision.ancestor", () => validateAttachments({ entries: [parent, child], contentRoot, config }), "ATTACHMENT_COLLISION");
  }

  // --- regression: symlink into protected/ineligible bundle -----------------
  {
    const protectedCases = [
      ["private", { private: true }, ""],
      ["draft", { draft: true }, ""],
      ["scheduled", { published: "2026-07-01" }, ""],
      ["expired", { published: "2020-01-01", expiresAt: "2021-01-01" }, ""],
      ["legacy", { password: "secret" }, ""],
    ];
    for (const [label, data, body] of protectedCases) {
      const protectedPost = entry(`prot-${label}`, `prot-${label}`, {
        files: { "secret.png": `SECRET_${label}` },
        attachments: ["secret.png"],
        data,
        body,
      });
      const pubDir = bundle(`pub-link-${label}`, {});
      fs.symlinkSync(path.join(postsRoot, `prot-${label}`, "secret.png"), path.join(pubDir, "leak.png"));
      const pubPost = {
        urlId: `pub-link-${label}`,
        file: path.join(pubDir, "index.md"),
        data: { published: "2020-01-01" },
        body: "",
        attachments: ["leak.png"],
      };
      const output = freshOutput(`symlink-protected-${label}`);
      checkError(
        `regression.symlink_protected.${label}`,
        () => runPublish(`symlink-protected-${label}`, [protectedPost, pubPost], output),
        "ATTACHMENT_PROTECTED_TARGET",
      );
      checkTrue(`regression.symlink_protected.${label}.zero_bytes`, !exists(output, `posts/pub-link-${label}/leak.png`));
      if (label === "private") {
        // Even if the protected bundle is omitted from entries, symlinking into an unlisted bundle is rejected.
        checkError(
          "regression.symlink_protected.unlisted_bundle",
          () => runPublish("symlink-protected-unlisted", [pubPost], output),
          "ATTACHMENT_PROTECTED_TARGET",
        );
      }
    }
  }

  // --- regression: hardlink output escape (unmanaged and previously owned) --
  {
    const output = freshOutput("hardlink-escape");
    const outsideFile = path.join(root, "outside-hardlink-target.txt");
    fs.writeFileSync(outsideFile, "OUTSIDE_ORIGINAL");
    const post = entry("hl", "hl", { files: { "a.png": "NEW_BYTES" }, attachments: ["a.png"] });
    fs.mkdirSync(path.join(output, "posts", "hl"), { recursive: true });
    fs.linkSync(outsideFile, path.join(output, "posts", "hl", "a.png"));
    checkError("regression.hardlink_escape.rejected", () => runPublish("hardlink-escape", [post], output), "ATTACHMENT_COLLISION");
    check("regression.hardlink_escape.outside_intact", fs.readFileSync(outsideFile, "utf8"), "OUTSIDE_ORIGINAL");
  }
  {
    const output = freshOutput("hardlink-owned");
    const post = entry("hl-owned", "hl-owned", { files: { "a.png": "V1" }, attachments: ["a.png"] });
    runPublish("hl-owned-v1", [post], output);
    const outsideLink = path.join(root, "outside-hardlink-to-owned.txt");
    fs.linkSync(path.join(output, "posts", "hl-owned", "a.png"), outsideLink);
    fs.writeFileSync(path.join(postsRoot, "hl-owned", "a.png"), "V2");
    checkError("regression.hardlink_owned.rejected", () => runPublish("hl-owned-v2", [post], output), "ATTACHMENT_COLLISION");
    check("regression.hardlink_owned.outside_intact", fs.readFileSync(outsideLink, "utf8"), "V1");
  }

  // --- regression: symlinked outputRoot itself ------------------------------
  {
    const realOut = freshOutput("real-out-target");
    const symOut = path.join(root, "dist", "sym-out-root");
    fs.symlinkSync(realOut, symOut, "dir");
    const post = entry("symout", "symout", { files: { "a.png": "A" }, attachments: ["a.png"] });
    checkError("regression.symlink_output_root", () => runPublish("symout", [post], symOut), "ATTACHMENT_OUTPUT_ESCAPE");
  }

  // --- regression: symlinked ancestor during cleanup & manifest write -------
  {
    const output = freshOutput("symlink-ancestor-cleanup");
    const outsideDir = path.join(root, "outside-cleanup-dir");
    fs.mkdirSync(outsideDir, { recursive: true });
    const victim = path.join(outsideDir, "victim.png");
    fs.writeFileSync(victim, "DO_NOT_DELETE");

    const post = entry("anc", "anc", { files: { "victim.png": "DO_NOT_DELETE" }, attachments: ["victim.png"] });
    runPublish("anc-init", [post], output);

    // Replace posts/anc with a symlink to outsideDir
    fs.rmSync(path.join(output, "posts", "anc"), { recursive: true, force: true });
    fs.symlinkSync(outsideDir, path.join(output, "posts", "anc"), "dir");

    checkError(
      "regression.cleanup_symlink_ancestor.rejected",
      () => cleanupStaleAttachments({ outputRoot: output, expected: [] }),
      "ATTACHMENT_OUTPUT_ESCAPE",
    );
    check("regression.cleanup_symlink_ancestor.victim_intact", fs.readFileSync(victim, "utf8"), "DO_NOT_DELETE");
  }
  {
    const output = freshOutput("symlink-manifest-parent");
    const outsideDir = path.join(root, "outside-manifest-dir");
    fs.mkdirSync(outsideDir, { recursive: true });
    fs.symlinkSync(outsideDir, path.join(output, "sym-meta"), "dir");
    checkError(
      "regression.cleanup_manifest_symlink_parent",
      () => cleanupStaleAttachments({ outputRoot: output, expected: [], manifestPath: path.join(output, "sym-meta", "manifest.json") }),
      "ATTACHMENT_OUTPUT_ESCAPE",
    );
    checkTrue("regression.cleanup_manifest_symlink_parent.no_outside_file", !fs.existsSync(path.join(outsideDir, "manifest.json")));
  }

  // --- regression: tampered manifest cannot delete unrelated output ---------
  {
    const output = freshOutput("tampered-manifest");
    fs.mkdirSync(path.join(output, "posts", "tm"), { recursive: true });
    fs.writeFileSync(path.join(output, "posts", "tm", "index.html"), "<html>keep-me</html>");
    const manifestPath = path.join(output, ".suntory", "attachments-manifest.json");
    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    // Invalid sha256 -> corrupt
    fs.writeFileSync(manifestPath, JSON.stringify({ version: 1, files: [{ path: "posts/tm/index.html", urlId: "tm", sha256: "not-a-hash", size: 20 }] }));
    checkError(
      "regression.tampered_manifest.invalid_hash",
      () => cleanupStaleAttachments({ outputRoot: output, expected: [], manifestPath }),
      "ATTACHMENT_MANIFEST_CORRUPT",
    );
    // Valid-format but mismatched sha256 -> file preserved
    fs.writeFileSync(manifestPath, JSON.stringify({ version: 1, files: [{ path: "posts/tm/index.html", urlId: "tm", sha256: "0".repeat(64), size: 20 }] }));
    const res = cleanupStaleAttachments({ outputRoot: output, expected: [], manifestPath });
    check("regression.tampered_manifest.index_preserved", read(output, "posts/tm/index.html"), "<html>keep-me</html>");
    check("regression.tampered_manifest.not_removed", res.removed.length, 0);
  }

  // --- regression: full mode cleans removed posts; partial preserves children
  {
    const output = freshOutput("full-vs-partial");
    const parent = entry("guide", "fvp-guide", { files: { "hero.png": "HERO1" }, attachments: ["hero.png"] });
    const child = entry("guide/maps", "fvp-maps", { files: { "city.pdf": "CITY" }, attachments: ["city.pdf"] });
    runPublish("fvp-init", [parent, child], output);
    checkTrue("regression.fvp.init_parent", exists(output, "posts/guide/hero.png"));
    checkTrue("regression.fvp.init_child", exists(output, "posts/guide/maps/city.pdf"));

    // Partial mode: republishing only `guide` removes `guide`'s old attachment but preserves `guide/maps/city.pdf`
    fs.writeFileSync(path.join(postsRoot, "fvp-guide", "hero2.png"), "HERO2");
    const parentV2 = { ...parent, attachments: ["hero2.png"] };
    const partialRes = runPublish("fvp-partial", [parentV2], output, { mode: "partial" });
    checkTrue("regression.partial.parent_old_removed", !exists(output, "posts/guide/hero.png"));
    check("regression.partial.parent_new_present", read(output, "posts/guide/hero2.png"), "HERO2");
    check("regression.partial.child_preserved", read(output, "posts/guide/maps/city.pdf"), "CITY");
    check("regression.partial.removed_only_parent", partialRes.removed.join(","), "posts/guide/hero.png");

    // Verify child is still tracked in manifest after partial publish
    const manifestAfterPartial = JSON.parse(read(output, ".suntory/attachments-manifest.json"));
    checkTrue(
      "regression.partial.child_in_manifest",
      manifestAfterPartial.files.some((f) => f.path === "posts/guide/maps/city.pdf" && f.urlId === "guide/maps"),
    );

    // Full mode (default): republishing only `[parentV2]` removes omitted `guide/maps/city.pdf`
    const fullRes = runPublish("fvp-full", [parentV2], output);
    checkTrue("regression.full.removed_post_cleaned", !exists(output, "posts/guide/maps/city.pdf"));
    check("regression.full.removed_list", fullRes.removed.join(","), "posts/guide/maps/city.pdf");
  }

  // --- regression: custom manifestPath colliding with attachment ------------
  {
    const output = freshOutput("manifest-collision");
    const post = entry("mc", "mc", { files: { "a.png": "IMG" }, attachments: ["a.png"] });
    checkError(
      "regression.manifest_collision.exact",
      () => runPublish("manifest-collision", [post], output, { manifestPath: path.join(output, "posts", "mc", "a.png") }),
      "ATTACHMENT_COLLISION",
    );
    checkTrue("regression.manifest_collision.zero_bytes", !exists(output, "posts/mc/a.png"));
  }

  // --- regression: transactional rollback on mid-publish failure ------------
  {
    const output = freshOutput("tx-rollback");
    const postV1 = entry("tx", "tx", { files: { "old.png": "OLD_DATA" }, attachments: ["old.png"] });
    runPublish("tx-v1", [postV1], output);
    const manifestBefore = read(output, ".suntory/attachments-manifest.json");

    // Add a small file and a file that exceeds maxFileBytes -> fails before commit
    fs.writeFileSync(path.join(postsRoot, "tx", "a-ok.png"), "OK");
    fs.writeFileSync(path.join(postsRoot, "tx", "z-big.png"), "X".repeat(200));
    const postV2 = { ...postV1, attachments: ["a-ok.png", "z-big.png"] };
    checkError("regression.tx_rollback.too_large", () => runPublish("tx-v2", [postV2], output, { maxFileBytes: 50 }), "ATTACHMENT_TOO_LARGE");
    check("regression.tx_rollback.old_restored", read(output, "posts/tx/old.png"), "OLD_DATA");
    checkTrue("regression.tx_rollback.new_not_leaked", !exists(output, "posts/tx/a-ok.png"));
    check("regression.tx_rollback.manifest_unchanged", sha256(read(output, ".suntory/attachments-manifest.json")), sha256(manifestBefore));

    // Mid-staging failure (chmod 0o000 on 2nd file so validation passes but staging fails)
    if (typeof process.getuid === "function" && process.getuid() !== 0) {
      const unreadable = path.join(postsRoot, "tx", "z-unreadable.png");
      fs.writeFileSync(unreadable, "NO_READ");
      fs.chmodSync(unreadable, 0o000);
      try {
        const postV3 = { ...postV1, attachments: ["a-ok.png", "z-unreadable.png"] };
        checkError("regression.tx_rollback.mid_staging_eacces", () => runPublish("tx-v3", [postV3], output), "EACCES");
        check("regression.tx_rollback.mid_staging_old_intact", read(output, "posts/tx/old.png"), "OLD_DATA");
        checkTrue("regression.tx_rollback.mid_staging_new_absent", !exists(output, "posts/tx/a-ok.png"));
        check("regression.tx_rollback.mid_staging_manifest_intact", sha256(read(output, ".suntory/attachments-manifest.json")), sha256(manifestBefore));
      } finally {
        fs.chmodSync(unreadable, 0o644);
      }
    }
  }

  // --- regression: locale-independent code-unit sorting ---------------------
  {
    const output = freshOutput("sort-order");
    const post2 = entry("sort2", "sort2", {
      files: { "b-1.png": "b", "A-1.png": "A", "a-2.png": "a" },
      attachments: ["b-1.png", "a-2.png", "A-1.png"],
    });
    const res = runPublish("sort-order", [post2], output);
    // In UTF-16 code-unit order, 'A' (65) < 'a' (97) < 'b' (98)
    check("regression.code_unit_order", res.copied.map((f) => f.path).join(","), "posts/sort2/A-1.png,posts/sort2/a-2.png,posts/sort2/b-1.png");
  }

  // --- regression: streaming hash on multi-chunk file -----------------------
  {
    const output = freshOutput("streaming-hash");
    const payload = Buffer.alloc(200 * 1024, 0x5a);
    const post = entry("big", "big", { files: { "blob.bin": payload }, attachments: ["blob.bin"] });
    const res = runPublish("streaming-hash", [post], output);
    check("regression.streaming_hash.sha256", res.copied[0].sha256, sha256(payload));
    check("regression.streaming_hash.size", res.copied[0].size, payload.length);
  }

  // --- regression: concurrent partial publications preserve both entries ----
  {
    const output = freshOutput("concurrent");
    const alpha = entry("alpha", "conc-alpha", { files: { "a.png": "ALPHA" }, attachments: ["a.png"] });
    const beta = entry("beta", "conc-beta", { files: { "b.png": "BETA" }, attachments: ["b.png"] });
    const workerScript = `
      import { publishAttachments } from ${JSON.stringify(pathToFileURL(MODULE_PATH).href)};
      const payload = JSON.parse(process.argv[1]);
      publishAttachments({ ...payload, mode: "partial" });
    `;
    const p1 = JSON.stringify({ entries: [alpha], contentRoot, outputRoot: output, config });
    const p2 = JSON.stringify({ entries: [beta], contentRoot, outputRoot: output, config });
    // Launch both in parallel via node -e in a subshell so they contend on the same outputRoot
    const runner = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `
        import { spawn } from "node:child_process";
        const script = ${JSON.stringify(workerScript)};
        const run = (arg) => new Promise((resolve, reject) => {
          const child = spawn(process.execPath, ["--input-type=module", "-e", script, arg], { stdio: "pipe" });
          let err = "";
          child.stderr.on("data", (d) => { err += d; });
          child.on("exit", (code) => code === 0 ? resolve() : reject(new Error(err || "exit " + code)));
        });
        await Promise.all([run(${JSON.stringify(p1)}), run(${JSON.stringify(p2)})]);
        `,
      ],
      { encoding: "utf8" },
    );
    check("regression.concurrent.exit_zero", runner.status, 0);
    checkTrue("regression.concurrent.alpha_exists", exists(output, "posts/alpha/a.png"));
    checkTrue("regression.concurrent.beta_exists", exists(output, "posts/beta/b.png"));
    const concManifest = JSON.parse(read(output, ".suntory/attachments-manifest.json"));
    check("regression.concurrent.manifest_count", concManifest.files.length, 2);
  }

  // --- regression: partial publish cannot steal omitted post's exact path ---
  {
    const output = freshOutput("partial-steal");
    const child = entry("guide/maps", "psteal-child", { files: { "city.pdf": "CHILD_PDF" }, attachments: ["city.pdf"] });
    runPublish("psteal-init", [child], output);
    const parent = entry("guide", "psteal-parent", { files: { "maps/city.pdf": "HIJACKED_PDF" }, attachments: ["maps/city.pdf"] });
    checkError(
      "regression.partial_steal.rejected",
      () => runPublish("psteal-attack", [parent], output, { mode: "partial" }),
      "ATTACHMENT_COLLISION",
    );
    check("regression.partial_steal.bytes_intact", read(output, "posts/guide/maps/city.pdf"), "CHILD_PDF");
    const manifestAfter = JSON.parse(read(output, ".suntory/attachments-manifest.json"));
    checkTrue(
      "regression.partial_steal.owner_intact",
      manifestAfter.files.length === 1 && manifestAfter.files[0].urlId === "guide/maps",
    );
  }

  // --- regression: attachment reorganization (file <-> directory) -----------
  {
    const output = freshOutput("reorg");
    const asFile = entry("reorg", "reorg-file", { files: { maps: "MAPS_FILE" }, attachments: ["maps"] });
    runPublish("reorg-1", [asFile], output);
    check("regression.reorg.init_file", read(output, "posts/reorg/maps"), "MAPS_FILE");

    // Direction A: file `maps` -> directory `maps/city.pdf`
    const asDir = entry("reorg", "reorg-dir", { files: { "maps/city.pdf": "CITY_PDF" }, attachments: ["maps/city.pdf"] });
    const resA = runPublish("reorg-2", [asDir], output);
    check("regression.reorg.file_to_dir.new", read(output, "posts/reorg/maps/city.pdf"), "CITY_PDF");
    check("regression.reorg.file_to_dir.removed", resA.removed.join(","), "posts/reorg/maps");

    // Direction B: directory `maps/city.pdf` -> file `maps`
    const resB = runPublish("reorg-3", [asFile], output);
    check("regression.reorg.dir_to_file.new", read(output, "posts/reorg/maps"), "MAPS_FILE");
    check("regression.reorg.dir_to_file.removed", resB.removed.join(","), "posts/reorg/maps/city.pdf");

    // Direction B negative: directory also contains unmanaged file -> must fail closed
    runPublish("reorg-4", [asDir], output);
    fs.writeFileSync(path.join(output, "posts", "reorg", "maps", "index.html"), "<html>unmanaged</html>");
    checkError("regression.reorg.unmanaged_dir_blocked", () => runPublish("reorg-5", [asFile], output), "ATTACHMENT_COLLISION");
    check("regression.reorg.unmanaged_dir_index_intact", read(output, "posts/reorg/maps/index.html"), "<html>unmanaged</html>");
    check("regression.reorg.unmanaged_dir_stale_intact", read(output, "posts/reorg/maps/city.pdf"), "CITY_PDF");
  }

  // --- regression: private post removes hard-linked stale attachment --------
  {
    const output = freshOutput("private-hardlink");
    const post = entry("priv-hl", "priv-hl", { files: { "secret.png": "SECRET_BYTES" }, attachments: ["secret.png"] });
    runPublish("priv-hl-1", [post], output);
    const outsideLink = path.join(root, "outside-priv-hl.png");
    fs.linkSync(path.join(output, "posts", "priv-hl", "secret.png"), outsideLink);

    const privatePost = { ...post, data: { ...post.data, private: true } };
    const res = runPublish("priv-hl-2", [privatePost], output);
    checkTrue("regression.private_hardlink.public_removed", !exists(output, "posts/priv-hl/secret.png"));
    check("regression.private_hardlink.reported_removed", res.removed.join(","), "posts/priv-hl/secret.png");
    check("regression.private_hardlink.outside_intact", fs.readFileSync(outsideLink, "utf8"), "SECRET_BYTES");
  }

  // --- regression: renaming only attachment preserves directory permissions -
  if (process.platform !== "win32") {
    const output = freshOutput("dir-perms");
    const post = entry("perms", "perms", { files: { "old.pdf": "OLD_PDF" }, attachments: ["old.pdf"] });
    runPublish("perms-1", [post], output);
    const postDir = path.join(output, "posts", "perms");
    fs.chmodSync(postDir, 0o775);
    const statBefore = fs.statSync(postDir);

    fs.writeFileSync(path.join(postsRoot, "perms", "new.pdf"), "NEW_PDF");
    const renamed = { ...post, attachments: ["new.pdf"] };
    runPublish("perms-2", [renamed], output);
    const statAfter = fs.statSync(postDir);
    check("regression.rename_preserves_dir_mode", statAfter.mode & 0o777, 0o775);
    check("regression.rename_preserves_dir_ino", statAfter.ino, statBefore.ino);
    check("regression.rename_new_bytes", read(output, "posts/perms/new.pdf"), "NEW_PDF");
  }

  // --- regression: flat non-bundle posts do not poison bundle containment ---
  {
    const output = freshOutput("flat-posts");
    const flatDraftFile = path.join(postsRoot, "wip-draft.md");
    fs.writeFileSync(flatDraftFile, "---\ntitle: wip\n---\n");
    const flatDraft = {
      urlId: "wip-draft",
      file: flatDraftFile,
      data: { published: "2020-01-01", draft: true },
      body: "",
    };
    const flatNoteFile = path.join(postsRoot, "flat-note.md");
    fs.writeFileSync(flatNoteFile, "---\ntitle: note\n---\n");
    fs.writeFileSync(path.join(postsRoot, "stray-root-file.txt"), "DO_NOT_PUBLISH");
    const flatNote = {
      urlId: "flat-note",
      file: flatNoteFile,
      data: { published: "2020-01-01" },
      body: "",
    };
    const leafPost = entry("leaf-ok", "leaf-ok", { files: { "photo.png": "LEAF_PNG" }, attachments: ["photo.png"] });

    const res = runPublish("flat-posts", [flatDraft, flatNote, leafPost], output);
    check("regression.flat_draft.does_not_block_leaf", read(output, "posts/leaf-ok/photo.png"), "LEAF_PNG");
    checkTrue("regression.flat_eligible.no_sibling_scan", !exists(output, "posts/flat-note/stray-root-file.txt"));
    check("regression.flat_posts.copied_count", res.copied.length, 1);

    // Clean up stray root file so later tests are unaffected
    fs.rmSync(path.join(postsRoot, "stray-root-file.txt"), { force: true });
    fs.rmSync(flatDraftFile, { force: true });
    fs.rmSync(flatNoteFile, { force: true });
  }

  // --- regression: case-insensitive Index.md recognized as protected bundle ---
  {
    const upperDir = path.join(postsRoot, "upper-protected");
    fs.mkdirSync(upperDir, { recursive: true });
    fs.writeFileSync(path.join(upperDir, "Index.md"), "---\ntitle: secret\nprivate: true\n---\n");
    fs.writeFileSync(path.join(upperDir, "secret.png"), "UPPER_SECRET");
    const pubDir = bundle("pub-link-upper", {});
    fs.symlinkSync(path.join(upperDir, "secret.png"), path.join(pubDir, "leak.png"));
    const pubPost = {
      urlId: "pub-link-upper",
      file: path.join(pubDir, "index.md"),
      data: { published: "2020-01-01" },
      body: "",
      attachments: ["leak.png"],
    };
    checkError(
      "regression.upper_index_md_protected",
      () => validateAttachments({ entries: [pubPost], contentRoot, config }),
      "ATTACHMENT_PROTECTED_TARGET",
    );
  }

  // --- regression: FIFO at stale path fails closed without hanging ----------
  if (process.platform !== "win32") {
    const output = freshOutput("stale-fifo");
    const post = entry("fifo-post", "fifo-post", { files: { "a.png": "A" }, attachments: ["a.png"] });
    runPublish("fifo-init", [post], output);
    const target = path.join(output, "posts", "fifo-post", "a.png");
    fs.unlinkSync(target);
    const mk = spawnSync("mkfifo", [target], { encoding: "utf8" });
    if (mk.status === 0) {
      checkError(
        "regression.stale_fifo.fails_closed",
        () => cleanupStaleAttachments({ outputRoot: output, expected: [] }),
        "ATTACHMENT_OUTPUT_ESCAPE",
      );
      fs.unlinkSync(target);
    }
  }

  // --- regression: unlistable directory fails closed as protected -----------
  if (process.platform !== "win32" && typeof process.getuid === "function" && process.getuid() !== 0) {
    const execOnlyDir = path.join(postsRoot, "exec-only-secret");
    fs.mkdirSync(execOnlyDir, { recursive: true });
    fs.writeFileSync(path.join(execOnlyDir, "index.md"), "---\ntitle: hidden\nprivate: true\n---\n");
    fs.writeFileSync(path.join(execOnlyDir, "secret.png"), "EXEC_ONLY_SECRET");
    const pubDir = bundle("pub-link-execonly", {});
    fs.symlinkSync(path.join(execOnlyDir, "secret.png"), path.join(pubDir, "leak.png"));
    const pubPost = {
      urlId: "pub-link-execonly",
      file: path.join(pubDir, "index.md"),
      data: { published: "2020-01-01" },
      body: "",
      attachments: ["leak.png"],
    };
    fs.chmodSync(execOnlyDir, 0o111);
    try {
      checkError(
        "regression.unlistable_dir_protected",
        () => validateAttachments({ entries: [pubPost], contentRoot, config }),
        "ATTACHMENT_PROTECTED_TARGET",
      );
    } finally {
      fs.chmodSync(execOnlyDir, 0o755);
    }
  }

  // --- regression: case-only hard link on case-sensitive FS is rejected -----
  if (process.platform === "linux") {
    const output = freshOutput("case-hardlink");
    const post1 = entry("chl", "chl-1", { files: { "photo.png": "ORIG" }, attachments: ["photo.png"] });
    runPublish("chl-init", [post1], output);
    // Create an unmanaged hard link differing only by case
    fs.linkSync(path.join(output, "posts", "chl", "photo.png"), path.join(output, "posts", "chl", "Photo.png"));
    const post2 = entry("chl", "chl-2", { files: { "Photo.png": "REPLACED" }, attachments: ["Photo.png"] });
    checkError("regression.case_hardlink.rejected", () => runPublish("chl-rename", [post2], output), "ATTACHMENT_COLLISION");
    check("regression.case_hardlink.unmanaged_intact", read(output, "posts/chl/Photo.png"), "ORIG");
  }

  // --- TDD RED: CodeRabbit findings on PR #59 (attachments.js) --------------
  // 1. Same-entry case-only spelling difference on symlink to same realpath must raise ATTACHMENT_COLLISION
  if (process.platform === "linux") {
    const post = entry("cr-case-dedup", "cr-cd-1", { files: { "Photo.png": "SAME" }, attachments: ["Photo.png", "photo.png"] });
    const bundleDir = path.join(postsRoot, "cr-cd-1");
    fs.symlinkSync(path.join(bundleDir, "Photo.png"), path.join(bundleDir, "photo.png"));
    checkError(
      "regression.cr.case_only_same_realpath_collision",
      () => validateAttachments({ entries: [post], contentRoot, config }),
      "ATTACHMENT_COLLISION",
    );
  }

  // 2. Backslash in custom manifestPath on POSIX must be rejected (matches POSIX ancestor walk)
  if (path.sep === "/") {
    const output = freshOutput("cr-backslash-manifest");
    const post = entry("cr-bs", "cr-bs-1", { files: { "a.png": "A" }, attachments: ["a.png"] });
    checkError(
      "regression.cr.posix_backslash_manifest_rejected",
      () => runPublish("cr-bs", [post], output, { manifestPath: path.join(output, "a\\b", "manifest.json") }),
      "ATTACHMENT_OUTPUT_ESCAPE",
    );
  }

  // 3. Private transition must fail closed (ATTACHMENT_OUTPUT_CONFLICT) if previously published bytes were modified on disk
  {
    const output = freshOutput("cr-private-modified");
    const pubPost = entry("cr-pm", "cr-pm-1", { files: { "secret.png": "ORIG_BYTES" }, attachments: ["secret.png"] });
    runPublish("cr-pm-pub", [pubPost], output);
    fs.writeFileSync(path.join(output, "posts", "cr-pm", "secret.png"), "MODIFIED_BYTES");
    const privPost = entry("cr-pm", "cr-pm-1", { data: { private: true }, files: { "secret.png": "ORIG_BYTES" }, attachments: ["secret.png"] });
    checkError(
      "regression.cr.private_transition_modified_file_fails_closed",
      () => runPublish("cr-pm-priv", [privPost], output),
      "ATTACHMENT_OUTPUT_CONFLICT",
    );
  }

  // 4. Output lock must be anchored at outputRoot regardless of manifestPath
  {
    const output = freshOutput("cr-root-lock");
    const post = entry("cr-rl", "cr-rl-1", { files: { "a.png": "A" }, attachments: ["a.png"] });
    // Pre-create lock at outputRoot/.attachments.lock to verify custom manifestPath still contends on outputRoot lock
    fs.writeFileSync(path.join(output, ".attachments.lock"), JSON.stringify({ pid: process.pid, ts: Date.now() }));
    checkError(
      "regression.cr.lock_scoped_to_output_root",
      () => runPublish("cr-rl", [post], output, { manifestPath: path.join(output, "custom-meta", "manifest.json"), lockTimeoutMs: 50 }),
      "ATTACHMENT_LOCK_TIMEOUT",
    );
    fs.rmSync(path.join(output, ".attachments.lock"), { force: true });
  }

  // 5. Rollback preserves .tx-* backup dir when restore fails (cleanupStaleAttachments)
  if (process.platform === "linux" && typeof process.getuid === "function" && process.getuid() !== 0) {
    // 5a. Successful rollback restores file and cleans up .tx-*
    const outputOk = freshOutput("cr-tx-restore-ok");
    const postOk = entry("cr-tx-ok", "cr-tx-ok-1", { files: { "keep.png": "PRECIOUS_BYTES" }, attachments: ["keep.png"] });
    runPublish("cr-tx-ok-init", [postOk], outputOk);
    const metaDirOk = path.join(outputOk, ".suntory");
    fs.chmodSync(metaDirOk, 0o555);
    let threwOk = false;
    try {
      cleanupStaleAttachments({ outputRoot: outputOk, expected: [], managedUrlIds: ["cr-tx-ok"] });
    } catch {
      threwOk = true;
    } finally {
      fs.chmodSync(metaDirOk, 0o755);
    }
    check("regression.cr.cleanup_rollback_throws_on_manifest_fail", threwOk, true);
    check("regression.cr.cleanup_rollback_restores_file", read(outputOk, "posts/cr-tx-ok/keep.png"), "PRECIOUS_BYTES");
    check(
      "regression.cr.cleanup_rollback_removes_txdir_on_success",
      fs.readdirSync(outputOk).filter((name) => name.startsWith(".tx-")).length,
      0,
    );

    // 5b. Failed rollback preserves .tx-* backup directory and its backed-up payload
    const outputFail = freshOutput("cr-tx-preserve");
    const postFail = entry("cr-tx-fail", "cr-tx-fail-1", { files: { "keep.png": "PRECIOUS_BYTES" }, attachments: ["keep.png"] });
    runPublish("cr-tx-fail-init", [postFail], outputFail);
    const metaDirFail = path.join(outputFail, ".suntory");
    const keepRealPath = fs.realpathSync(path.join(outputFail, "posts", "cr-tx-fail", "keep.png"));
    const origRenameSync = fs.renameSync;
    fs.chmodSync(metaDirFail, 0o555);
    fs.renameSync = (src, dst) => {
      if (String(dst) === keepRealPath) {
        const err = new Error("simulated restore failure");
        err.code = "EACCES";
        throw err;
      }
      return origRenameSync(src, dst);
    };
    let threwFail = false;
    try {
      cleanupStaleAttachments({ outputRoot: outputFail, expected: [], managedUrlIds: ["cr-tx-fail"] });
    } catch {
      threwFail = true;
    } finally {
      fs.renameSync = origRenameSync;
      fs.chmodSync(metaDirFail, 0o755);
    }
    const survivingTxDirs = fs.readdirSync(outputFail).filter((name) => name.startsWith(".tx-"));
    const preservedPayload =
      survivingTxDirs.length === 1
        ? fs.readFileSync(path.join(outputFail, survivingTxDirs[0], "stale-0"), "utf8")
        : "";
    check("regression.cr.cleanup_restore_fail_throws", threwFail, true);
    check("regression.cr.cleanup_restore_fail_preserves_txdir", survivingTxDirs.length, 1);
    check("regression.cr.cleanup_restore_fail_preserves_bytes", preservedPayload, "PRECIOUS_BYTES");
  }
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
