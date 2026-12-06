// Build-time Page Bundle attachment containment for the suntory-theme candidate (W1).
//
// Contract: ICR-OD-05 Option A. Eligible leaf-bundle attachments are copied to
// `posts/<urlId>/<file>` (locale prefixes live inside `urlId`). Every reference
// passes a lexical check and a realpath containment check before any output is
// written. Private/draft/scheduled/expired/legacy entries copy zero bytes, and
// symlinks into protected/ineligible bundles fail closed. Contained symlinks
// inside the content root (outside ineligible bundles) are allowed and
// deduplicated by realpath; escaping symlinks and symlinked bundle roots fail
// closed. Exact, case-only, ancestor/descendant, manifest, and unmanaged-output
// collisions fail closed. Publication is serialized per output root via an
// exclusive lockfile and executes transactionally with rollback on failure.
//
// Dependency boundary: Node built-ins plus the candidate's own `publication.js`
// and `legacy.js`. No Astro virtual module, no npm dependency, so the module can
// be exercised in plain Node and wired into `index.js` by W2.

import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { legacyMarker } from "./legacy.js";
import { publicationOf } from "./publication.js";

export const MANIFEST_VERSION = 1;
export const OUTPUT_PREFIX = "posts";
export const DEFAULT_MANIFEST_RELATIVE = ".suntory/attachments-manifest.json";

const MAX_DECODE_PASSES = 3;
const MARKDOWN_EXTENSION = /\.(md|mdx|markdown)$/i;
const BUNDLE_INDEX_FILES = ["index.md", "index.mdx", "index.markdown"];
const BUNDLE_INDEX_SET = new Set(BUNDLE_INDEX_FILES);
const SHA256_HEX = /^[0-9a-f]{64}$/;
const CHUNK_SIZE = 64 * 1024;
const O_NOFOLLOW = fs.constants.O_NOFOLLOW ?? 0;
const O_NONBLOCK = fs.constants.O_NONBLOCK ?? 0;
const O_RDONLY_SAFE = fs.constants.O_RDONLY | O_NOFOLLOW | O_NONBLOCK;
const DEFAULT_LOCK_TIMEOUT_MS = 5000;
const LOCK_POLL_MS = 15;
const SLEEP_BUFFER = new Int32Array(new SharedArrayBuffer(4));

