// Build-time Page Bundle attachment containment for the suntory-theme candidate (W1).
//
// Contract: ICR-OD-05 Option A. Eligible leaf-bundle attachments are copied to
// `posts/<urlId>/<file>` (locale prefixes live inside `urlId`). Every reference
// passes a lexical check and a realpath containment check before any output is
// written. Private/draft/scheduled/expired/legacy entries copy zero bytes.
// Contained symlinks inside the content root are allowed and deduplicated by
// realpath; escaping symlinks and symlinked bundle roots fail closed. Output
// collisions fail closed. A manifest records exactly which files this module
// wrote so stale artifacts can be removed without touching unrelated build
// output such as the rendered `index.html`.
//
// Dependency boundary: Node built-ins plus the candidate's own `publication.js`
// and `legacy.js`. No Astro virtual module, no npm dependency, so the module can
// be exercised in plain Node and wired into `index.js` by W2.
//
// Concurrency boundary: the lstat/realpath checks are not atomic against a
// concurrent process swapping an ancestor for a symlink. Callers own the build
// tree; this module never writes outside `outputRoot` and never follows an
// output symlink.

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { legacyMarker } from "./legacy.js";
import { publicationOf } from "./publication.js";

export const MANIFEST_VERSION = 1;
export const OUTPUT_PREFIX = "posts";
export const DEFAULT_MANIFEST_RELATIVE = ".suntory/attachments-manifest.json";

const MAX_DECODE_PASSES = 3;
const MARKDOWN_EXTENSION = /\.(md|mdx|markdown)$/i;

function formatAttachmentError(code, detail) {
  const parts = [`[${code}]`];
  if (detail.path !== undefined) parts.push(`path=${JSON.stringify(String(detail.path))}`);
  if (detail.expected !== undefined) parts.push(`expected=${detail.expected}`);
  if (detail.actual !== undefined) parts.push(`actual=${detail.actual}`);
  parts.push(`fix=${detail.fix ?? "reject the attachment reference; no build output is written"}`);
  return parts.join(" ");
}

export class AttachmentError extends Error {
  constructor(code, detail = {}) {
    super(formatAttachmentError(code, detail));
    this.name = "AttachmentError";
    this.code = code;
    this.detail = detail;
  }
}

// --- path predicates --------------------------------------------------------

function isWithin(root, target) {
  const relative = path.relative(root, target);
  return relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative));
}

function lstatOrNull(candidate) {
  try {
    return fs.lstatSync(candidate);
  } catch (error) {
    if (error?.code === "ENOENT" || error?.code === "ENOTDIR") return null;
    throw error;
  }
}

function normalizeRelative(value) {
  return value
    .split("/")
    .filter((segment) => segment !== "" && segment !== ".")
    .join("/");
}

function escapeCodeOf(value) {
  if (typeof value !== "string" || value.length === 0) return "ATTACHMENT_EMPTY";
  if (value.includes("\0")) return "ATTACHMENT_NUL";
  if (value.includes("\\")) return "ATTACHMENT_BACKSLASH";
  if (path.posix.isAbsolute(value) || /^[A-Za-z]:/.test(value) || value.startsWith("//")) return "ATTACHMENT_ABSOLUTE";
  if (value.split("/").some((segment) => segment === "..")) return "ATTACHMENT_TRAVERSAL";

  // Percent-encoded escapes are rejected after decoding, repeatedly, so that
  // double-encoded traversal cannot slip through. A literal percent that is not
  // valid encoding is not an escape; resolution below uses the raw string.
  let decoded = value;
  for (let pass = 0; pass < MAX_DECODE_PASSES; pass += 1) {
    let next;
    try {
      next = decodeURIComponent(decoded);
    } catch {
      break;
    }
    if (next === decoded) break;
    decoded = next;
    if (decoded.includes("\0") || decoded.includes("\\")) return "ATTACHMENT_ENCODED_ESCAPE";
    if (path.posix.isAbsolute(decoded) || /^[A-Za-z]:/.test(decoded) || decoded.startsWith("//")) return "ATTACHMENT_ENCODED_ESCAPE";
    if (decoded.split("/").some((segment) => segment === "..")) return "ATTACHMENT_ENCODED_ESCAPE";
  }
  return null;
}

/**
 * Validate one caller-supplied attachment reference without touching the
 * filesystem. The returned `normalized` value is the raw (not percent-decoded)
 * relative path used for resolution, so a literal `%` filename still resolves.
 */
