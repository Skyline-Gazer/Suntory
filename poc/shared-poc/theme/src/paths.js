import config from "suntory-theme:public";
import { loadPages, loadPosts, sortPosts } from "./data.js";
import { termFor, termIdsOf } from "./taxonomy.js";

export function localePrefix(locale) {
  return locale === config.locales.default ? "" : `/${locale}`;
}

export function href(pathname) {
  const base = config.base === "/" ? "" : config.base.replace(/\/$/, "");
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${base}${path}` || "/";
}

export function absolute(pathname) {
  return new URL(href(pathname), config.siteUrl).href;
}

export function postPath(item) {
  return `${localePrefix(item.identity.locale)}/posts/${item.identity.urlSlug}/`;
}

export function tagPath(locale, slug) {
  return `${localePrefix(locale)}/tags/${slug}/`;
}

export function archivePath(locale, pageNumber) {
  const prefix = localePrefix(locale);
  return pageNumber === 1 ? `${prefix}/archive/` : `${prefix}/archive/page/${pageNumber}/`;
}

export function pagePath(item) {
  return `${localePrefix(item.identity.locale)}/${item.identity.urlSlug}/`;
}

function localesFor(mode) {
  return mode === "default"
    ? [config.locales.default]
    : config.locales.supported.filter((locale) => locale !== config.locales.default);
}

function paramsFor(mode, locale, path) {
  return mode === "default" ? { path } : { locale, path };
}

export async function htmlPaths(mode) {
  const posts = sortPosts(await loadPosts(config), config);
  const pages = await loadPages(config);
  const paths = [];

  for (const locale of localesFor(mode)) {
    paths.push({ params: paramsFor(mode, locale, undefined), props: { kind: "home", locale } });

    for (const item of posts) {
      if (item.identity.locale !== locale || item.publication.html !== true) continue;
      paths.push({ params: paramsFor(mode, locale, `posts/${item.identity.urlSlug}`), props: { kind: "post", item } });
    }

    const termIds = new Set();
    for (const item of posts) {
      if (item.identity.locale !== locale || item.publication.html !== true) continue;
      for (const termId of termIdsOf(item.entry)) termIds.add(termId);
    }
    for (const termId of [...termIds].sort()) {
      const term = termFor(config, termId, locale);
      paths.push({ params: paramsFor(mode, locale, `tags/${term.slug}`), props: { kind: "tag", locale, termId } });
    }

    const listed = posts.filter((item) => item.identity.locale === locale && item.publication.list === true);
    const total = Math.max(1, Math.ceil(listed.length / config.archive.pageSize));
    for (let pageNumber = 1; pageNumber <= total; pageNumber += 1) {
      paths.push({
        params: paramsFor(mode, locale, pageNumber === 1 ? "archive" : `archive/page/${pageNumber}`),
        props: { kind: "archive", locale, pageNumber, total },
      });
    }

    for (const item of pages) {
      if (item.identity.locale !== locale) continue;
      paths.push({ params: paramsFor(mode, locale, item.identity.urlSlug), props: { kind: "page", item } });
    }
  }
  return paths;
}

export async function endpointPaths(mode, kind) {
  if (kind === "mirror") {
    const posts = sortPosts(await loadPosts(config), config);
    return localesFor(mode).flatMap((locale) =>
      posts
        .filter((item) => item.identity.locale === locale && item.publication.mirror === true)
        .map((item) => ({
          params: mode === "default" ? { slug: item.identity.urlSlug } : { locale, slug: item.identity.urlSlug },
        })),
    );
  }
  return localesFor(mode).map((locale) => ({
    params: mode === "default" ? {} : { locale },
  }));
}