function compareCodeUnits(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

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

function properAncestorPrefixes(posixPath) {
  const segments = posixPath.split("/");
  const prefixes = [];
  for (let index = 1; index < segments.length; index += 1) {
    prefixes.push(segments.slice(0, index).join("/"));
  }
  return prefixes;
}

function assertNoPathHierarchyCollision(paths, candidatePath, label = "attachment destination") {
  const lowerSet = new Set(paths.map((item) => item.toLowerCase()));
  const checkOne = (value) => {
    const lower = value.toLowerCase();
    for (const prefix of properAncestorPrefixes(lower)) {
      if (lowerSet.has(prefix)) {
        throw new AttachmentError("ATTACHMENT_COLLISION", {
          path: value,
          expected: `non-overlapping ${label} paths`,
          actual: `${prefix} is an ancestor of ${value}`,
          fix: "make attachment and manifest paths non-overlapping (no file/directory or case-only collisions)",
        });
      }
    }
  };

  if (candidatePath !== undefined) {
    const candidateLower = candidatePath.toLowerCase();
    if (lowerSet.has(candidateLower)) {
      throw new AttachmentError("ATTACHMENT_COLLISION", {
        path: candidatePath,
        expected: `unique ${label} path`,
        actual: `collides with ${candidatePath}`,
        fix: "choose a manifest path that does not collide with any attachment destination",
      });
    }
    checkOne(candidatePath);
    for (const existing of paths) {
      if (existing.toLowerCase().startsWith(`${candidateLower}/`)) {
        throw new AttachmentError("ATTACHMENT_COLLISION", {
          path: candidatePath,
          expected: `non-overlapping ${label} path`,
          actual: `${candidatePath} is an ancestor of ${existing}`,
          fix: "choose a manifest path that does not overlap any attachment destination",
        });
      }
    }
    return;
  }

  for (const item of paths) checkOne(item);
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

function isLeafBundleFile(filePath) {
  return typeof filePath === "string" && filePath.length > 0 && BUNDLE_INDEX_SET.has(path.basename(filePath).toLowerCase());
}

function hasBundleMarkdown(directory) {
  let entries;
  try {
    entries = fs.readdirSync(directory, { withFileTypes: true });
  } catch {
    // Fail closed: if an unverified directory cannot be listed, we cannot prove
    // it is not a protected bundle.
    return true;
  }
  for (const dirent of entries) {
    if (BUNDLE_INDEX_SET.has(dirent.name.toLowerCase()) && (dirent.isFile() || dirent.isSymbolicLink())) {
      return true;
    }
  }
  return false;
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
    .sort(compareCodeUnits);
}

// --- validation -------------------------------------------------------------

function resolveBundleDir(entry, contentRoot) {
  if (typeof entry.file !== "string" || entry.file.length === 0) {
    throw new AttachmentError("ATTACHMENT_BUNDLE_MISSING", { path: entry.urlId, expected: "path to the bundle markdown file", actual: "absent" });
  }
  if (!isLeafBundleFile(entry.file)) return null;
  const file = path.isAbsolute(entry.file) ? entry.file : path.resolve(contentRoot, entry.file);
  return path.dirname(file);
}

function assertNotProtectedTarget(sourceReal, bundleReal, contentRootReal, eligibleBundleReals, ineligibleBundleReals, referencePath) {
  for (const protectedDir of ineligibleBundleReals) {
    if (isWithin(protectedDir, sourceReal)) {
      throw new AttachmentError("ATTACHMENT_PROTECTED_TARGET", {
        path: referencePath,
        expected: "attachment outside ineligible or protected bundles",
        actual: sourceReal,
        fix: "do not reference or symlink assets belonging to private, draft, scheduled, expired, or legacy-protected bundles",
      });
    }
  }

  let current = path.dirname(sourceReal);
  while (current !== contentRootReal && isWithin(contentRootReal, current)) {
    if (current === bundleReal) break;
    if (ineligibleBundleReals.has(current)) {
      throw new AttachmentError("ATTACHMENT_PROTECTED_TARGET", {
        path: referencePath,
        expected: "attachment outside ineligible or protected bundles",
        actual: sourceReal,
      });
    }
    if (!eligibleBundleReals.has(current) && hasBundleMarkdown(current)) {
      throw new AttachmentError("ATTACHMENT_PROTECTED_TARGET", {
        path: referencePath,
        expected: "attachment outside unverified or protected bundles",
        actual: sourceReal,
        fix: "place shared assets outside bundle directories or in an eligible published bundle",
      });
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
}

function validateMaxFileBytes(maxFileBytes) {
  if (maxFileBytes === undefined) return Number.POSITIVE_INFINITY;
  if (maxFileBytes === Number.POSITIVE_INFINITY) return Number.POSITIVE_INFINITY;
  if (typeof maxFileBytes !== "number" || !Number.isInteger(maxFileBytes) || maxFileBytes < 0) {
    throw new AttachmentError("ATTACHMENT_CONFIG", { expected: "non-negative integer maxFileBytes", actual: String(maxFileBytes) });
  }
  return maxFileBytes;
}

/**
 * Validate entries and produce a deterministic copy plan without writing.
 * Throws AttachmentError on the first fail-closed violation.
 */
export function validateAttachments({ entries, contentRoot, config, maxFileBytes }) {
  if (!Array.isArray(entries)) throw new AttachmentError("ATTACHMENT_ENTRIES", { expected: "array of content entries", actual: typeof entries });
  if (typeof contentRoot !== "string" || contentRoot.length === 0) throw new AttachmentError("ATTACHMENT_CONTENT_ROOT", { expected: "content root path", actual: "absent" });
  if (config === null || typeof config !== "object") throw new AttachmentError("ATTACHMENT_CONFIG", { expected: "publication config", actual: typeof config });
  const byteLimit = validateMaxFileBytes(maxFileBytes);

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

  const sortedEntries = [...entries].sort((a, b) => compareCodeUnits(String(a.urlId), String(b.urlId)));
  const preparedEntries = [];
  const eligibleBundleReals = new Set();
  const ineligibleBundleReals = new Set();

  // Pass 1: classify eligibility and collect leaf-bundle realpaths so
  // cross-bundle symlink checks know every ineligible/protected bundle up
  // front. Flat non-bundle markdown posts never claim their parent directory.
  for (const entry of sortedEntries) {
    const urlId = assertSafeUrlId(entry.urlId);
    const eligibility = eligibilityOf(entry, config);
    if (!eligibility.eligible) {
      if (isLeafBundleFile(entry.file)) {
        const maybeDir = resolveBundleDir(entry, contentRootResolved);
        const maybeStat = maybeDir ? lstatOrNull(maybeDir) : null;
        if (maybeStat && maybeStat.isDirectory() && !maybeStat.isSymbolicLink()) {
          const maybeReal = fs.realpathSync(maybeDir);
          if (isWithin(contentRootReal, maybeReal)) ineligibleBundleReals.add(maybeReal);
        }
      }
      preparedEntries.push({ entry, urlId, eligibility, bundleDir: null, bundleReal: null });
      continue;
    }

    const bundleDir = resolveBundleDir(entry, contentRootResolved);
    if (bundleDir === null) {
      if (entry.attachments !== undefined) {
        if (!Array.isArray(entry.attachments)) {
          throw new AttachmentError("ATTACHMENT_REFERENCES", { path: entry.urlId, expected: "array of relative attachment paths", actual: typeof entry.attachments });
        }
        if (entry.attachments.length > 0) {
          throw new AttachmentError("ATTACHMENT_BUNDLE_MISSING", { path: entry.urlId, expected: "leaf bundle directory for attachments", actual: "flat markdown file" });
        }
      }
      preparedEntries.push({ entry, urlId, eligibility, bundleDir: null, bundleReal: null });
      continue;
    }

    const bundleStat = lstatOrNull(bundleDir);
    if (!bundleStat) throw new AttachmentError("ATTACHMENT_BUNDLE_MISSING", { path: entry.urlId, expected: "existing bundle directory", actual: "absent" });
    if (bundleStat.isSymbolicLink()) throw new AttachmentError("ATTACHMENT_SYMLINK_ROOT", { path: entry.urlId, expected: "real bundle directory", actual: "symlink" });
    if (!bundleStat.isDirectory()) throw new AttachmentError("ATTACHMENT_BUNDLE_MISSING", { path: entry.urlId, expected: "bundle directory", actual: "not a directory" });

    const bundleReal = fs.realpathSync(bundleDir);
    if (!isWithin(contentRootReal, bundleReal)) {
      throw new AttachmentError("ATTACHMENT_BUNDLE_ESCAPE", { path: entry.urlId, expected: "bundle inside the content root", actual: bundleReal });
    }
    eligibleBundleReals.add(bundleReal);
    preparedEntries.push({ entry, urlId, eligibility, bundleDir, bundleReal });
  }

  const planEntries = [];
  const files = [];
  const deduplicated = [];
  const outputMap = new Map();

  // Pass 2: validate attachment references, symlink containment, and collisions.
  for (const { entry, urlId, eligibility, bundleDir, bundleReal } of preparedEntries) {
    if (!eligibility.eligible) {
      planEntries.push({ urlId, eligible: false, reason: eligibility.reason, files: [], deduplicated: [] });
      continue;
    }
    if (bundleDir === null) {
      planEntries.push({ urlId, eligible: true, reason: null, files: [], deduplicated: [] });
      continue;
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
      assertNotProtectedTarget(sourceReal, bundleReal, contentRootReal, eligibleBundleReals, ineligibleBundleReals, `${urlId}/${reference}`);

      const sourceStat = fs.statSync(sourceReal);
      if (!sourceStat.isFile()) {
        throw new AttachmentError("ATTACHMENT_NOT_FILE", { path: `${urlId}/${reference}`, expected: "regular file", actual: sourceStat.isDirectory() ? "directory" : "not a regular file" });
      }
      if (sourceStat.size > byteLimit) {
        throw new AttachmentError("ATTACHMENT_TOO_LARGE", {
          path: `${urlId}/${reference}`,
          expected: `at most ${byteLimit} bytes`,
          actual: `${sourceStat.size} bytes`,
          fix: "reduce the attachment size or raise maxFileBytes",
        });
      }

      const outputRelative = `${OUTPUT_PREFIX}/${urlId}/${relative}`;
      const record = { urlId, path: outputRelative, sourcePath: sourceReal, reference };
      const outputKey = outputRelative.toLowerCase();
      const existing = outputMap.get(outputKey);
      if (existing) {
        if (existing.sourcePath !== sourceReal || existing.path !== outputRelative) {
          throw new AttachmentError("ATTACHMENT_COLLISION", {
            path: outputRelative,
            expected: `unique case-insensitive destination for ${outputRelative}`,
            actual: `${existing.path} (${existing.sourcePath}) and ${outputRelative} (${sourceReal})`,
            fix: "make attachment destination paths unique across entries (including case-only differences)",
          });
        }
        entryDeduplicated.push(record);
        deduplicated.push(record);
        continue;
      }
      if (seenRealpaths.has(sourceReal)) {
        entryDeduplicated.push(record);
        deduplicated.push(record);
        continue;
      }
      seenRealpaths.set(sourceReal, outputRelative);
      outputMap.set(outputKey, record);
      entryFiles.push(record);
      files.push(record);
    }

    planEntries.push({ urlId, eligible: true, reason: null, files: entryFiles, deduplicated: entryDeduplicated });
  }

  assertNoPathHierarchyCollision(files.map((file) => file.path));

  files.sort((a, b) => compareCodeUnits(a.path, b.path));
  deduplicated.sort((a, b) => compareCodeUnits(a.path, b.path));
  return { entries: planEntries, files, deduplicated, contentRoot: contentRootReal };
}

// --- output containment & safe I/O ------------------------------------------

function resolveAndValidateOutputRoot(outputRoot, { create = false } = {}) {
  if (typeof outputRoot !== "string" || outputRoot.length === 0) {
    throw new AttachmentError("ATTACHMENT_OUTPUT_ROOT", { expected: "output root path", actual: "absent" });
  }
  const resolved = path.resolve(outputRoot);
  const existing = lstatOrNull(resolved);
  if (existing) {
    if (existing.isSymbolicLink() || !existing.isDirectory()) {
      throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", {
        path: outputRoot,
        expected: "real output root directory",
        actual: existing.isSymbolicLink() ? "symlink" : "not a directory",
      });
    }
    return fs.realpathSync(resolved);
  }
  if (!create) {
    throw new AttachmentError("ATTACHMENT_OUTPUT_ROOT", { path: outputRoot, expected: "existing output root directory", actual: "absent" });
  }

  const missingSegments = [];
  let ancestor = resolved;
  while (true) {
    const stat = lstatOrNull(ancestor);
    if (stat) {
      if (stat.isSymbolicLink() || !stat.isDirectory()) {
        throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", {
          path: outputRoot,
          expected: "real ancestor directory",
          actual: stat.isSymbolicLink() ? `symlink at ${ancestor}` : `not a directory at ${ancestor}`,
        });
      }
      break;
    }
    const parent = path.dirname(ancestor);
    if (parent === ancestor) {
      throw new AttachmentError("ATTACHMENT_OUTPUT_ROOT", { path: outputRoot, expected: "valid output root path", actual: "no existing ancestor" });
    }
    missingSegments.unshift(path.basename(ancestor));
    ancestor = parent;
  }

  let current = ancestor;
  for (const segment of missingSegments) {
    current = path.join(current, segment);
    try {
      fs.mkdirSync(current);
    } catch (error) {
      if (error?.code !== "EEXIST") throw error;
    }
    const stat = lstatOrNull(current);
    if (!stat || stat.isSymbolicLink() || !stat.isDirectory()) {
      throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", {
        path: outputRoot,
        expected: "real output directory",
        actual: stat?.isSymbolicLink() ? `symlink at ${current}` : "not a directory",
      });
    }
  }
  return fs.realpathSync(resolved);
}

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

