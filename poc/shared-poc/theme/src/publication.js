// One publication eligibility record, projected per surface.
// Public discovery surfaces never include noindex, unlisted, private, draft, scheduled or expired.
import { parseInstant } from "./dates.js";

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
