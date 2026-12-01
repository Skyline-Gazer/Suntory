import themeConfig from "suntory-theme:config";

export function basePrefix() {
  const base = themeConfig.base || "/";
  return base === "/" ? "" : base.replace(/\/$/, "");
}

export function href(pathname) {
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${basePrefix()}${path}` || "/";
}

export function absolute(pathname) {
  return new URL(href(pathname), themeConfig.site).href;
}

export function localeHref(locale, rest = "") {
  const suffix = rest === "" ? "" : `/${rest.replace(/^\/+|\/+$/g, "")}`;
  return href(`/${locale}${suffix}/`);
}