/**
 * Walk every ancestor component of `relativePosix` under `outputRootReal` and
 * verify each existing component is a real directory (not a symlink or file)
 * contained inside `outputRootReal`. When `createDirs` is true, missing
 * directory segments are created one by one and recorded in `createdDirs`.
 * Returns true if all ancestor directories exist after the check.
 */
function assertContainedAncestors(outputRootReal, relativePosix, { createDirs = false, createdDirs = null, removableFileSet = null } = {}) {
  const segments = relativePosix.split("/").filter((segment) => segment !== "" && segment !== ".");
  let current = outputRootReal;
  for (let index = 0; index < segments.length - 1; index += 1) {
    const segment = segments[index];
    if (segment === "..") {
      throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: relativePosix, expected: "contained relative path", actual: "traversal" });
    }
    current = path.join(current, segment);
    let stat = lstatOrNull(current);
    if (!stat) {
      if (!createDirs) return false;
      try {
        fs.mkdirSync(current);
        if (createdDirs) createdDirs.push(current);
      } catch (error) {
        if (error?.code !== "EEXIST") throw error;
      }
      stat = lstatOrNull(current);
    }
    if (!stat || stat.isSymbolicLink()) {
      throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", {
        path: relativePosix,
        expected: "real output directory",
        actual: stat?.isSymbolicLink() ? `symlink at ${current}` : "absent",
      });
    }
    if (!stat.isDirectory()) {
      if (!createDirs && removableFileSet && stat.isFile() && removableFileSet.has(current)) {
        return false;
      }
      throw new AttachmentError("ATTACHMENT_COLLISION", {
        path: relativePosix,
        expected: "directory ancestor",
        actual: `non-directory at ${current}`,
      });
    }
    const real = fs.realpathSync(current);
    if (!isWithin(outputRootReal, real)) {
      throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: relativePosix, expected: "inside the output root", actual: real });
    }
  }
  return true;
}

