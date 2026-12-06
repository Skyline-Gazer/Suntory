// Build-time fail-closed checks: legacy protected/encrypted content, duplicates,
// reserved slugs, unknown taxonomy terms, invalid time metadata and unsafe files.
import fs from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { parseInstant } from "./dates.js";
import { slugify } from "./slug.js";
import { termFor } from "./taxonomy.js";
import { buildFeedUrn, diagSafe, explicitDeclaredId, feedEligibleData, htmlEligibleData } from "./identity.js";
import { isLegacyGalleryDirectory, legacyError, legacyGalleryWarn, legacyMarker } from "./legacy.js";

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
  "index-export.json",
]);

const RESERVED_LIST = [...RESERVED].sort().join(",");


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
  const first = slugify(relative.split("/")[0]);
  return config.locales.supported.includes(first) && first !== config.locales.default ? first : config.locales.default;
}

function storageIdFromRelative(relative, config) {
  const locale = localeFromRelative(relative, config);
  const withoutExt = relative.replace(/\.(md|mdx|markdown)$/i, "");
  const segments = withoutExt.split("/").filter((segment) => segment !== "index");
  const firstNorm = segments.length > 0 ? slugify(segments[0]) : "";
  const scoped =
    segments.length > 1 && config.locales.supported.includes(firstNorm) && firstNorm !== config.locales.default
      ? segments.slice(1)
      : segments;
  const base = scoped.map(slugify).filter(Boolean).join("/");
  return locale === config.locales.default ? base : `${locale}/${base}`;
}

function urlIdFrom(relative, data, config) {
  const locale = localeFromRelative(relative, config);
  const storageId = storageIdFromRelative(relative, config);
  const contentKey =
    locale === config.locales.default ? storageId : storageId.startsWith(`${locale}/`) ? storageId.slice(locale.length + 1) : storageId;
  const slug = data.slug ? String(data.slug) : contentKey;
  return locale === config.locales.default ? slug : `${locale}/${slug}`;
}

function urlRouteKey(relative, data, config) {
  const locale = localeFromRelative(relative, config);
  const storageId = storageIdFromRelative(relative, config);
  const contentKey =
    locale === config.locales.default ? storageId : storageId.startsWith(`${locale}/`) ? storageId.slice(locale.length + 1) : storageId;
  const slug = data.slug ? String(data.slug) : contentKey;
  return `${locale}/${slug}`;
}

// Collision detection follows actual routing (paths.js): tag identity is the
// frontmatter term string, and routes are keyed by locale + final term slug.
// Exact repeats collapse to one term; distinct terms sharing a locale slug collide
// only among posts eligible to emit HTML in the current build mode.
function checkTagSlugs(data, relative, locale, config, errors, slugOwners) {
  if (!Array.isArray(data.tags)) return;
  const trackCollisions = htmlEligibleData(data, config);
  const seenTerms = new Set();
  for (const raw of data.tags) {
    if (typeof raw !== "string" || !raw.trim()) continue;
    if (seenTerms.has(raw)) continue;
    seenTerms.add(raw);
    let term;
    try {
      term = termFor(config, raw, locale);
    } catch {
      errors.push(
        `[TAXONOMY_INVALID_TAG] path=${diagSafe(relative)} term=${diagSafe(raw)} expected=non-blank slugifiable string tag fix=use tags: [term-id]`,
      );
      continue;
    }
    if (!trackCollisions) continue;
    const key = `${locale}/${term.slug}`;
    const prior = slugOwners.get(key);
    if (prior && prior.term !== raw) {
      errors.push(
        `[TAXONOMY_IMPLICIT_TAG_COLLISION] locale=${diagSafe(locale)} slug=${diagSafe(term.slug)} paths=${diagSafe(prior.path)},${diagSafe(relative)} tags=${diagSafe(prior.term)},${diagSafe(raw)} fix=use distinct tags or register a taxonomy term`,
      );
    } else if (!prior) {
      slugOwners.set(key, { term: raw, path: relative });
    }
  }
}