export function isSafeAttachmentReference(reference) {
  const code = escapeCodeOf(reference);
  if (code) return { ok: false, code };
  const normalized = normalizeRelative(reference);
  if (normalized === "") return { ok: false, code: "ATTACHMENT_EMPTY" };
  return { ok: true, normalized };
}

function assertSafeUrlId(urlId) {
  if (typeof urlId !== "string" || urlId.length === 0) throw new AttachmentError("ATTACHMENT_URLID", { urlId, expected: "non-empty relative url id", actual: "empty" });
  if (urlId.includes("\0") || urlId.includes("\\")) throw new AttachmentError("ATTACHMENT_URLID", { urlId, expected: "posix relative url id", actual: "contains a forbidden character" });
  if (path.posix.isAbsolute(urlId) || /^[A-Za-z]:/.test(urlId)) throw new AttachmentError("ATTACHMENT_URLID", { urlId, expected: "relative url id", actual: "absolute" });
  if (urlId.split("/").some((segment) => segment === "" || segment === "." || segment === "..")) {
    throw new AttachmentError("ATTACHMENT_URLID", { urlId, expected: "normalized relative url id", actual: "empty, dot or traversal segment" });
  }
  if (escapeCodeOf(urlId)) throw new AttachmentError("ATTACHMENT_URLID", { urlId, expected: "plain relative url id", actual: "encoded or escaping form" });
  return urlId;
}

// --- eligibility ------------------------------------------------------------

function eligibilityOf(entry, config) {
  const marker = legacyMarker(entry.data, entry.body);
  if (marker) return { eligible: false, reason: "legacy" };
  const publication = publicationOf(entry, config);
  if (publication.private) return { eligible: false, reason: "private" };
  if (publication.draft) return { eligible: false, reason: "draft" };
  if (publication.scheduled) return { eligible: false, reason: "scheduled" };
  if (publication.expired) return { eligible: false, reason: "expired" };
  if (publication.html !== true) return { eligible: false, reason: "ineligible" };
  return { eligible: true, reason: null };
}

// --- reference discovery ----------------------------------------------------

function attachmentReferencesOf(entry, bundleDir) {
  if (entry.attachments !== undefined) {
    if (!Array.isArray(entry.attachments)) {
      throw new AttachmentError("ATTACHMENT_REFERENCES", { path: entry.urlId, expected: "array of relative attachment paths", actual: typeof entry.attachments });
    }
    return entry.attachments.map((reference) => String(reference));
  }
  return fs
    .readdirSync(bundleDir, { withFileTypes: true })
    .filter((dirent) => !dirent.isDirectory() && !MARKDOWN_EXTENSION.test(dirent.name))
    .map((dirent) => dirent.name)
    .sort();
}

// --- validation -------------------------------------------------------------

function resolveBundleDir(entry, contentRoot) {
  if (typeof entry.file !== "string" || entry.file.length === 0) {
    throw new AttachmentError("ATTACHMENT_BUNDLE_MISSING", { path: entry.urlId, expected: "path to the bundle markdown file", actual: "absent" });
  }
  const file = path.isAbsolute(entry.file) ? entry.file : path.resolve(contentRoot, entry.file);
  return path.dirname(file);
}

/**
 * Validate entries and produce a deterministic copy plan without writing.
 * Throws AttachmentError on the first fail-closed violation.
 */
