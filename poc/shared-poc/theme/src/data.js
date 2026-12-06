import { getCollection } from "astro:content";
import { assertFeedIdentitiesUnique, identityOf, pageIdentityOf } from "./identity.js";
import {
  indexExportForLocale,
  listEligibleTermIds,
  publicationOf,
  relatedPostsFor,
} from "./publication.js";
import { parseInstant } from "./dates.js";
import { legacyError, legacyMarker } from "./legacy.js";

export { indexExportForLocale, listEligibleTermIds, relatedPostsFor };

function assertNotLegacy(entry) {
  const marker = legacyMarker(entry.data, entry.body);
  if (marker) throw new Error(legacyError(entry.id, marker));
}

export async function loadPosts(config) {
  const entries = await getCollection("posts");
  for (const entry of entries) assertNotLegacy(entry);
  assertFeedIdentitiesUnique(entries, config);
  return entries.map((entry) => ({
    entry,
    identity: identityOf(entry, config),
    publication: publicationOf(entry, config),
  }));
}

export async function loadPages(config) {
  const entries = await getCollection("pages");
  for (const entry of entries) assertNotLegacy(entry);
  return entries.map((entry) => ({
    entry,
    identity: pageIdentityOf(entry, config),
    publication: {
      html: true,
      sitemap: entry.data.noindex !== true,
      robots: entry.data.noindex === true ? "noindex" : "index,follow",
    },
  }));
}

export function forSurface(items, surface) {
  return items.filter((item) => item.publication[surface] === true);
}

export function sortPosts(items, config) {
  return [...items].sort((a, b) => {
    const dateA = parseInstant(a.entry.data.published, { timeZone: config.site.timeZone }).getTime();
    const dateB = parseInstant(b.entry.data.published, { timeZone: config.site.timeZone }).getTime();
    return dateB - dateA || a.identity.storageId.localeCompare(b.identity.storageId);
  });
}

export function translationsOf(item, items) {
  return items.filter((candidate) => candidate.identity.translationId === item.identity.translationId);
}

