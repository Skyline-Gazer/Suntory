// Build-time fail-closed checks: legacy protected/encrypted content, duplicates,
// reserved slugs, unknown taxonomy terms, invalid time metadata and unsafe files.
import fs from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { parseInstant } from "./dates.js";
import { slugify } from "./slug.js";
import { legacyError, legacyMarker } from "./legacy.js";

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


function frontmatterOf(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) return {};
  const parsed = parseYaml(match[1]);
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("frontmatter must be a mapping");
  }
  return parsed;
}

function walk(root, dir, errors) {
  const absolute = path.join(root, dir);
  let stat;
  try {
    stat = fs.lstatSync(absolute);
  } catch {
    return null;
  }
  if (stat.isSymbolicLink()) {
    errors.push(`[CONTENT_SYMLINK_ROOT] path=${path.relative(root, absolute)} expected=real directory actual=symlink fix=replace the content root symlink with a real directory`);
    return [];
  }
  if (!stat.isDirectory()) return null;
  const realRoot = fs.realpathSync(root);
  const realAbsolute = fs.realpathSync(absolute);
  const rootRelative = path.relative(realRoot, realAbsolute);
  if (rootRelative.startsWith("..") || path.isAbsolute(rootRelative)) {
    errors.push(`[CONTENT_ROOT_ESCAPE] path=${path.relative(root, absolute)} expected=inside the real project root actual=outside fix=keep content roots inside the project`);
    return [];
  }
  const files = [];
  const stack = [absolute];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const file = path.join(current, entry.name);
      if (entry.isSymbolicLink()) {
        errors.push(`[CONTENT_SYMLINK] path=${path.relative(root, file)} expected=regular file inside the content root actual=symlink fix=replace the symlink with a regular file`);
        continue;
      }
      if (entry.isDirectory()) stack.push(file);
      else if (entry.isFile() && /\.(md|mdx|markdown)$/i.test(entry.name)) files.push(file);
    }
  }
  return files.sort();
}

function localeFromRelative(relative, config) {
  const first = relative.split("/")[0];
  return config.locales.supported.includes(first) && first !== config.locales.default ? first : config.locales.default;
}

function storageIdFromRelative(relative, config) {
  const locale = localeFromRelative(relative, config);
  const withoutExt = relative.replace(/\.(md|mdx|markdown)$/i, "");
  const segments = withoutExt.split("/").filter((segment) => segment !== "index");
  const scoped =
    segments.length > 1 && config.locales.supported.includes(segments[0]) && segments[0] !== config.locales.default
      ? segments.slice(1)
      : segments;
  const base = scoped.map(slugify).filter(Boolean).join("/");
  return locale === config.locales.default ? base : `${locale}/${base}`;
}

function urlIdFrom(relative, data, config) {
  const locale = localeFromRelative(relative, config);
  const storageId = storageIdFromRelative(relative, config);
  const slug = data.slug ? String(data.slug) : storageId;
  return locale === config.locales.default ? slug : `${locale}/${slug}`;
}

function checkDates(data, relative, config, errors, { requirePublished = true } = {}) {
  for (const [key, endOfDay] of [
    ["published", false],
    ["updated", false],
    ["expiresAt", true],
  ]) {
    if (data[key] === undefined) continue;
    try {
      parseInstant(data[key], { timeZone: config.site.timeZone, endOfDay });
    } catch (error) {
      errors.push(`[${error.code}] path=${relative} field=${key} fix=${error.code === "TIME_AMBIGUOUS" ? "add Z or an explicit offset" : "use YYYY-MM-DD or an explicit ISO timestamp"}`);
    }
  }
  if (requirePublished && data.published === undefined) {
    errors.push(`[CONTENT_DATE_MISSING] path=${relative} field=published expected=published date fix=add published: YYYY-MM-DD`);
  }
}

