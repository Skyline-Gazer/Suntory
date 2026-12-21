/**
 * Path classification for #154 CI scope routing (revision 3).
 */

import {
  isRegularBlobMode,
  readBlobUtf8,
  treeEntry,
} from "./ci-git-blob.mjs";
import {
  isEligibleDocumentationEdit,
  isEligibleRoutineProductEdit,
  isInertNewDocumentation,
} from "./ci-prose-routing.mjs";

export const ROUTINE_DEMO_POST_PREFIX = "src/content/posts/";
export const ROUTINE_CONTROL_POST = "src/content/posts/firefly.md";

const QUALIFYING_PREFIXES = [
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  "starter/",
  "scripts/",
  "tests/",
  ".github/",
  "openspec/",
  "astro.config.mjs",
  "playwright.config.ts",
  "src/layouts/",
  "src/pages/",
  "src/integration/",
  "src/lib/",
  "src/components/",
  "src/styles/",
  "public/",
  "bin/",
  "index.mjs",
  "index.d.ts",
];

const DOCS_PREFIXES = [
  "docs/",
  "CONTRIBUTING.md",
  "AGENTS.md",
  "CLAUDE.md",
];

const ACTIVE_OPENSPEC_PREFIX = "openspec/changes/simplify-decouple-ci/";

export function isArchiveNarrativePath(path) {
  return /^openspec\/changes\/archive\/[^/]+\/(proposal|design|tasks)\.md$/.test(
    path,
  );
}

export function pathShipsInPackage(path) {
  return path === "README.md" || path === "README.en.md";
}

export function pathTouchesQualifying(path) {
  if (path.startsWith(ACTIVE_OPENSPEC_PREFIX)) return true;
  if (isArchiveNarrativePath(path)) return false;
  if (pathShipsInPackage(path)) return true;
  return QUALIFYING_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(prefix),
  );
}

export function pathTouchesDocumentation(path) {
  if (path.startsWith(ACTIVE_OPENSPEC_PREFIX)) return false;
  if (path.startsWith("openspec/changes/archive/")) {
    return isArchiveNarrativePath(path);
  }
  return DOCS_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(prefix),
  );
}

export function pathTouchesRoutineProduct(path) {
  return (
    path.startsWith(ROUTINE_DEMO_POST_PREFIX) &&
    path.endsWith(".md") &&
    !path.includes("/.")
  );
}

/** Aggregate union of classes; broader scope wins. */
export function aggregateScopeClasses(classes) {
  if (classes.includes("release_candidate")) return "release_candidate";
  if (classes.includes("qualifying")) return "qualifying";
  if (classes.includes("routine_product")) return "routine_product";
  if (classes.includes("documentation")) return "documentation";
  return "unknown";
}

export function classifyPath(path, mode = "regular") {
  if (mode !== "regular" || path.includes("->")) {
    return "qualifying";
  }
  if (pathTouchesQualifying(path)) return "qualifying";
  if (pathTouchesRoutineProduct(path)) return "routine_product";
  if (pathTouchesDocumentation(path)) return "documentation";
  return "unknown";
}

/**
 * Conservative Git/blob-aware routing; falls back to qualifying on uncertainty.
 */
export function classifyEntry(entry, gitContext) {
  const { path, status } = entry;
  if (path.includes("->")) return "qualifying";
  if (status === "D") return "qualifying";
  if (status.startsWith("R") || status.startsWith("C")) return "qualifying";

  if (pathTouchesQualifying(path)) return "qualifying";
  if (path.startsWith("src/content/") && !pathTouchesRoutineProduct(path)) {
    return "qualifying";
  }

  const docCandidate = pathTouchesDocumentation(path);
  const routineCandidate = pathTouchesRoutineProduct(path);
  if (!docCandidate && !routineCandidate) return "unknown";

  const { cwd, oldCommit, newCommit } = gitContext ?? {};
  if (!cwd || !newCommit) {
    return classifyPath(path, status === "D" ? "deleted" : "regular");
  }

  try {
    const oldEntry = oldCommit ? treeEntry(cwd, oldCommit, path) : null;
    const newEntry = treeEntry(cwd, newCommit, path);

    if (status === "A" || status.startsWith("A")) {
      if (!docCandidate) return "qualifying";
      if (oldEntry) return "qualifying";
      if (!newEntry || !isRegularBlobMode(newEntry.mode)) return "qualifying";
      const content = readBlobUtf8(cwd, newEntry.sha);
      return isInertNewDocumentation(path, content)
        ? "documentation"
        : "qualifying";
    }

    if (!oldEntry || !newEntry) return "qualifying";
    if (
      !isRegularBlobMode(oldEntry.mode) ||
      !isRegularBlobMode(newEntry.mode)
    ) {
      return "qualifying";
    }
    const oldContent = readBlobUtf8(cwd, oldEntry.sha);
    const newContent = readBlobUtf8(cwd, newEntry.sha);

    if (routineCandidate) {
      return isEligibleRoutineProductEdit(oldContent, newContent)
        ? "routine_product"
        : "qualifying";
    }
    if (docCandidate) {
      return isEligibleDocumentationEdit(oldContent, newContent, path)
        ? "documentation"
        : "qualifying";
    }
  } catch {
    return "qualifying";
  }

  return "qualifying";
}