function pruneEmptyDirectories(outputRootReal, startDirectory, prunedDirs = null, stopDirs = null, txDir = null) {
  const postsRoot = path.join(outputRootReal, OUTPUT_PREFIX);
  let current = startDirectory;
  while (current !== postsRoot && isWithin(postsRoot, current)) {
    if (stopDirs && stopDirs.has(current)) return;
    try {
      const stat = lstatOrNull(current);
      if (!stat || stat.isSymbolicLink() || !stat.isDirectory()) return;
      const real = fs.realpathSync(current);
      if (!isWithin(postsRoot, real) || real === postsRoot) return;
      if (fs.readdirSync(current).length > 0) return;
      if (txDir && prunedDirs) {
        const backupPath = path.join(txDir, `dir-${prunedDirs.length}`);
        fs.renameSync(current, backupPath);
        prunedDirs.push({ originalPath: current, backupPath });
      } else {
        fs.rmdirSync(current);
        if (prunedDirs) prunedDirs.push({ originalPath: current, backupPath: null });
      }
    } catch {
      return;
    }
    current = path.dirname(current);
  }
}

function isDirectoryEmptiedByRemovals(dirAbs, removableAbsSet, outputRootReal) {
  const realDir = fs.realpathSync(dirAbs);
  if (!isWithin(outputRootReal, realDir)) {
    throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: dirAbs, expected: "directory inside output root", actual: realDir });
  }
  const entries = fs.readdirSync(dirAbs, { withFileTypes: true });
  let removedCount = 0;
  for (const dirent of entries) {
    const childAbs = path.join(dirAbs, dirent.name);
    if (dirent.isSymbolicLink()) {
      throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: childAbs, expected: "real file or directory", actual: "symlink" });
    }
    if (dirent.isDirectory()) {
      const sub = isDirectoryEmptiedByRemovals(childAbs, removableAbsSet, outputRootReal);
      if (!sub.emptied || sub.removedCount === 0) return { emptied: false, removedCount: 0 };
      removedCount += sub.removedCount;
    } else if (!removableAbsSet.has(childAbs)) {
      return { emptied: false, removedCount: 0 };
    } else {
      removedCount += 1;
    }
  }
  return { emptied: removedCount > 0, removedCount };
}

function writeAllSync(fd, buffer) {
  let offset = 0;
  while (offset < buffer.length) {
    const written = fs.writeSync(fd, buffer, offset, buffer.length - offset);
    if (written <= 0) throw new Error("short write");
    offset += written;
  }
}

function hashExistingRegularFile(filePath) {
  const fd = fs.openSync(filePath, O_RDONLY_SAFE);
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile()) {
      throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: filePath, expected: "regular file", actual: "not a regular file" });
    }
    const hash = createHash("sha256");
    const buffer = Buffer.allocUnsafe(CHUNK_SIZE);
    let size = 0;
    while (true) {
      const bytesRead = fs.readSync(fd, buffer, 0, CHUNK_SIZE, null);
      if (bytesRead === 0) break;
      hash.update(bytesRead === CHUNK_SIZE ? buffer : buffer.subarray(0, bytesRead));
      size += bytesRead;
    }
    return { sha256: hash.digest("hex"), size, nlink: stat.nlink };
  } finally {
    fs.closeSync(fd);
  }
}

function stageCopyToTemp(sourceReal, targetDir, byteLimit, referencePath) {
  const srcFd = fs.openSync(sourceReal, O_RDONLY_SAFE);
  let dstFd = null;
  const tempPath = path.join(targetDir, `.suntory-tmp-${process.pid}-${randomBytes(12).toString("hex")}`);
  try {
    const srcStat = fs.fstatSync(srcFd);
    if (!srcStat.isFile()) {
      throw new AttachmentError("ATTACHMENT_NOT_FILE", { path: referencePath, expected: "regular file", actual: "not a regular file" });
    }
    if (srcStat.size > byteLimit) {
      throw new AttachmentError("ATTACHMENT_TOO_LARGE", { path: referencePath, expected: `at most ${byteLimit} bytes`, actual: `${srcStat.size} bytes` });
    }
    dstFd = fs.openSync(tempPath, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | O_NOFOLLOW, 0o644);
    const hash = createHash("sha256");
    const buffer = Buffer.allocUnsafe(CHUNK_SIZE);
    let totalBytes = 0;
    while (true) {
      const bytesRead = fs.readSync(srcFd, buffer, 0, CHUNK_SIZE, null);
      if (bytesRead === 0) break;
      totalBytes += bytesRead;
      if (totalBytes > byteLimit) {
        throw new AttachmentError("ATTACHMENT_TOO_LARGE", { path: referencePath, expected: `at most ${byteLimit} bytes`, actual: `exceeded ${byteLimit} bytes` });
      }
      const slice = bytesRead === CHUNK_SIZE ? buffer : buffer.subarray(0, bytesRead);
      hash.update(slice);
      writeAllSync(dstFd, slice);
    }
    fs.closeSync(dstFd);
    dstFd = null;
    return { tempPath, sha256: hash.digest("hex"), size: totalBytes };
  } catch (error) {
    if (dstFd !== null) {
      try {
        fs.closeSync(dstFd);
      } catch {}
    }
    try {
      fs.unlinkSync(tempPath);
    } catch {}
    throw error;
  } finally {
    fs.closeSync(srcFd);
  }
}