export function validateAttachments({ entries, contentRoot, config }) {
  if (!Array.isArray(entries)) throw new AttachmentError("ATTACHMENT_ENTRIES", { expected: "array of content entries", actual: typeof entries });
  if (typeof contentRoot !== "string" || contentRoot.length === 0) throw new AttachmentError("ATTACHMENT_CONTENT_ROOT", { expected: "content root path", actual: "absent" });
  if (config === null || typeof config !== "object") throw new AttachmentError("ATTACHMENT_CONFIG", { expected: "publication config", actual: typeof config });

  const contentRootResolved = path.resolve(contentRoot);
  const contentRootStat = lstatOrNull(contentRootResolved);
  if (!contentRootStat || contentRootStat.isSymbolicLink() || !contentRootStat.isDirectory()) {
    throw new AttachmentError("ATTACHMENT_CONTENT_ROOT", {
      path: contentRoot,
      expected: "real directory",
      actual: !contentRootStat ? "absent" : contentRootStat.isSymbolicLink() ? "symlink" : "not a directory",
    });
  }
  const contentRootReal = fs.realpathSync(contentRootResolved);

  const planEntries = [];
  const files = [];
  const deduplicated = [];
  const outputMap = new Map();

  for (const entry of [...entries].sort((a, b) => String(a.urlId).localeCompare(String(b.urlId)))) {
    const urlId = assertSafeUrlId(entry.urlId);
    const eligibility = eligibilityOf(entry, config);
    if (!eligibility.eligible) {
      planEntries.push({ urlId, eligible: false, reason: eligibility.reason, files: [], deduplicated: [] });
      continue;
    }

    const bundleDir = resolveBundleDir(entry, contentRootResolved);
    const bundleStat = lstatOrNull(bundleDir);
    if (!bundleStat) throw new AttachmentError("ATTACHMENT_BUNDLE_MISSING", { path: entry.urlId, expected: "existing bundle directory", actual: "absent" });
    if (bundleStat.isSymbolicLink()) throw new AttachmentError("ATTACHMENT_SYMLINK_ROOT", { path: entry.urlId, expected: "real bundle directory", actual: "symlink" });
    if (!bundleStat.isDirectory()) throw new AttachmentError("ATTACHMENT_BUNDLE_MISSING", { path: entry.urlId, expected: "bundle directory", actual: "not a directory" });

    const bundleReal = fs.realpathSync(bundleDir);
    if (!isWithin(contentRootReal, bundleReal)) {
      throw new AttachmentError("ATTACHMENT_BUNDLE_ESCAPE", { path: entry.urlId, expected: "bundle inside the content root", actual: bundleReal });
    }

    const entryFiles = [];
    const entryDeduplicated = [];
    const seenRealpaths = new Map();
    for (const reference of attachmentReferencesOf(entry, bundleDir)) {
      const safety = isSafeAttachmentReference(reference);
      if (!safety.ok) {
        throw new AttachmentError(safety.code, { path: `${urlId}/${reference}`, expected: "contained relative attachment path", actual: "escaping reference" });
      }
      const relative = safety.normalized;
      const lexical = path.resolve(bundleReal, ...relative.split("/"));
      if (!isWithin(bundleReal, lexical)) {
        throw new AttachmentError("ATTACHMENT_TRAVERSAL", { path: `${urlId}/${reference}`, expected: "inside the bundle directory", actual: "outside" });
      }
      const targetStat = lstatOrNull(lexical);
      if (!targetStat) throw new AttachmentError("ATTACHMENT_MISSING", { path: `${urlId}/${reference}`, expected: "existing attachment file", actual: "absent" });

      let sourceReal;
      try {
        sourceReal = fs.realpathSync(lexical);
      } catch {
        throw new AttachmentError("ATTACHMENT_MISSING", { path: `${urlId}/${reference}`, expected: "resolvable attachment file", actual: "dangling symlink or unreadable path" });
      }
      if (!isWithin(contentRootReal, sourceReal)) {
        throw new AttachmentError("ATTACHMENT_SYMLINK_ESCAPE", { path: `${urlId}/${reference}`, expected: "realpath inside the content root", actual: sourceReal });
      }
      const sourceStat = fs.statSync(sourceReal);
      if (!sourceStat.isFile()) {
        throw new AttachmentError("ATTACHMENT_NOT_FILE", { path: `${urlId}/${reference}`, expected: "regular file", actual: sourceStat.isDirectory() ? "directory" : "not a regular file" });
      }

      const outputRelative = `${OUTPUT_PREFIX}/${urlId}/${relative}`;
      if (seenRealpaths.has(sourceReal)) {
        const record = { urlId, path: outputRelative, sourcePath: sourceReal, reference };
        entryDeduplicated.push(record);
        deduplicated.push(record);
        continue;
      }
      seenRealpaths.set(sourceReal, outputRelative);

      const record = { urlId, path: outputRelative, sourcePath: sourceReal, reference };
      const existing = outputMap.get(outputRelative);
      if (existing) {
        if (existing.sourcePath !== sourceReal) {
          throw new AttachmentError("ATTACHMENT_COLLISION", {
            path: outputRelative,
            expected: `single source for ${outputRelative}`,
            actual: `${existing.sourcePath} and ${sourceReal}`,
            fix: "make attachment destination paths unique across entries",
          });
        }
        entryDeduplicated.push(record);
        deduplicated.push(record);
        continue;
      }
      outputMap.set(outputRelative, record);
      entryFiles.push(record);
      files.push(record);
    }

    planEntries.push({ urlId, eligible: true, reason: null, files: entryFiles, deduplicated: entryDeduplicated });
  }

  files.sort((a, b) => a.path.localeCompare(b.path));
  deduplicated.sort((a, b) => a.path.localeCompare(b.path));
  return { entries: planEntries, files, deduplicated, contentRoot: contentRootReal };
}

