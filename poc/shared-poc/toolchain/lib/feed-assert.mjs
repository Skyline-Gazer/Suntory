import fs from "node:fs";
import path from "node:path";
import { buildUrn } from "./feed-urn.mjs";

const LEGACY_URN_RE = /urn:suntory:post:/;

export function extractRssGuid(xml) {
  const m = xml.match(/<guid[^>]*>([^<]+)<\/guid>/i);
  return m ? m[1].trim() : null;
}

export function extractAtomId(xml) {
  const m = xml.match(/<id[^>]*>([^<]+)<\/id>/i);
  return m ? m[1].trim() : null;
}

/** Assert BLK-02=A URN in feed artifact; reject legacy suntory: namespace. */
export function assertFeedIdentity({ distDir, declaredId, locale, format = "rss" }) {
  const expected = buildUrn(declaredId, locale);
  if (expected.error) return { ok: false, code: expected.code, error: expected.error };
  const file = path.join(distDir, format === "atom" ? "atom.xml" : "rss.xml");
  if (!fs.existsSync(file)) return { ok: false, code: "MISSING_FEED", file };
  const xml = fs.readFileSync(file, "utf8");
  const observed = format === "atom" ? extractAtomId(xml) : extractRssGuid(xml);
  if (!observed) return { ok: false, code: "MISSING_GUID", file };
  if (LEGACY_URN_RE.test(observed)) {
    return { ok: false, code: "LEGACY_URN_NAMESPACE", observed, expected: expected.urn };
  }
  const ok = observed === expected.urn;
  return { ok, observed, expected: expected.urn, file };
}