function writeAtomicNoFollow(targetPath, body) {
  const directory = path.dirname(targetPath);
  const tempPath = path.join(directory, `.suntory-manifest-${process.pid}-${randomBytes(12).toString("hex")}.tmp`);
  let fd = null;
  try {
    fd = fs.openSync(tempPath, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | O_NOFOLLOW, 0o644);
    writeAllSync(fd, Buffer.from(body, "utf8"));
    fs.closeSync(fd);
    fd = null;
    const existing = lstatOrNull(targetPath);
    if (existing && (existing.isSymbolicLink() || existing.isDirectory())) {
      throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", {
        path: targetPath,
        expected: "absent or regular manifest file",
        actual: existing.isSymbolicLink() ? "symlink" : "directory",
      });
    }
    fs.renameSync(tempPath, targetPath);
  } catch (error) {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {}
    }
    try {
      fs.unlinkSync(tempPath);
    } catch {}
    throw error;
  }
}

function withOutputLock(lockDir, timeoutMs, fn) {
  const limit = typeof timeoutMs === "number" && Number.isFinite(timeoutMs) && timeoutMs >= 0 ? timeoutMs : DEFAULT_LOCK_TIMEOUT_MS;
  const lockPath = path.join(lockDir, ".attachments.lock");
  const deadline = Date.now() + limit;
  let acquired = false;

  try {
    while (true) {
      try {
        const fd = fs.openSync(lockPath, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | O_NOFOLLOW, 0o600);
        acquired = true;
        try {
          writeAllSync(fd, Buffer.from(`${process.pid}\n${Date.now()}\n`, "utf8"));
        } finally {
          fs.closeSync(fd);
        }
        break;
      } catch (error) {
        if (!acquired && error?.code === "EEXIST") {
          if (Date.now() >= deadline) {
            throw new AttachmentError("ATTACHMENT_LOCK_TIMEOUT", {
              path: lockPath,
              expected: "exclusive publication lock",
              actual: "lock held by another process",
              fix: "wait for the concurrent build to finish or remove a stale lockfile",
            });
          }
          Atomics.wait(SLEEP_BUFFER, 0, 0, LOCK_POLL_MS);
          continue;
        }
        throw error;
      }
    }

    return fn();
  } finally {
    if (acquired) {
      try {
        fs.unlinkSync(lockPath);
      } catch {}
    }
  }
}

function underAnyPrefix(relative, prefixes) {
  return prefixes.some((prefix) => relative.startsWith(prefix));
}

// --- manifest ---------------------------------------------------------------

function resolveManifestPath(customPath, outputRootReal) {
  if (customPath && path.sep === "/" && String(customPath).includes("\\")) {
    throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", {
      path: String(customPath),
      expected: "POSIX manifest path without backslashes",
      actual: "contains backslash",
    });
  }
  const candidate = customPath
    ? path.isAbsolute(customPath)
      ? path.resolve(customPath)
      : path.resolve(outputRootReal, customPath)
    : path.join(outputRootReal, ...DEFAULT_MANIFEST_RELATIVE.split("/"));
  if (!isWithin(outputRootReal, candidate) || candidate === outputRootReal) {
    throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: candidate, expected: "manifest inside the output root", actual: "outside" });
  }
  const relative = path.relative(outputRootReal, candidate).split(path.sep).join("/");
  return { absolute: candidate, relative };
}

function readManifest(manifestInfo, outputRootReal) {
  const ancestorsExist = assertContainedAncestors(outputRootReal, manifestInfo.relative, { createDirs: false });
  if (!ancestorsExist) return [];

  const stat = lstatOrNull(manifestInfo.absolute);
  if (!stat) return [];
  if (stat.isSymbolicLink() || !stat.isFile()) {
    throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", {
      path: manifestInfo.absolute,
      expected: "regular manifest file",
      actual: stat.isSymbolicLink() ? "symlink" : "not a file",
    });
  }

  let raw;
  const fd = fs.openSync(manifestInfo.absolute, O_RDONLY_SAFE);
  try {
    const fstat = fs.fstatSync(fd);
    if (!fstat.isFile()) {
      throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", { path: manifestInfo.absolute, expected: "regular manifest file", actual: "not a file" });
    }
    raw = fs.readFileSync(fd, "utf8");
  } finally {
    fs.closeSync(fd);
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", { path: manifestInfo.absolute, expected: "valid JSON manifest", actual: "unparseable" });
  }
  if (parsed === null || typeof parsed !== "object" || parsed.version !== MANIFEST_VERSION || !Array.isArray(parsed.files)) {
    throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", { path: manifestInfo.absolute, expected: `version ${MANIFEST_VERSION} manifest with files[]`, actual: "unexpected shape" });
  }

  const items = [];
  const seenLower = new Set();
  for (const item of parsed.files) {
    if (item === null || typeof item !== "object" || typeof item.path !== "string") {
      throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", { path: manifestInfo.absolute, expected: "manifest entries with a string path", actual: "malformed entry" });
    }
    const safety = isSafeAttachmentReference(item.path);
    if (!safety.ok || !safety.normalized.startsWith(`${OUTPUT_PREFIX}/`)) {
      throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: item.path, expected: `manifest path under ${OUTPUT_PREFIX}/`, actual: safety.ok ? "outside the managed prefix" : safety.code });
    }
    if (typeof item.sha256 !== "string" || !SHA256_HEX.test(item.sha256)) {
      throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", { path: manifestInfo.absolute, expected: "64-char hex sha256 digest", actual: String(item.sha256) });
    }
    if (!Number.isInteger(item.size) || item.size < 0) {
      throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", { path: manifestInfo.absolute, expected: "non-negative integer size", actual: String(item.size) });
    }
    if (typeof item.urlId !== "string" || item.urlId.length === 0) {
      throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", { path: manifestInfo.absolute, expected: "non-empty owning urlId", actual: String(item.urlId) });
    }
    try {
      assertSafeUrlId(item.urlId);
    } catch {
      throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", { path: manifestInfo.absolute, expected: "valid owning urlId", actual: item.urlId });
    }
    if (!safety.normalized.startsWith(`${OUTPUT_PREFIX}/${item.urlId}/`)) {
      throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", {
        path: manifestInfo.absolute,
        expected: `manifest path under ${OUTPUT_PREFIX}/${item.urlId}/`,
        actual: safety.normalized,
      });
    }
    const lower = safety.normalized.toLowerCase();
    if (seenLower.has(lower)) {
      throw new AttachmentError("ATTACHMENT_MANIFEST_CORRUPT", { path: manifestInfo.absolute, expected: "unique manifest paths", actual: safety.normalized });
    }
    seenLower.add(lower);
    items.push({
      path: safety.normalized,
      urlId: item.urlId,
      sha256: item.sha256,
      size: item.size,
    });
  }
  return items;
}

