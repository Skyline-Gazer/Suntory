/**
 * Conservative prose eligibility checks for #154 documentation shortcuts.
 */

const STRUCTURAL_LINE =
  /^(#{1,6}\s|[-*+]\s|\d+\.\s|>\s|```|---\s*$|\s*\|)/;

const FORBIDDEN_MARKUP =
  /(```|::\w+|import\s+|export\s+|from\s+['"]|<[a-zA-Z/]|!\[|\[[^\]]+\]\(|@\w+|<script|<%|\{%)/;

function splitFrontmatter(text) {
  if (!text.startsWith("---\n")) {
    return { frontmatter: "", body: text };
  }
  const end = text.indexOf("\n---\n", 4);
  if (end < 0) {
    return null;
  }
  return {
    frontmatter: text.slice(0, end + 5),
    body: text.slice(end + 5),
  };
}

function isPlainProseLine(line) {
  if (line.trim() === "") return true;
  if (STRUCTURAL_LINE.test(line)) return false;
  if (FORBIDDEN_MARKUP.test(line)) return false;
  return true;
}

export function isInertNewDocumentation(path, content) {
  if (!path.endsWith(".md")) return false;
  if (path.startsWith("src/content/")) return false;
  const parsed = splitFrontmatter(content);
  if (parsed === null) return false;
  if (parsed.frontmatter) return false;
  const body = parsed.body;
  if (FORBIDDEN_MARKUP.test(body)) return false;
  const lines = body.split("\n");
  return lines.every(isPlainProseLine);
}

function bodiesEligibleForProseEdit(oldContent, newContent, requireFrontmatter = false) {
  const oldParts = splitFrontmatter(oldContent);
  const newParts = splitFrontmatter(newContent);
  if (oldParts === null || newParts === null) return false;
  const oldHasFm = oldParts.frontmatter.length > 0;
  const newHasFm = newParts.frontmatter.length > 0;
  if (requireFrontmatter && (!oldHasFm || !newHasFm)) return false;
  if (oldParts.frontmatter !== newParts.frontmatter) return false;

  const oldLines = oldParts.body.split("\n");
  const newLines = newParts.body.split("\n");
  if (oldLines.length !== newLines.length) return false;

  let changedPlain = 0;
  for (let i = 0; i < oldLines.length; i += 1) {
    if (oldLines[i] === newLines[i]) continue;
    if (!isPlainProseLine(oldLines[i]) || !isPlainProseLine(newLines[i])) {
      return false;
    }
    changedPlain += 1;
  }
  return changedPlain > 0;
}

export function isEligibleDocumentationEdit(oldContent, newContent, path) {
  if (path.startsWith("openspec/changes/archive/")) {
    return bodiesEligibleForProseEdit(oldContent, newContent, false);
  }
  return bodiesEligibleForProseEdit(oldContent, newContent, false);
}

export function isEligibleRoutineProductEdit(oldContent, newContent) {
  return bodiesEligibleForProseEdit(oldContent, newContent, true);
}
