/**
 * Path classification for #154 CI scope routing (revision 3).
 */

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
  "README.md",
  "README.en.md",
  "CONTRIBUTING.md",
  "AGENTS.md",
  "CLAUDE.md",
];

const ACTIVE_OPENSPEC_PREFIX = "openspec/changes/simplify-decouple-ci/";

export function pathTouchesQualifying(path) {
  if (path.startsWith(ACTIVE_OPENSPEC_PREFIX)) return true;
  return QUALIFYING_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(prefix),
  );
}

export function pathTouchesDocumentation(path) {
  if (path.startsWith(ACTIVE_OPENSPEC_PREFIX)) return false;
  if (path.startsWith("openspec/changes/archive/")) return true;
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
