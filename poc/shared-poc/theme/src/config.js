// C1 config contract: strict key set, explicit diagnostics, one deprecated alias (pageSize).
// A removed key is never silently accepted; C2 removes the alias with a migration diagnostic.
export const VERSION = "0.0.0-poc.1";

const ALLOWED = ["locales", "defaultLocale", "archivePageSize", "siteTitle", "siteDescription", "pageSize"];
const LOCALE_TAG = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;

export class ConfigError extends Error {
  constructor(code, key, expected, actual, fix) {
    super(`[${code}] file=astro.config.mjs key=${key} expected=${expected} actual=${JSON.stringify(actual)} fix=${fix}`);
    this.name = "ConfigError";
    this.code = code;
  }
}

const fail = (code, key, expected, actual, fix) => {
  throw new ConfigError(code, key, expected, actual, fix);
};

export function validateOptions(raw = {}) {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    fail("CONFIG_TYPE", "options", "plain object", raw, "pass a plain object to suntoryTheme()");
  }

  const unknown = Object.keys(raw).filter((key) => !ALLOWED.includes(key));
  if (unknown.length > 0) {
    fail("CONFIG_UNKNOWN_KEY", unknown[0], ALLOWED.join("|"), raw[unknown[0]], "remove the unknown key or check the theme migration notes");
  }

  const locales = raw.locales ?? ["en"];
  if (!Array.isArray(locales) || locales.length === 0) {
    fail("CONFIG_LOCALES", "locales", "non-empty array of lowercase locale tags", locales, 'use e.g. locales: ["en", "ja"]');
  }
  for (const locale of locales) {
    if (typeof locale !== "string" || !LOCALE_TAG.test(locale)) {
      fail("CONFIG_LOCALE_TAG", "locales[]", "lowercase BCP-47 tag", locale, "use lowercase tags such as en or ja");
    }
  }
  if (new Set(locales).size !== locales.length) {
    fail("CONFIG_LOCALE_DUPLICATE", "locales", "unique tags", locales, "remove the duplicate locale");
  }

  const defaultLocale = raw.defaultLocale ?? locales[0];
  if (!locales.includes(defaultLocale)) {
    fail("CONFIG_DEFAULT_LOCALE", "defaultLocale", `one of ${locales.join(",")}`, defaultLocale, "add the locale to locales or change defaultLocale");
  }

  const deprecations = [];
  let archivePageSize = raw.archivePageSize;
  if (archivePageSize === undefined && raw.pageSize !== undefined) {
    archivePageSize = raw.pageSize;
    deprecations.push("[CONFIG_DEPRECATED_KEY] key=pageSize replacement=archivePageSize fix=rename pageSize to archivePageSize; C2 removes the alias");
  }
  archivePageSize ??= 10;
  if (!Number.isInteger(archivePageSize) || archivePageSize < 1 || archivePageSize > 100) {
    fail("CONFIG_ARCHIVE_PAGE_SIZE", "archivePageSize", "integer 1..100", archivePageSize, "set a page size between 1 and 100");
  }

  const siteTitle = raw.siteTitle ?? "Suntory PoC";
  if (typeof siteTitle !== "string" || siteTitle.trim() === "") {
    fail("CONFIG_SITE_TITLE", "siteTitle", "non-empty string", siteTitle, "set a non-empty site title");
  }
  const siteDescription = raw.siteDescription ?? "";
  if (typeof siteDescription !== "string") {
    fail("CONFIG_SITE_DESCRIPTION", "siteDescription", "string", siteDescription, "set a string description or omit it");
  }

  return { version: VERSION, locales, defaultLocale, archivePageSize, siteTitle, siteDescription, deprecations };
}
