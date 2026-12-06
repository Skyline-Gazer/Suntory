// Identity model: the internal id is storageId::urlSlug.
// storageId is path-derived and locale-qualified; urlSlug is presentation only.
import path from "node:path";
import { parseInstant } from "./dates.js";
import { slugify } from "./slug.js";

const PCT = /^[0-9a-f]{2}$/i;
const NSS_SAFE = /^(?![/])[A-Za-z0-9._~!$&%'()*+,;=@/-]+$/;
const ALPHA = /^[A-Za-z]+$/;
const SINGLETON = /^[0-9A-WY-Za-wy-z]$/;

// RFC 5646 §2.1 grandfathered tags (irregular + regular), lowercased.
const GRANDFATHERED_TAGS = new Set([
  "en-gb-oed",
  "i-ami",
  "i-bnn",
  "i-default",
  "i-enochian",
  "i-hak",
  "i-klingon",
  "i-lux",
  "i-mingo",
  "i-navajo",
  "i-pwn",
  "i-tao",
  "i-tay",
  "i-tsu",
  "sgn-be-fr",
  "sgn-be-nl",
  "sgn-ch-de",
  "art-lojban",
  "cel-gaulish",
  "no-bok",
  "no-nyn",
  "zh-guoyu",
  "zh-hakka",
  "zh-min",
  "zh-min-nan",
  "zh-xiang",
]);

// Well-formed BCP-47 language tag (RFC 5646 §2.1), case-insensitive.
// Covers grandfathered tags plus language, extlang, script, region, variant, extension and private-use.
function isWellFormedLocaleTag(tag) {
  if (GRANDFATHERED_TAGS.has(tag.toLowerCase())) return true;
  const parts = tag.split("-");
  if (parts.length === 0 || parts.some((part) => part.length === 0)) return false;
  let i = 0;
  // Private-use-only tag (RFC 5646 §2.1: "x" 1*("-" 1*8alphanum))
  if (/^[xX]$/.test(parts[0])) {
    if (parts.length < 2) return false;
    for (let j = 1; j < parts.length; j += 1) {
      if (!/^[A-Za-z0-9]{1,8}$/.test(parts[j])) return false;
    }
    return true;
  }
  const language = parts[i];
  if (!ALPHA.test(language) || language.length < 2 || language.length > 8) return false;
  i += 1;
  if (language.length <= 3) {
    for (let extlang = 0; extlang < 3 && i < parts.length && /^[A-Za-z]{3}$/.test(parts[i]); extlang += 1) i += 1;
  }
  if (i < parts.length && /^[A-Za-z]{4}$/.test(parts[i])) i += 1;
  if (i < parts.length && (/^[A-Za-z]{2}$/.test(parts[i]) || /^[0-9]{3}$/.test(parts[i]))) i += 1;
  const seenVariants = new Set();
  while (i < parts.length && (/^[A-Za-z0-9]{5,8}$/.test(parts[i]) || /^[0-9][A-Za-z0-9]{3}$/.test(parts[i]))) {
    const v = parts[i].toLowerCase();
    if (seenVariants.has(v)) return false;
    seenVariants.add(v);
    i += 1;
  }
  const seenSingletons = new Set();
  while (i < parts.length && SINGLETON.test(parts[i])) {
    const s = parts[i].toLowerCase();
    if (seenSingletons.has(s)) return false;
    seenSingletons.add(s);
    i += 1;
    const start = i;
    while (i < parts.length && /^[A-Za-z0-9]{2,8}$/.test(parts[i])) i += 1;
    if (i === start) return false;
  }
  if (i < parts.length && /^[xX]$/.test(parts[i])) {
    i += 1;
    const start = i;
    while (i < parts.length && /^[A-Za-z0-9]{1,8}$/.test(parts[i])) i += 1;
    if (i === start) return false;
  }
  return i === parts.length;
}

function relativeToContent(filePath, config, kind) {
  const root = path.resolve(config.root, config.content[kind]);
  return path.relative(root, filePath).replaceAll("\\", "/");
}

export function diagSafe(value) {
  return String(value).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, "?");
}

export function localeFromFile(filePath, config, kind = "posts") {
  const relative = relativeToContent(filePath, config, kind);
  const first = slugify(relative.split("/")[0]);
  return config.locales.supported.includes(first) && first !== config.locales.default ? first : config.locales.default;
}

