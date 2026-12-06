// One publication eligibility record, projected per surface.
// Public discovery surfaces never include noindex, unlisted, private, draft, scheduled or expired.
import { parseInstant } from "./dates.js";
import { termIdsOf } from "./taxonomy.js";

export const SURFACES = ["html", "list", "sitemap", "feed", "llms", "mirror", "search"];

export function publicationOf(entry, config) {
  const now = new Date(config.buildInstant);
  const published = parseInstant(entry.data.published, { timeZone: config.site.timeZone });
  const expires = entry.data.expiresAt ? parseInstant(entry.data.expiresAt, { timeZone: config.site.timeZone, endOfDay: true }) : null;
  const scheduled = now < published;
  const expired = expires ? now >= expires : false;
  const draft = entry.data.draft === true;
  const privateEntry = entry.data.private === true;
  const unlisted = entry.data.unlisted === true;
  const noindex = entry.data.noindex === true;

  const production = config.isProd !== false;
  const hiddenInProduction = draft || scheduled || expired || privateEntry;
  const html = production ? !hiddenInProduction : !privateEntry || config.preview.private === true;

  // Discovery is a strict subset: public, listed, indexable and published.
  const discoverable = html && !draft && !scheduled && !expired && !privateEntry && !unlisted && !noindex;

  return {
    html,
    list: discoverable,
    sitemap: discoverable,
    feed: discoverable,
    llms: discoverable,
    mirror: discoverable,
    search: discoverable,
    robots: noindex || unlisted ? "noindex" : "index,follow",
    scheduled,
    expired,
    draft,
    private: privateEntry,
    unlisted,
    noindex,
  };
}

export function project(items, surface) {
  return items.filter((item) => item.publication[surface]);
}

const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const CONTAINER_OPEN_RE = /^ {0,3}(:{3,})[ \t]*[A-Za-z][A-Za-z0-9_-]*(?:[^\n]*)$/;
const CONTAINER_CLOSE_RE = /^ {0,3}(:{3,})[ \t]*$/;
const LEAF_DIRECTIVE_RE = /^ {0,3}::[A-Za-z][A-Za-z0-9_-]*(?:\[[^\]]*\])?(?:\{[^}]*\})?[ \t]*$/;