function mergeManifest(kept, current) {
  const byPath = new Map();
  for (const item of kept) byPath.set(item.path, item);
  for (const item of current) byPath.set(item.path, item);
  return [...byPath.values()].sort((a, b) => compareCodeUnits(a.path, b.path));
}

function writeManifest(manifestInfo, outputRootReal, items) {
  assertContainedAncestors(outputRootReal, manifestInfo.relative, { createDirs: true });
  const body = `${JSON.stringify({ version: MANIFEST_VERSION, files: items }, null, 2)}\n`;
  writeAtomicNoFollow(manifestInfo.absolute, body);
}

// --- publication ------------------------------------------------------------

function selectRemovableStale(staleItems, outputRootReal, { failOnMismatchUrlIds = null } = {}) {
  const removable = [];
  for (const item of staleItems) {
    const absolute = containedOutputPath(outputRootReal, item.path);
    const ancestorsExist = assertContainedAncestors(outputRootReal, item.path, { createDirs: false });
    if (!ancestorsExist) continue;
    const existing = lstatOrNull(absolute);
    if (!existing) continue;
    if (existing.isSymbolicLink() || !existing.isFile()) {
      throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", {
        path: item.path,
        expected: "regular managed file",
        actual: existing.isSymbolicLink() ? "symlink" : existing.isDirectory() ? "directory" : "non-regular file",
      });
    }
    const meta = hashExistingRegularFile(absolute);
    // Unlink/rename only removes this directory entry and never mutates any
    // other hard link's inode contents. Requiring exact size + sha256 match
    // proves this entry still holds our recorded attachment bytes while
    // ensuring private/removed posts never leave hard-linked files exposed.
    if (meta.size === item.size && meta.sha256 === item.sha256) {
      removable.push({ item, absolute });
    } else if (failOnMismatchUrlIds && failOnMismatchUrlIds.has(item.urlId)) {
      throw new AttachmentError("ATTACHMENT_OUTPUT_CONFLICT", {
        path: item.path,
        expected: `unmodified managed attachment (sha256=${item.sha256}, size=${item.size}) before private/ineligible transition`,
        actual: `modified on-disk file (sha256=${meta.sha256}, size=${meta.size}) would remain exposed`,
        fix: "remove or reconcile the modified file in outputRoot before publishing the private/ineligible transition",
      });
    }
  }
  return removable;
}

/**
 * Copy the validated plan into `outputRoot`, then remove stale artifacts that
 * this module previously wrote.
 *
 * Publication modes:
 * - `mode: "full"` (default): `entries` represents the full set of posts for
 *   `outputRoot`; any prior manifest item not in the current plan (including
 *   removed or renamed posts) is treated as stale.
 * - `mode: "partial"`: stale cleanup is scoped strictly to exact `urlId`
 *   matches present in `entries`, preserving omitted posts (including nested
 *   child posts) and their manifest records.
 */