export function storageIdFromFile(filePath, config, kind = "posts") {
  const relative = relativeToContent(filePath, config, kind);
  const locale = localeFromFile(filePath, config, kind);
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

function splitId(id) {
  const parts = String(id).split("::");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error(`[IDENTITY_INVALID] id=${id} expected=storageId::urlSlug fix=use the theme collection factory`);
  }
  return { storageId: parts[0], urlSlug: parts[1] };
}

function localeOfStorageId(storageId, config) {
  const first = storageId.split("/")[0];
  return config.locales.supported.includes(first) && first !== config.locales.default ? first : config.locales.default;
}

function contentKeyOf(storageId, locale, config) {
  return locale === config.locales.default ? storageId : storageId.slice(locale.length + 1);
}

/** Decode percent-sequences to canonical bytes string for collision detection (E-R2-002 §2.5). */
export function decodePctNormalized(declaredId) {
  let out = "";
  for (let i = 0; i < declaredId.length; i++) {
    if (declaredId[i] === "%" && i + 2 < declaredId.length) {
      const pair = declaredId.slice(i + 1, i + 3);
      if (PCT.test(pair)) {
        out += String.fromCharCode(Number.parseInt(pair, 16));
        i += 2;
        continue;
      }
    }
    out += declaredId[i];
  }
  return out;
}

function canonicalizePctHexUpper(declaredId) {
  let out = "";
  for (let i = 0; i < declaredId.length; i++) {
    if (declaredId[i] === "%" && i + 2 < declaredId.length) {
      const pair = declaredId.slice(i + 1, i + 3);
      if (PCT.test(pair)) {
        out += `%${pair.toUpperCase()}`;
        i += 2;
        continue;
      }
    }
    out += declaredId[i];
  }
  return out;
}

export function canonicalLocale(raw) {
  if (typeof raw !== "string" || !raw.trim()) return { error: "empty_locale", code: 4 };
  const norm = raw.trim().toLowerCase();
  if (!isWellFormedLocaleTag(norm)) return { error: "locale_not_canonical_bcp47_lowercase", code: 4, raw };
  return { normalized: norm };
}

export function normalizeDeclaredId(declaredIdRaw) {
  if (declaredIdRaw === undefined || declaredIdRaw === null) {
    return { error: "missing_declaredId", code: 2 };
  }
  const raw = String(declaredIdRaw);
  if (raw.trim() === "") return { error: "missing_declaredId", code: 2 };
  if (raw !== raw.trim()) return { error: "declaredId_has_surrounding_whitespace", code: 3 };
  const declaredId = canonicalizePctHexUpper(raw);
  if (declaredId.includes(":")) return { error: "unescaped_colon_in_declaredId", code: 3 };
  if (declaredId.includes("%")) {
    for (let i = 0; i < declaredId.length; i++) {
      if (declaredId[i] === "%") {
        const pair = declaredId.slice(i + 1, i + 3);
        if (pair.length !== 2 || !PCT.test(pair)) return { error: "invalid_pct_encoding_in_declaredId", code: 3 };
        i += 2;
      }
    }
  }
  if (!NSS_SAFE.test(declaredId)) {
    return { error: "declaredId_contains_forbidden_unencoded_chars", code: 3 };
  }
  return { declaredId, decoded: decodePctNormalized(declaredId) };
}

export function buildFeedUrn(declaredIdRaw, localeRaw) {
  const id = normalizeDeclaredId(declaredIdRaw);
  if (id.error) return id;
  const loc = canonicalLocale(localeRaw);
  if (loc.error) return loc;
  return { urn: `urn:post:${id.declaredId}:${loc.normalized}`, declaredId: id.declaredId, locale: loc.normalized, decoded: id.decoded };
}

// The only external identity field is explicit frontmatter `id` (E-R2-002 §1-2).
// A legacy `declaredId` field must never satisfy or override it.
export function explicitDeclaredId(data) {
  if (!data || typeof data !== "object") return undefined;
  if (Object.hasOwn(data, "id") && data.id !== null && String(data.id).trim() !== "") {
    return data.id;
  }
  return undefined;
}

