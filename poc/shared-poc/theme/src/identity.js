// Identity model: the internal id is storageId::urlSlug.
// storageId is path-derived and locale-qualified; urlSlug is presentation only.
import path from "node:path";
import { slugify } from "./slug.js";

function relativeToContent(filePath, config, kind) {
  const root = path.resolve(config.root, config.content[kind]);
  return path.relative(root, filePath).replaceAll("\\", "/");
}

export function localeFromFile(filePath, config, kind = "posts") {
  const relative = relativeToContent(filePath, config, kind);
  const first = relative.split("/")[0];
  return config.locales.supported.includes(first) && first !== config.locales.default ? first : config.locales.default;
}

export function storageIdFromFile(filePath, config, kind = "posts") {
  const relative = relativeToContent(filePath, config, kind);
  const locale = localeFromFile(filePath, config, kind);
  const withoutExt = relative.replace(/\.(md|mdx|markdown)$/i, "");
  const segments = withoutExt.split("/").filter((segment) => segment !== "index");
  const scoped =
    segments.length > 1 && config.locales.supported.includes(segments[0]) && segments[0] !== config.locales.default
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

export function identityOf(entry, config) {
  const { storageId, urlSlug } = splitId(entry.id);
  const locale = localeOfStorageId(storageId, config);
  const contentKey = contentKeyOf(storageId, locale, config);
  const declaredId = entry.data.declaredId;
  const translationId = entry.data.translationKey ?? declaredId ?? contentKey;
  const feedId = `urn:suntory:post:${declaredId ?? contentKey}:${locale}`;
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
  return { locale, storageId, contentKey, declaredId: entry.data.declaredId, urlSlug };
}
