import fs from "node:fs";
import path from "node:path";
import { buildUrn } from "./feed-urn.mjs";

const LEGACY_URN_RE = /urn:suntory:post:/;

function firstItemBlock(xml, tag) {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i");
  const m = xml.match(re);
  return m ? m[1] : xml;
}

export function extractRssGuid(xml, { itemIndex = 0 } = {}) {
  const channel = firstItemBlock(xml, "channel");
  const items = [...channel.matchAll(/<item[^>]*>([\s\S]*?)<\/item>/gi)].map((m) => m[1]);
  const item = items[itemIndex];
  if (!item) return null;
  const m = item.match(/<guid([^>]*)>([^<]+)<\/guid>/i);
  if (!m) return null;
  const attrs = m[1] ?? "";
  const value = m[2].trim();
  const perm = /isPermaLink\s*=\s*["']false["']/i.test(attrs);
  return { value, isPermaLinkFalse: perm };
}

export function extractAtomId(xml, { entryIndex = 0 } = {}) {
  const entries = [...xml.matchAll(/<entry[^>]*>([\s\S]*?)<\/entry>/gi)].map((m) => m[1]);
  const entry = entries[entryIndex];
  if (!entry) return null;
  const m = entry.match(/<id[^>]*>([^<]+)<\/id>/i);
  return m ? m[1].trim() : null;
}

export function resolveFeedPath(distDir, locale, format, { defaultLocale = "en" } = {}) {
  const base = path.resolve(distDir);
  const name = format === "atom" ? "atom.xml" : "rss.xml";
  const loc = locale ?? defaultLocale;
  if (loc === defaultLocale) {
    const rootPath = path.join(base, name);
    return fs.existsSync(rootPath) ? rootPath : null;
  }
  const locPath = path.join(base, loc, name);
  return fs.existsSync(locPath) ? locPath : null;
}

/** Assert BLK-02=A URN in feed artifact; reject legacy suntory: namespace. */
export function assertFeedIdentity({
  distDir,
  declaredId,
  locale,
  format = "rss",
  itemIndex = 0,
  defaultLocale = "en",
}) {
  const expected = buildUrn(declaredId, locale);
  if (expected.error) return { ok: false, code: expected.code, error: expected.error };
  const file = resolveFeedPath(distDir, locale, format, { defaultLocale });
  if (!file) return { ok: false, code: "MISSING_FEED", locale, defaultLocale, distDir };
  const xml = fs.readFileSync(file, "utf8");
  let observed;
  if (format === "atom") {
    observed = extractAtomId(xml, { entryIndex: itemIndex });
  } else {
    const g = extractRssGuid(xml, { itemIndex });
    if (!g) return { ok: false, code: "MISSING_GUID", file };
    if (!g.isPermaLinkFalse) return { ok: false, code: "GUID_NOT_PERMALINK_FALSE", observed: g.value, file };
    observed = g.value;
  }
  if (!observed) return { ok: false, code: "MISSING_GUID", file };
  if (LEGACY_URN_RE.test(observed)) {
    return { ok: false, code: "LEGACY_URN_NAMESPACE", observed, expected: expected.urn };
  }
  const ok = observed === expected.urn;
  return { ok, observed, expected: expected.urn, file };
}