export function resolveBuildInstantForEligibility(config) {
  if (config.buildInstant) return config.buildInstant;
  if (config.build?.instant) {
    try {
      return parseInstant(config.build.instant, { timeZone: config.site?.timeZone ?? "UTC" }).toISOString();
    } catch {
      return String(config.build.instant);
    }
  }
  return new Date().toISOString();
}

export function htmlEligibleData(data, config) {
  if (!data || typeof data !== "object") return false;
  if (data.private === true && config.preview?.private !== true) return false;
  if (config.isProd === false) return true;
  if (data.draft === true) return false;
  if (data.published === undefined) return false;
  const now = new Date(resolveBuildInstantForEligibility(config));
  try {
    const published = parseInstant(data.published, { timeZone: config.site?.timeZone ?? "UTC" });
    if (now < published) return false;
    if (data.expiresAt) {
      const expires = parseInstant(data.expiresAt, { timeZone: config.site?.timeZone ?? "UTC", endOfDay: true });
      if (now >= expires) return false;
    }
  } catch {
    return false;
  }
  return true;
}

export function feedEligibleData(data, config) {
  if (data.draft === true || data.private === true || data.unlisted === true || data.noindex === true) return false;
  if (data.published === undefined) return false;
  const now = new Date(resolveBuildInstantForEligibility(config));
  try {
    const published = parseInstant(data.published, { timeZone: config.site?.timeZone ?? "UTC" });
    if (now < published) return false;
    if (data.expiresAt) {
      const expires = parseInstant(data.expiresAt, { timeZone: config.site?.timeZone ?? "UTC", endOfDay: true });
      if (now >= expires) return false;
    }
  } catch {
    return false;
  }
  return true;
}

export function assertFeedIdentitiesUnique(entries, config) {
  const feedKeys = new Map();
  for (const entry of entries) {
    if (!feedEligibleData(entry.data, config)) continue;
    const { storageId } = splitId(entry.id);
    const locale = localeOfStorageId(storageId, config);
    const declaredId = explicitDeclaredId(entry.data);
    if (declaredId === undefined) {
      throw new Error(
        `[FEED_DECLARED_ID_MISSING] storageId=${diagSafe(storageId)} expected=explicit frontmatter id for feed entries actual=absent fix=add id: to the post frontmatter (OUT-0342)`,
      );
    }
    const built = buildFeedUrn(declaredId, locale);
    if (built.error) {
      throw new Error(
        `[FEED_URN_INVALID] storageId=${diagSafe(storageId)} declaredId=${diagSafe(declaredId)} locale=${diagSafe(locale)} reason=${built.error} fix=use RFC 8141-safe id and canonical BCP-47 locale`,
      );
    }
    const key = `${built.decoded}:${built.locale}`;
    if (feedKeys.has(key)) {
      throw new Error(
        `[FEED_URN_COLLISION] urn=${built.urn} entries=${diagSafe(feedKeys.get(key))},${diagSafe(storageId)} fix=make feed identities unique per locale (OUT-0414)`,
      );
    }
    feedKeys.set(key, storageId);
  }
}

export function identityOf(entry, config) {
  const { storageId, urlSlug } = splitId(entry.id);
  const locale = localeOfStorageId(storageId, config);
  const contentKey = contentKeyOf(storageId, locale, config);
  const declaredId = explicitDeclaredId(entry.data);
  const translationId = entry.data.translationKey ?? declaredId ?? contentKey;
  let feedId;
  if (declaredId !== undefined && feedEligibleData(entry.data, config)) {
    const built = buildFeedUrn(declaredId, locale);
    if (built.error) {
      throw new Error(
        `[FEED_URN_INVALID] declaredId=${diagSafe(declaredId)} locale=${diagSafe(locale)} reason=${built.error} fix=use RFC 8141-safe id and canonical BCP-47 locale`,
      );
    }
    feedId = built.urn;
  }
  return {
    locale,
    storageId,
    contentKey,
    declaredId,
    translationId,
    urlSlug,
    feedId,
    cacheKey: entry.digest ?? storageId,
  };
}

export function pageIdentityOf(entry, config) {
  const { storageId, urlSlug } = splitId(entry.id);
  const locale = localeOfStorageId(storageId, config);
  const contentKey = contentKeyOf(storageId, locale, config);
  return { locale, storageId, contentKey, declaredId: explicitDeclaredId(entry.data), urlSlug };
}