// --- output containment -----------------------------------------------------

function containedOutputPath(outputRootReal, relative) {
  const safety = isSafeAttachmentReference(relative);
  if (!safety.ok || !safety.normalized.startsWith(`${OUTPUT_PREFIX}/`)) {
    throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: relative, expected: `relative path under ${OUTPUT_PREFIX}/`, actual: safety.ok ? "outside the managed prefix" : safety.code });
  }
  const absolute = path.resolve(outputRootReal, ...safety.normalized.split("/"));
  if (absolute === outputRootReal || !isWithin(outputRootReal, absolute)) {
    throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: relative, expected: "inside the output root", actual: "outside" });
  }
  return absolute;
}

function ensureContainedDirectory(outputRootReal, directory) {
  let current = directory;
  while (true) {
    const stat = lstatOrNull(current);
    if (stat) {
      if (stat.isSymbolicLink()) throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: directory, expected: "real output directory", actual: `symlink at ${current}` });
      const real = fs.realpathSync(current);
      if (!isWithin(outputRootReal, real)) throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: directory, expected: "inside the output root", actual: real });
      break;
    }
    const parent = path.dirname(current);
    if (parent === current) throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: directory, expected: "descendant of the output root", actual: "no existing ancestor" });
    current = parent;
  }
  fs.mkdirSync(directory, { recursive: true });
  const realAfter = fs.realpathSync(directory);
  if (!isWithin(outputRootReal, realAfter)) throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: directory, expected: "inside the output root", actual: realAfter });
}

function pruneEmptyDirectories(outputRootReal, startDirectory) {
  const postsRoot = path.join(outputRootReal, OUTPUT_PREFIX);
  let current = startDirectory;
  while (current !== postsRoot && isWithin(postsRoot, current)) {
    try {
      if (fs.readdirSync(current).length > 0) return;
      fs.rmdirSync(current);
    } catch {
      return;
    }
    current = path.dirname(current);
  }
}

function removeOutputFile(outputRootReal, relative) {
  const absolute = containedOutputPath(outputRootReal, relative);
  const stat = lstatOrNull(absolute);
  if (!stat) return;
  if (stat.isDirectory()) throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: relative, expected: "file or symlink", actual: "directory" });
  fs.unlinkSync(absolute);
  pruneEmptyDirectories(outputRootReal, path.dirname(absolute));
}

function underAnyPrefix(relative, prefixes) {
  return prefixes.some((prefix) => relative.startsWith(prefix));
}

// --- manifest ---------------------------------------------------------------

function resolveManifestPath(customPath, outputRootReal) {
  const candidate = customPath
    ? path.isAbsolute(customPath)
      ? path.resolve(customPath)
      : path.resolve(outputRootReal, customPath)
    : path.join(outputRootReal, ...DEFAULT_MANIFEST_RELATIVE.split("/"));
  if (!isWithin(outputRootReal, candidate) || candidate === outputRootReal) {
    throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: candidate, expected: "manifest inside the output root", actual: "outside" });
  }
  return candidate;
}

function readManifest(manifestPath, outputRootReal) {
  const stat = lstatOrNull(manifestPath);
  if (!stat) return [];
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", { path: manifestPath, expected: "regular manifest file", actual: stat.isSymbolicLink() ? "symlink" : "not a file" });
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch {
    throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", { path: manifestPath, expected: "valid JSON manifest", actual: "unparseable" });
  }
  if (parsed === null || typeof parsed !== "object" || parsed.version !== MANIFEST_VERSION || !Array.isArray(parsed.files)) {
    throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", { path: manifestPath, expected: `version ${MANIFEST_VERSION} manifest with files[]`, actual: "unexpected shape" });
  }
  const items = [];
  for (const item of parsed.files) {
    if (item === null || typeof item !== "object" || typeof item.path !== "string") {
      throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", { path: manifestPath, expected: "manifest entries with a string path", actual: "malformed entry" });
    }
    const safety = isSafeAttachmentReference(item.path);
    if (!safety.ok || !safety.normalized.startsWith(`${OUTPUT_PREFIX}/`)) {
      throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: item.path, expected: `manifest path under ${OUTPUT_PREFIX}/`, actual: safety.ok ? "outside the managed prefix" : safety.code });
    }
    items.push({
      path: safety.normalized,
      sha256: typeof item.sha256 === "string" ? item.sha256 : "",
      size: Number.isInteger(item.size) ? item.size : 0,
    });
  }
  return items;
}