/** Strip ::: container and :: leaf markdown directives from mirror output while keeping inner prose and fenced code. */
export function stripMarkdownDirectives(markdown) {
  const lines = String(markdown ?? "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let fence = null;
  const containerStack = [];
  let blankRun = 0;

  for (const line of lines) {
    if (fence) {
      out.push(line);
      const closeMatch = line.match(/^ {0,3}(`{3,}|~{3,})[ \t]*$/);
      if (closeMatch && closeMatch[1][0] === fence.char && closeMatch[1].length >= fence.len) {
        fence = null;
        blankRun = 0;
      }
      continue;
    }

    const fenceMatch = line.match(FENCE_OPEN_RE);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      const info = fenceMatch[2];
      if (marker[0] === "~" || !info.includes("`")) {
        fence = { char: marker[0], len: marker.length };
        blankRun = 0;
        out.push(line);
        continue;
      }
    }

    if (containerStack.length > 0) {
      const closeMatch = line.match(CONTAINER_CLOSE_RE);
      if (closeMatch && closeMatch[1].length >= containerStack[containerStack.length - 1]) {
        containerStack.pop();
        continue;
      }
    }

    const openMatch = line.match(CONTAINER_OPEN_RE);
    if (openMatch) {
      containerStack.push(openMatch[1].length);
      continue;
    }

    if (LEAF_DIRECTIVE_RE.test(line)) {
      continue;
    }

    if (line === "") {
      if (out.length === 0 || blankRun >= 1) continue;
      blankRun += 1;
      out.push(line);
    } else {
      blankRun = 0;
      out.push(line);
    }
  }

  while (out.length > 0 && out[out.length - 1] === "") out.pop();
  return out.join("\n");
}

export function listEligibleTermIds(posts, locale) {
  const termIds = new Set();
  for (const item of posts) {
    if (item.identity.locale !== locale || item.publication.list !== true) continue;
    for (const termId of termIdsOf(item.entry)) termIds.add(termId);
  }
  return [...termIds].sort();
}

function sortPostsByPublished(items, config) {
  return [...items].sort((a, b) => {
    const dateA = parseInstant(a.entry.data.published, { timeZone: config.site.timeZone }).getTime();
    const dateB = parseInstant(b.entry.data.published, { timeZone: config.site.timeZone }).getTime();
    return dateB - dateA || a.identity.storageId.localeCompare(b.identity.storageId);
  });
}

export function indexExportForLocale(items, locale, config, urlFor) {
  const eligible = sortPostsByPublished(
    items.filter(
      (item) =>
        item.identity.locale === locale &&
        item.publication.list === true &&
        typeof item.identity.declaredId === "string" &&
        item.identity.declaredId.trim() !== "",
    ),
    config,
  );
  const seenIds = new Set();
  return eligible.map((item) => {
    const declaredId = item.identity.declaredId.trim();
    if (seenIds.has(declaredId)) {
      throw new Error(
        `[INDEX_EXPORT_DUPLICATE_ID] locale=${locale} declaredId=${declaredId} fix=assign unique declaredId values per locale`,
      );
    }
    seenIds.add(declaredId);
    return {
      declaredId,
      locale: item.identity.locale,
      title: item.entry.data.title,
      description: item.entry.data.description ?? "",
      published: item.entry.data.published,
      ...(item.entry.data.updated ? { updated: item.entry.data.updated } : {}),
      url: urlFor(item),
    };
  });
}

const relatedIndexCache = new WeakMap();

function getRelatedLocaleIndex(items, locale) {
  let byLocale = relatedIndexCache.get(items);
  if (!byLocale) {
    byLocale = new Map();
    for (const candidate of items) {
      if (candidate.publication.list !== true) continue;
      let localeIndex = byLocale.get(candidate.identity.locale);
      if (!localeIndex) {
        localeIndex = new Map();
        byLocale.set(candidate.identity.locale, localeIndex);
      }
      const node = { candidate, publishedByTz: new Map() };
      const uniqueTerms = new Set(termIdsOf(candidate.entry));
      for (const termId of uniqueTerms) {
        let bucket = localeIndex.get(termId);
        if (!bucket) {
          bucket = [];
          localeIndex.set(termId, bucket);
        }
        bucket.push(node);
      }
    }
    relatedIndexCache.set(items, byLocale);
  }
  return byLocale.get(locale) ?? null;
}

function publishedTimeOf(node, timeZone) {
  let ts = node.publishedByTz.get(timeZone);
  if (ts === undefined) {
    ts = parseInstant(node.candidate.entry.data.published, { timeZone }).getTime();
    node.publishedByTz.set(timeZone, ts);
  }
  return ts;
}

function compareRelated(a, b) {
  return (
    b.shared - a.shared ||
    b.publishedMs - a.publishedMs ||
    a.candidate.identity.storageId.localeCompare(b.candidate.identity.storageId)
  );
}

export function relatedPostsFor(item, items, config, limit = 5) {
  if (limit <= 0) return [];
  const tags = new Set(termIdsOf(item.entry));
  if (tags.size === 0) return [];

  const localeIndex = getRelatedLocaleIndex(items, item.identity.locale);
  if (!localeIndex) return [];

  const counts = new Map();
  for (const termId of tags) {
    const bucket = localeIndex.get(termId);
    if (!bucket) continue;
    for (const node of bucket) {
      if (node.candidate.identity.storageId === item.identity.storageId) continue;
      counts.set(node, (counts.get(node) ?? 0) + 1);
    }
  }

  if (counts.size === 0) return [];

  const timeZone = config.site.timeZone;
  const top = [];
  for (const [node, shared] of counts) {
    const row = { candidate: node.candidate, shared, publishedMs: publishedTimeOf(node, timeZone) };
    if (top.length < limit) {
      top.push(row);
      for (let i = top.length - 1; i > 0 && compareRelated(top[i], top[i - 1]) < 0; i -= 1) {
        [top[i - 1], top[i]] = [top[i], top[i - 1]];
      }
    } else if (compareRelated(row, top[top.length - 1]) < 0) {
      top[top.length - 1] = row;
      for (let i = top.length - 1; i > 0 && compareRelated(top[i], top[i - 1]) < 0; i -= 1) {
        [top[i - 1], top[i]] = [top[i], top[i - 1]];
      }
    }
  }

  return top.map((row) => row.candidate);
}