export function assertContentTree({ root, config }) {
  const errors = [];
  const warnings = [];
  const postsRoot = path.resolve(root, config.content.posts);
  const pagesRoot = path.resolve(root, config.content.pages);

  if (!fs.existsSync(postsRoot)) {
    throw new Error(`[CONTENT_ROOT_MISSING] path=${config.content.posts} expected=directory actual=absent fix=create the content root; a missing root never builds silently`);
  }

  const files = walk(root, config.content.posts, errors) ?? [];
  if (files.length === 0) {
    warnings.push(`[CONTENT_EMPTY_ROOT] path=${config.content.posts} expected=content files actual=empty fix=add content or explicitly configure an empty site`);
  }

  const urlIds = new Map();
  const storageIds = new Map();
  for (const file of files) {
    const relative = path.relative(root, file).replaceAll("\\", "/");
    let text;
    try {
      text = fs.readFileSync(file, "utf8");
    } catch (error) {
      errors.push(`[CONTENT_UNREADABLE] path=${relative} expected=readable UTF-8 file actual=${error.code ?? "read failed"} fix=fix file permissions`);
      continue;
    }

    let data;
    try {
      data = frontmatterOf(text);
    } catch {
      errors.push(`[CONTENT_FRONTMATTER] path=${relative} expected=valid YAML frontmatter actual=parse error fix=fix the frontmatter; values are not echoed`);
      continue;
    }

    const marker = legacyMarker(data, text);
    if (marker) {
      errors.push(legacyError(relative, marker));
      continue;
    }

    checkDates(data, relative, config, errors);

    if (data.tags !== undefined && !Array.isArray(data.tags)) {
      errors.push(`[CONTENT_TAGS] path=${relative} field=tags expected=array of registered term ids actual=${typeof data.tags} fix=use tags: [term-id]`);
    } else {
      for (const termId of data.tags ?? []) {
        if (typeof termId !== "string" || !Object.hasOwn(config.taxonomies.tags, termId)) {
          errors.push(`[TAXONOMY_UNKNOWN_TERM] path=${relative} term=${String(termId)} expected=registered tag term fix=add the term to taxonomies.tags`);
        }
      }
    }

    const relativeToPosts = path.relative(postsRoot, file).replaceAll("\\", "/");
    const urlId = urlIdFrom(relativeToPosts, data, config);
    const storageId = storageIdFromRelative(relativeToPosts, config);
    const first = urlId.split("/")[0];
    if (RESERVED.has(first)) {
      errors.push(`[CONTENT_RESERVED_SLUG] path=${relative} expected=non-reserved slug actual=${urlId} fix=rename the file or frontmatter slug`);
    }
    if (urlIds.has(urlId)) {
      errors.push(`[CONTENT_DUPLICATE_ID] id=${urlId} paths=${urlIds.get(urlId)},${relative} fix=make URL ids unique; duplicates must never be resolved silently`);
    } else {
      urlIds.set(urlId, relative);
    }
    if (storageIds.has(storageId)) {
      errors.push(`[CONTENT_DUPLICATE_STORAGE_ID] storageId=${storageId} paths=${storageIds.get(storageId)},${relative} fix=make storage paths unique`);
    } else {
      storageIds.set(storageId, relative);
    }
  }

  if (fs.existsSync(pagesRoot)) {
    const pageFiles = walk(root, config.content.pages, errors) ?? [];
    const pageIds = new Map();
    for (const file of pageFiles) {
      const relative = path.relative(root, file).replaceAll("\\", "/");
      let text;
      try {
        text = fs.readFileSync(file, "utf8");
      } catch {
        errors.push(`[CONTENT_UNREADABLE] path=${relative} expected=readable UTF-8 file actual=read failed fix=fix file permissions`);
        continue;
      }
      let data;
      try {
        data = frontmatterOf(text);
      } catch {
        errors.push(`[CONTENT_FRONTMATTER] path=${relative} expected=valid YAML frontmatter actual=parse error fix=fix the frontmatter`);
        continue;
      }
      const pageMarker = legacyMarker(data, text);
      if (pageMarker) {
        errors.push(legacyError(relative, pageMarker));
        continue;
      }
      checkDates(data, relative, config, errors, { requirePublished: false });
      const relativeToPages = path.relative(pagesRoot, file).replaceAll("\\", "/");
      const id = urlIdFrom(relativeToPages, data, config);
      if (pageIds.has(id)) {
        errors.push(`[CONTENT_DUPLICATE_ID] id=${id} paths=${pageIds.get(id)},${relative} fix=make page ids unique`);
      } else {
        pageIds.set(id, relative);
      }
    }
  } else {
    warnings.push(`[CONTENT_PAGES_MISSING] path=${config.content.pages} expected=directory actual=absent fix=create it if the site has standalone pages`);
  }

  if (errors.length > 0) {
    const error = new Error(`suntory-theme content tree rejected:\n${errors.join("\n")}`);
    error.diagnostics = errors;
    throw error;
  }
  return { files: files.length, ids: urlIds.size, warnings };
}