function scanLegacyAlbums(root, warnings) {
  const albumsRoot = path.resolve(root, "content/albums");
  if (!fs.existsSync(albumsRoot)) return;
  for (const name of fs.readdirSync(albumsRoot, { withFileTypes: true })) {
    if (!name.isDirectory()) continue;
    const albumDir = path.join(albumsRoot, name.name);
    const entries = fs.readdirSync(albumDir);
    if (isLegacyGalleryDirectory(albumDir, entries)) {
      warnings.push(legacyGalleryWarn(path.relative(root, albumDir).replaceAll("\\", "/")));
    }
  }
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

  scanLegacyAlbums(root, warnings);

  const urlRoutes = new Map();
  const storageIds = new Map();
  const feedKeys = new Map();
  const tagSlugOwners = new Map();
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

    const relativeToPosts = path.relative(postsRoot, file).replaceAll("\\", "/");
    const locale = localeFromRelative(relativeToPosts, config);

    if (data.tags !== undefined && !Array.isArray(data.tags)) {
      errors.push(`[CONTENT_TAGS] path=${relative} field=tags expected=array of registered term ids actual=${typeof data.tags} fix=use tags: [term-id]`);
    } else {
      for (const termId of data.tags ?? []) {
        if (typeof termId !== "string" || !termId.trim()) {
          errors.push(`[TAXONOMY_INVALID_TAG] path=${diagSafe(relative)} term=${diagSafe(termId)} expected=non-blank string tag fix=use tags: [term-id]`);
        }
      }
      checkTagSlugs(data, relative, locale, config, errors, tagSlugOwners);
    }

    const urlId = urlIdFrom(relativeToPosts, data, config);
    const routeKey = urlRouteKey(relativeToPosts, data, config);
    const storageId = storageIdFromRelative(relativeToPosts, config);
    const reservedSegment = urlId.split("/").find((segment) => RESERVED.has(segment));
    if (reservedSegment) {
      errors.push(
        `[CONTENT_RESERVED_SLUG] path=${relative} expected=non-reserved slug actual=${urlId} fix=rename the file or frontmatter slug; reserved=${RESERVED_LIST}`,
      );
    }

    const declaredId = explicitDeclaredId(data);
    if (feedEligibleData(data, config)) {
      if (declaredId === undefined) {
        errors.push(
          `[FEED_DECLARED_ID_MISSING] path=${diagSafe(relative)} expected=explicit frontmatter id for feed entries actual=absent fix=add id: to the post frontmatter (OUT-0342)`,
        );
      } else {
        const built = buildFeedUrn(declaredId, locale);
        if (built.error) {
          errors.push(
            `[FEED_URN_INVALID] path=${diagSafe(relative)} declaredId=${diagSafe(declaredId)} locale=${diagSafe(locale)} reason=${built.error} code=${built.code} fix=use RFC 8141-safe id and canonical BCP-47 locale`,
          );
        } else {
          const key = `${built.decoded}:${built.locale}`;
          if (feedKeys.has(key)) {
            errors.push(
              `[FEED_URN_COLLISION] urn=${built.urn} paths=${diagSafe(feedKeys.get(key))},${diagSafe(relative)} fix=make feed identities unique per locale (OUT-0414)`,
            );
          } else {
            feedKeys.set(key, relative);
          }
        }
      }
    }
    if (urlRoutes.has(routeKey)) {
      errors.push(
        `[CONTENT_DUPLICATE_ID] route=${diagSafe(routeKey)} id=${diagSafe(urlId)} paths=${diagSafe(urlRoutes.get(routeKey))},${diagSafe(relative)} fix=make route ids unique; duplicates must never be resolved silently`,
      );
    } else {
      urlRoutes.set(routeKey, relative);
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
      const pageLocale = localeFromRelative(relativeToPages, config);
      const pageRoute = pageLocale === config.locales.default ? id : id.startsWith(`${pageLocale}/`) ? id.slice(pageLocale.length + 1) : id;
      const firstSegment = pageRoute.split("/")[0]?.toLowerCase() ?? "";
      if (RESERVED.has(firstSegment)) {
        errors.push(`[CONTENT_RESERVED_SLUG] path=${diagSafe(relative)} segment=${diagSafe(firstSegment)} reserved=${RESERVED_LIST} fix=choose a non-reserved page slug`);
      }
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
  return { files: files.length, ids: urlRoutes.size, warnings };
}