function mergeManifest(kept, current) {
  const byPath = new Map();
  for (const item of kept) byPath.set(item.path, item);
  for (const item of current) byPath.set(item.path, item);
  return [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path));
}

function writeManifest(manifestPath, items) {
  const directory = path.dirname(manifestPath);
  fs.mkdirSync(directory, { recursive: true });
  const body = `${JSON.stringify({ version: MANIFEST_VERSION, files: items }, null, 2)}\n`;
  const temporary = `${manifestPath}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(temporary, body);
  fs.renameSync(temporary, manifestPath);
}

// --- publication ------------------------------------------------------------

/**
 * Copy the validated plan into `outputRoot`, then remove stale artifacts that
 * this module previously wrote under the same post prefixes. Returns the exact
 * copied/removed paths plus the plan so callers can log deterministic evidence.
 */
export function publishAttachments({ entries, contentRoot, outputRoot, config, manifestPath }) {
  if (typeof outputRoot !== "string" || outputRoot.length === 0) {
    throw new AttachmentError("ATTACHMENT_OUTPUT_ROOT", { expected: "output root path", actual: "absent" });
  }
  const plan = validateAttachments({ entries, contentRoot, config });

  fs.mkdirSync(outputRoot, { recursive: true });
  const outputRootReal = fs.realpathSync(path.resolve(outputRoot));
  const resolvedManifest = resolveManifestPath(manifestPath, outputRootReal);

  const expected = new Set(plan.files.map((file) => file.path));
  const managedPrefixes = plan.entries.map((entry) => `${OUTPUT_PREFIX}/${entry.urlId}/`);
  const prior = readManifest(resolvedManifest, outputRootReal);
  const stale = prior.filter((item) => !expected.has(item.path) && underAnyPrefix(item.path, managedPrefixes));

  const removed = [];
  for (const item of stale) {
    removeOutputFile(outputRootReal, item.path);
    removed.push(item.path);
  }
  removed.sort();

  const copied = [];
  for (const file of plan.files) {
    const destination = containedOutputPath(outputRootReal, file.path);
    ensureContainedDirectory(outputRootReal, path.dirname(destination));
    const existing = lstatOrNull(destination);
    if (existing && (existing.isSymbolicLink() || existing.isDirectory())) {
      throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: file.path, expected: "absent or regular output file", actual: existing.isSymbolicLink() ? "symlink" : "directory" });
    }
    fs.copyFileSync(file.sourcePath, destination);
    const body = fs.readFileSync(destination);
    copied.push({ path: file.path, sha256: cryptoHash(body), size: body.length });
  }

  const stalePaths = new Set(stale.map((item) => item.path));
  const kept = prior.filter((item) => !stalePaths.has(item.path));
  ensureContainedDirectory(outputRootReal, path.dirname(resolvedManifest));
  writeManifest(resolvedManifest, mergeManifest(kept, copied));

  return { copied, removed, deduplicated: plan.deduplicated, entries: plan.entries, files: plan.files };
}

/**
 * Remove previously copied artifacts that are no longer expected, restricted to
 * the supplied managed prefixes. Unrelated build output is never touched.
 */
export function cleanupStaleAttachments({ outputRoot, expected = [], managedPrefixes = [`${OUTPUT_PREFIX}/`], manifestPath }) {
  if (typeof outputRoot !== "string" || outputRoot.length === 0) {
    throw new AttachmentError("ATTACHMENT_OUTPUT_ROOT", { expected: "output root path", actual: "absent" });
  }
  const outputRootReal = fs.realpathSync(path.resolve(outputRoot));
  const resolvedManifest = resolveManifestPath(manifestPath, outputRootReal);
  const expectedSet = new Set(expected);
  const prior = readManifest(resolvedManifest, outputRootReal);
  const stale = prior.filter((item) => !expectedSet.has(item.path) && underAnyPrefix(item.path, managedPrefixes));

  const removed = [];
  for (const item of stale) {
    removeOutputFile(outputRootReal, item.path);
    removed.push(item.path);
  }
  removed.sort();

  const stalePaths = new Set(stale.map((item) => item.path));
  writeManifest(resolvedManifest, prior.filter((item) => !stalePaths.has(item.path)));
  return { removed };
}

function cryptoHash(body) {
  return createHash("sha256").update(body).digest("hex");
}
