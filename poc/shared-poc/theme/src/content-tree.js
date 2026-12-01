// Build-time fail-closed checks that Astro's content layer does not guarantee:
// duplicate ids, reserved slugs, symlinks, unreadable files and legacy encrypted containers.
// Astro 7 can silently pick a duplicate winner, so this check runs before routes are injected.
import fs from "node:fs";
import path from "node:path";
import { slugify } from "./slug.js";

const RESERVED = new Set([
  "admin",
  "api",
  "_astro",
  "posts",
  "tags",
  "archive",
  "sitemap.xml",
  "rss.xml",
  "atom.xml",
  "llms.txt",
  "llms-full.txt",
]);

const LEGACY_BODY = /:::\s*encrypt\b/i;
const LEGACY_FRONTMATTER = /^(?:encrypted|cipher)\s*:/m;

function walk(root, dir) {
  const absolute = path.join(root, dir);
  if (!fs.existsSync(absolute)) {
    throw new Error(`[CONTENT_ROOT_MISSING] path=${dir} expected=directory actual=absent fix=create the directory or configure the content root`);
  }
  const files = [];
  const stack = [absolute];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const file = path.join(current, entry.name);
      if (entry.isSymbolicLink()) {
        throw new Error(`[CONTENT_SYMLINK] path=${path.relative(root, file)} expected=regular file inside the content root actual=symlink fix=replace the symlink with a regular file`);
      }
      if (entry.isDirectory()) stack.push(file);
      else if (entry.isFile() && /\.(md|mdx|markdown)$/i.test(entry.name)) files.push(file);
    }
  }
  return files.sort();
}

function frontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  return match ? match[1] : "";
}

function declaredSlug(text) {
  const match = /^slug\s*:\s*["']?([^"'\r\n]+?)["']?\s*$/m.exec(frontmatter(text));
  return match ? match[1].trim() : undefined;
}

function identity(file, contentRoot, { locales, defaultLocale }) {
  const relative = path.relative(contentRoot, file).replaceAll("\\", "/");
  const withoutExt = relative.replace(/\.(md|mdx|markdown)$/i, "");
  const segments = withoutExt.split("/").filter((segment) => segment !== "index");
  let lang = defaultLocale;
  let scoped = segments;
  if (segments.length > 1 && locales.includes(segments[0])) {
    lang = segments[0];
    scoped = segments.slice(1);
  }
  const slug = scoped.map(slugify).filter(Boolean).join("/");
  return lang === defaultLocale ? slug : `${lang}/${slug}`;
}

export function assertContentTree({ root, locales, defaultLocale, postsDir = "content/posts" }) {
  const files = walk(root, postsDir);
  const seen = new Map();
  const errors = [];

  for (const file of files) {
    const relative = path.relative(root, file).replaceAll("\\", "/");
    let text;
    try {
      text = fs.readFileSync(file, "utf8");
    } catch (error) {
      errors.push(`[CONTENT_UNREADABLE] path=${relative} expected=readable UTF-8 file actual=${error.code ?? "read failed"} fix=fix file permissions`);
      continue;
    }

    if (LEGACY_BODY.test(text) || LEGACY_FRONTMATTER.test(frontmatter(text))) {
      errors.push(`[LEGACY_ENCRYPTED_FAIL_CLOSED] path=${relative} expected=no legacy encrypted container actual=legacy marker found fix=remove the legacy container; no decrypt or downgrade is performed by this candidate`);
      continue;
    }

    const id = declaredSlug(text) ?? identity(file, path.join(root, postsDir), { locales, defaultLocale });
    const first = id.split("/")[0];
    if (RESERVED.has(first)) {
      errors.push(`[CONTENT_RESERVED_SLUG] path=${relative} expected=non-reserved slug actual=${id} fix=rename the file or frontmatter slug; reserved=${[...RESERVED].join(",")}`);
    }

    const previous = seen.get(id);
    if (previous) {
      errors.push(`[CONTENT_DUPLICATE_ID] id=${id} paths=${previous},${relative} fix=make ids unique; a duplicate id must never be resolved silently`);
    } else {
      seen.set(id, relative);
    }
  }

  if (errors.length > 0) {
    throw new Error(`suntory-theme content tree rejected:\n${errors.join("\n")}`);
  }
  return { files: files.length, ids: seen.size };
}