export function publishAttachments({ entries, contentRoot, outputRoot, config, manifestPath, mode = "full", maxFileBytes, lockTimeoutMs }) {
  if (mode !== "full" && mode !== "partial") {
    throw new AttachmentError("ATTACHMENT_MODE", { expected: '"full" or "partial"', actual: String(mode) });
  }
  const byteLimit = validateMaxFileBytes(maxFileBytes);
  const plan = validateAttachments({ entries, contentRoot, config, maxFileBytes: byteLimit });

  const outputRootReal = resolveAndValidateOutputRoot(outputRoot, { create: true });
  const manifestInfo = resolveManifestPath(manifestPath, outputRootReal);

  // Reject any manifestPath colliding with a planned attachment destination.
  assertNoPathHierarchyCollision(
    plan.files.map((file) => file.path),
    manifestInfo.relative,
    "manifest/attachment",
  );

  const lockDir = outputRootReal;

  return withOutputLock(lockDir, lockTimeoutMs, () => {
    assertContainedAncestors(outputRootReal, manifestInfo.relative, { createDirs: true });
    const prior = readManifest(manifestInfo, outputRootReal);
    const priorByPath = new Map(prior.map((item) => [item.path, item]));
    const expected = new Set(plan.files.map((file) => file.path));

    let stale;
    let kept;
    const managedUrlIds = mode === "partial" ? new Set(plan.entries.map((entry) => entry.urlId)) : null;

    if (mode === "full") {
      stale = prior.filter((item) => !expected.has(item.path));
      const stalePaths = new Set(stale.map((item) => item.path));
      kept = prior.filter((item) => !stalePaths.has(item.path) && !expected.has(item.path));
    } else {
      // Reserve all manifest paths belonging to owners omitted from this
      // partial publish, even if `expected` contains the exact same path.
      const omittedPrior = prior.filter((item) => !managedUrlIds.has(item.urlId));
      stale = prior.filter((item) => !expected.has(item.path) && managedUrlIds.has(item.urlId));
      kept = omittedPrior;

      if (omittedPrior.length > 0) {
        const combinedPaths = [...omittedPrior.map((item) => item.path), ...plan.files.map((file) => file.path)];
        const lowerSeen = new Set();
        for (const p of combinedPaths) {
          const lower = p.toLowerCase();
          if (lowerSeen.has(lower)) {
            throw new AttachmentError("ATTACHMENT_COLLISION", {
              path: p,
              expected: "non-colliding path with omitted posts' attachments",
              actual: p,
              fix: "do not overwrite or reassign attachments owned by posts omitted from a partial publish",
            });
          }
          lowerSeen.add(lower);
        }
        assertNoPathHierarchyCollision(combinedPaths);
      }
    }

    // Verify stale ownership FIRST so destination preflight evaluates the tree
    // as it will look after verified removable stale files are cleared.
    const ineligibleUrlIds = new Set(plan.entries.filter((entry) => !entry.eligible).map((entry) => entry.urlId));
    const removableStale = selectRemovableStale(stale, outputRootReal, { failOnMismatchUrlIds: ineligibleUrlIds });
    const removableAbsSet = new Set(removableStale.map((entry) => entry.absolute));
    const removableStaleByLower = new Map(removableStale.map((entry) => [entry.item.path.toLowerCase(), entry]));

    // Preflight all planned destinations before mutating anything.
    const plannedDestinations = [];
    for (const file of plan.files) {
      const destination = containedOutputPath(outputRootReal, file.path);
      const ancestorsExist = assertContainedAncestors(outputRootReal, file.path, { createDirs: false, removableFileSet: removableAbsSet });
      let ownedExisting = false;
      if (ancestorsExist) {
        const existing = lstatOrNull(destination);
        if (existing) {
          if (existing.isSymbolicLink()) {
            throw new AttachmentError("ATTACHMENT_OUTPUT_ESCAPE", { path: file.path, expected: "absent or owned regular file", actual: "symlink" });
          }
          if (existing.isDirectory()) {
            const checkDir = isDirectoryEmptiedByRemovals(destination, removableAbsSet, outputRootReal);
            if (!checkDir.emptied) {
              throw new AttachmentError("ATTACHMENT_COLLISION", {
                path: file.path,
                expected: "absent or owned regular file",
                actual: "directory containing unmanaged or retained files",
              });
            }
          } else if (!existing.isFile()) {
            throw new AttachmentError("ATTACHMENT_COLLISION", { path: file.path, expected: "absent or owned regular file", actual: "non-file" });
          } else {
            const priorItem = priorByPath.get(file.path);
            const caseStale = !priorItem ? removableStaleByLower.get(file.path.toLowerCase()) : null;
            const caseStaleStat = caseStale ? lstatOrNull(caseStale.absolute) : null;
            // Require nlink === 1 on both stats: on a case-insensitive volume
            // both names resolve to the single directory entry (nlink === 1),
            // whereas two hard links differing by case on a case-sensitive
            // volume have nlink >= 2 and must be rejected as a collision.
            const isSameCaseInsensitiveStale =
              Boolean(caseStaleStat) &&
              existing.nlink === 1 &&
              caseStaleStat.nlink === 1 &&
              existing.dev === caseStaleStat.dev &&
              existing.ino === caseStaleStat.ino;

            if (isSameCaseInsensitiveStale) {
              // On case-insensitive filesystems, a case-only rename resolves to
              // the verified removable stale file that Phase 2 clears before
              // Phase 3 installs the new name.
              ownedExisting = false;
            } else {
              if (!priorItem || (managedUrlIds && !managedUrlIds.has(priorItem.urlId))) {
                throw new AttachmentError("ATTACHMENT_COLLISION", {
                  path: file.path,
                  expected: "absent or attachment-owned destination",
                  actual: priorItem ? `owned by omitted post ${priorItem.urlId}` : "existing unmanaged file",
                  fix: "remove the conflicting output or rename the attachment; rendered pages and omitted posts are never overwritten",
                });
              }
              const meta = hashExistingRegularFile(destination);
              if (meta.nlink > 1) {
                throw new AttachmentError("ATTACHMENT_COLLISION", {
                  path: file.path,
                  expected: "exclusively owned file (nlink=1)",
                  actual: `hard-linked file (nlink=${meta.nlink})`,
                });
              }
              if (meta.size !== priorItem.size || meta.sha256 !== priorItem.sha256) {
                throw new AttachmentError("ATTACHMENT_COLLISION", {
                  path: file.path,
                  expected: "unchanged attachment-owned file",
                  actual: "file modified outside attachment publisher",
                  fix: "do not overwrite files replaced by another build step",
                });
              }
              ownedExisting = true;
            }
          }
        }
      }
      plannedDestinations.push({ file, destination, ownedExisting });
    }

    // Transactional staging + commit with rollback on failure.
    const txDir = path.join(lockDir, `.tx-${process.pid}-${randomBytes(8).toString("hex")}`);
    fs.mkdirSync(txDir, { mode: 0o700 });
    const createdDirs = [];
    const prunedDirs = [];
    const staged = [];
    const removedBackups = [];
    const placed = [];
    let backupSeq = 0;

    try {
      // Phase 1: stage all new files into txDir without requiring the final
      // destination directory layout yet (allows file <-> directory reorg).
      for (const { file, destination, ownedExisting } of plannedDestinations) {
        const stagedFile = stageCopyToTemp(file.sourcePath, txDir, byteLimit, file.path);
        staged.push({
          file,
          destination,
          ownedExisting,
          tempPath: stagedFile.tempPath,
          record: { path: file.path, urlId: file.urlId, sha256: stagedFile.sha256, size: stagedFile.size },
          backupPath: null,
        });
      }

      // Phase 2: move removable stale files to txDir backup and prune only
      // directories emptied by those removals that are not required as
      // ancestors of planned attachments (preserving directory permissions).
      const requiredAncestorDirs = new Set();
      const postsRoot = path.join(outputRootReal, OUTPUT_PREFIX);
      for (const { destination } of plannedDestinations) {
        let ancestor = path.dirname(destination);
        while (ancestor !== postsRoot && isWithin(postsRoot, ancestor)) {
          requiredAncestorDirs.add(ancestor);
          ancestor = path.dirname(ancestor);
        }
      }
      for (const { item, absolute } of removableStale) {
        const backupPath = path.join(txDir, `stale-${backupSeq++}`);
        fs.renameSync(absolute, backupPath);
        removedBackups.push({ item, originalPath: absolute, backupPath });
      }
      for (const rem of removedBackups) {
        pruneEmptyDirectories(outputRootReal, path.dirname(rem.originalPath), prunedDirs, requiredAncestorDirs, txDir);
      }

      // Phase 3: create needed destination dirs, back up replaced owned files,
      // and atomically rename staged files into place.
      for (const entry of staged) {
        assertContainedAncestors(outputRootReal, entry.file.path, { createDirs: true, createdDirs });
        if (entry.ownedExisting && lstatOrNull(entry.destination)) {
          const backupPath = path.join(txDir, `replace-${backupSeq++}`);
          fs.renameSync(entry.destination, backupPath);
          entry.backupPath = backupPath;
        }
        fs.renameSync(entry.tempPath, entry.destination);
        entry.tempPath = null;
        placed.push(entry);
      }

      // Phase 4: commit manifest atomically.
      const copied = staged.map((entry) => entry.record);
      writeManifest(manifestInfo, outputRootReal, mergeManifest(kept, copied));

      // Post-commit cleanup (best effort).
      try {
        fs.rmSync(txDir, { recursive: true, force: true });
      } catch {}

      const removed = removedBackups.map((rem) => rem.item.path).sort(compareCodeUnits);
      return { copied, removed, deduplicated: plan.deduplicated, entries: plan.entries, files: plan.files };
    } catch (error) {
      // Rollback in reverse order so prior output, directories, and manifest
      // remain intact.
      for (const entry of [...placed].reverse()) {
        try {
          fs.unlinkSync(entry.destination);
        } catch {}
        if (entry.backupPath) {
          try {
            fs.renameSync(entry.backupPath, entry.destination);
            entry.backupPath = null;
          } catch {}
        }
      }
      let restoreFailed = false;
      for (const entry of staged) {
        if (entry.tempPath) {
          try {
            fs.unlinkSync(entry.tempPath);
          } catch {}
        }
        if (entry.backupPath) {
          try {
            fs.renameSync(entry.backupPath, entry.destination);
          } catch {
            restoreFailed = true;
          }
        }
      }
      for (const dir of [...createdDirs].reverse()) {
        try {
          if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
        } catch {}
      }
      for (const dir of [...prunedDirs].reverse()) {
        try {
          if (dir.backupPath) fs.renameSync(dir.backupPath, dir.originalPath);
          else fs.mkdirSync(dir.originalPath);
        } catch {
          restoreFailed = true;
        }
      }
      for (const rem of [...removedBackups].reverse()) {
        try {
          fs.renameSync(rem.backupPath, rem.originalPath);
        } catch {
          restoreFailed = true;
        }
      }
      if (!restoreFailed) {
        try {
          fs.rmSync(txDir, { recursive: true, force: true });
        } catch {}
      }
      throw error;
    }
  });
}

