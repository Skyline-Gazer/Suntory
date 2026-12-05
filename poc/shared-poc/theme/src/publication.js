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

/** BLK-02=A uniform feed URN projected at emit time (identity.js feedId remains frozen). */
export function uniformFeedUrn(identity) {
  const declared = identity.declaredId ?? identity.contentKey;
  return `urn:post:${declared}:${identity.locale}`;
}

/** Strip ::: markdown directive containers from mirror output while keeping inner prose. */
export function stripMarkdownDirectives(markdown) {
  let body = markdown ?? "";
  body = body.replace(/^::[^\n]+$/gm, "");
  body = body.replace(/^(:{3,})([^\n]+)\n([\s\S]*?)^\1\s*$/gm, "$3");
  return body.replace(/\n{3,}/g, "\n\n").trimEnd();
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
  return sortPostsByPublished(
    items.filter((item) => item.identity.locale === locale && item.publication.list === true),
    config,
  ).map((item) => ({
    declaredId: item.identity.declaredId ?? item.identity.contentKey,
    locale: item.identity.locale,
    title: item.entry.data.title,
    description: item.entry.data.description ?? "",
    published: item.entry.data.published,
    ...(item.entry.data.updated ? { updated: item.entry.data.updated } : {}),
    url: urlFor(item),
  }));
}

export function relatedPostsFor(item, items, config, limit = 5) {
  const tags = new Set(termIdsOf(item.entry));
  const scored = items
    .filter(
      (candidate) =>
        candidate.identity.locale === item.identity.locale &&
        candidate.publication.list === true &&
        candidate.identity.storageId !== item.identity.storageId,
    )
    .map((candidate) => {
      let shared = 0;
      for (const termId of termIdsOf(candidate.entry)) if (tags.has(termId)) shared += 1;
      return { candidate, shared };
    });
  scored.sort(
    (a, b) =>
      b.shared - a.shared ||
      parseInstant(b.candidate.entry.data.published, { timeZone: config.site.timeZone }).getTime() -
        parseInstant(a.candidate.entry.data.published, { timeZone: config.site.timeZone }).getTime() ||
      a.candidate.identity.storageId.localeCompare(b.candidate.identity.storageId),
  );
  return scored.slice(0, limit).map((row) => row.candidate);
}
