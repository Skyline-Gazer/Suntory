/** Shared PoC context. Deterministic; derived from env only for routing/bases. */
export const SITE = "https://example.com";
export const DEFAULT_LOCALE = "en";
export const LOCALES = ["ja"];
export const EXCLUDE_TAGS = ["secret", "private"];
export const EXCLUDE_CATEGORIES = [];
export const NOW = "2026-11-30T00:00:00Z";

export function makeCtx() {
  const basePath = (import.meta.env?.BASE_URL ?? process.env.POIC_BASE ?? "/").replace(/\/$/, "");
  const prefixDefaultLocale = process.env.POIC_PREFIX === "1";
  return {
    siteUrl: SITE,
    basePath,
    defaultLocale: DEFAULT_LOCALE,
    locales: LOCALES,
    prefixDefaultLocale,
    now: new Date(NOW),
    indexDescriptionMaxLength: 200,
    excludeTags: EXCLUDE_TAGS,
    excludeCategories: EXCLUDE_CATEGORIES,
  };
}

/** Locale URL prefix; with prefixDefaultLocale=true the default locale is /en/. */
export function localePrefix(locale, ctx) {
  if (locale === ctx.defaultLocale) return ctx.prefixDefaultLocale ? `/${ctx.defaultLocale}` : "";
  return `/${locale}`;
}