/**
 * Remove previously copied artifacts that are no longer expected, restricted to
 * the supplied `managedUrlIds` (exact owner match) or `managedPrefixes`.
 * Unrelated or externally modified build output is never touched.
 */
export function cleanupStaleAttachments({ outputRoot, expected = [], managedPrefixes = [`${OUTPUT_PREFIX}/`], managedUrlIds, manifestPath, lockTimeoutMs }) {
  const outputRootReal = resolveAndValidateOutputRoot(outputRoot, { create: false });
  const manifestInfo = resolveManifestPath(manifestPath, outputRootReal);
  const lockDir = outputRootReal;

  return withOutputLock(lockDir, lockTimeoutMs, () => {
    assertContainedAncestors(outputRootReal, manifestInfo.relative, { createDirs: true });
    const expectedSet = new Set(expected);
    const prior = readManifest(manifestInfo, outputRootReal);

    let stale;
    if (Array.isArray(managedUrlIds)) {
      const ownerSet = new Set(managedUrlIds);
      stale = prior.filter((item) => !expectedSet.has(item.path) && ownerSet.has(item.urlId));
    } else {
      stale = prior.filter((item) => !expectedSet.has(item.path) && underAnyPrefix(item.path, managedPrefixes));
    }

    const removableStale = selectRemovableStale(stale, outputRootReal);
    const txDir = path.join(lockDir, `.tx-${process.pid}-${randomBytes(8).toString("hex")}`);
    fs.mkdirSync(txDir, { mode: 0o700 });
    const removedBackups = [];
    let backupSeq = 0;

    try {
      for (const { item, absolute } of removableStale) {
        const backupPath = path.join(txDir, `stale-${backupSeq++}`);
        fs.renameSync(absolute, backupPath);
        removedBackups.push({ item, originalPath: absolute, backupPath });
      }

      const stalePaths = new Set(stale.map((item) => item.path));
      writeManifest(
        manifestInfo,
        outputRootReal,
        prior.filter((item) => !stalePaths.has(item.path)),
      );

      try {
        fs.rmSync(txDir, { recursive: true, force: true });
      } catch {}
      for (const rem of removedBackups) {
        pruneEmptyDirectories(outputRootReal, path.dirname(rem.originalPath));
      }

      const removed = removedBackups.map((rem) => rem.item.path).sort(compareCodeUnits);
      return { removed };
    } catch (error) {
      let restoreFailed = false;
      for (const rem of [...removedBackups].reverse()) {
        try {
          fs.renameSync(rem.backupPath, rem.originalPath);
        } catch {
          restoreFailed = true;
        }
      }
      if (!restoreFailed) {
        try {
          fs.rmSync(txDir, { recursive: true, force: true });
        } catch {}
      }
      throw error;
    }
  });
}
