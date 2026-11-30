// Shared deterministic publication model — one source for pages, feeds, sitemap,
// canonical/hreflang. This is the PoC for the R8 "unified publication contract".

export const SITE_URL = "https://poc.example.com";

// locale -> { pathPrefix ("" = default locale at root), hreflang (Google-legal
// ISO 639-1 + optional ISO 3166-1/ISO 15924), htmlLang, rssLanguage }
export const LOCALES = {
	en: { prefix: "", hreflang: "en", htmlLang: "en", rssLang: "en" },
	ja: { prefix: "ja", hreflang: "ja", htmlLang: "ja", rssLang: "ja" },
	"zh-cn": { prefix: "zh-cn", hreflang: "zh-Hans", htmlLang: "zh-Hans", rssLang: "zh-Hans" },
	fr: { prefix: "fr", hreflang: "fr", htmlLang: "fr", rssLang: "fr" },
};
export const DEFAULT_LOCALE = "en";

/**
 * Entry shape: one record per (slug, locale) translation.
 * slug is the translation identity (PoC stand-in for R2's translation graph).
 */
export const ENTRIES = [
	{
		slug: "hello-world",
		locale: "en",
		title: "Hello World",
		description: "Full cluster: en + ja + zh-Hans translations.",
		published: "2026-05-01T10:00:00+08:00",
		updated: "2026-06-15T09:30:00+08:00",
		body: "<p>English body with a relative-looking <a href=\"/hello-world/\">self link</a>.</p>",
	},
	{
		slug: "hello-world",
		locale: "ja",
		title: "こんにちは世界",
		description: "日本語版です。",
		published: "2026-05-01T10:00:00+08:00",
		updated: "2026-06-15T09:30:00+08:00",
		body: "<p>日本語の本文。</p>",
	},
	{
		slug: "hello-world",
		locale: "zh-cn",
		title: "你好世界",
		description: "简体中文版。",
		published: "2026-05-01T10:00:00+08:00",
		updated: "2026-06-15T09:30:00+08:00",
		body: "<p>简体中文正文。</p>",
	},
	{
		slug: "en-only-post",
		locale: "en",
		title: "English Only Post",
		description: "No translation cluster; must not get phantom alternates.",
		published: "2026-04-10T12:00:00Z",
		body: "<p>English only body.</p>",
	},
	{
		slug: "escaping-test",
		locale: "en",
		title: "A & B <Tags> \"Quotes\" 'Apos'",
		description: "Escaping: 5 < 6 & 7 > 5 — 中文 & emoji 🎉",
		published: "2026-03-20T00:00:00Z",
		body: "<p>Ampersand & lt-test &lt; CDATA end: ]]> and entity &amp;copy; \"q\" 'a' 中文🎉</p>",
	},
	{
		slug: "ja-solo-post",
		locale: "ja",
		title: "日本語のみの記事",
		description: "ja-only article (partial translation coverage).",
		published: "2026-02-11T09:00:00+09:00",
		body: "<p>日本語のみ。</p>",
	},
	{
		slug: "encrypted-demo",
		locale: "en",
		title: "🔒 Encrypted Demo",
		description: "ENCRIPTION_NOTICE_PLACEHOLDER",
		published: "2026-01-05T08:00:00Z",
		body: "<p>SECRET-PLAINTEXT-BODY-MUST-NOT-LEAK</p>",
		encrypted: true,
	},
	{
		slug: "noindex-demo",
		locale: "en",
		title: "Noindex Demo",
		description: "Must be excluded from sitemap and feeds.",
		published: "2026-01-06T08:00:00Z",
		body: "<p>Noindex body.</p>",
		noindex: true,
	},
	{
		slug: "draft-demo",
		locale: "en",
		title: "Draft Demo",
		description: "Draft: excluded everywhere in PROD.",
		published: "2026-01-07T08:00:00Z",
		body: "<p>Draft body.</p>",
		draft: true,
	},
];

// ---- URL + graph helpers -------------------------------------------------

export function localPath(locale, slug) {
	const prefix = LOCALES[locale].prefix;
	if (!slug) return prefix ? `/${prefix}/` : "/";
	return prefix ? `/${prefix}/${slug}/` : `/${slug}/`;
}

export function publishedEntries() {
	return ENTRIES.filter((e) => !e.draft && !e.noindex);
}

export function entriesForLocale(locale) {
	return publishedEntries().filter((e) => e.locale === locale);
}

/** Translation cluster: all published entries sharing the slug. */
export function clusterFor(slug) {
	return publishedEntries().filter((e) => e.slug === slug);
}

/** Reciprocal hreflang alternates for one entry (self included). */
export function alternatesFor(entry, withXDefault = true) {
	const cluster = clusterFor(entry.slug);
	const links = cluster.map((c) => ({
		hreflang: LOCALES[c.locale].hreflang,
		href: localPath(c.locale, c.slug),
	}));
	if (withXDefault) {
		const en = cluster.find((c) => c.locale === DEFAULT_LOCALE);
		if (en && !links.some((l) => l.hreflang === "x-default")) {
			links.push({ hreflang: "x-default", href: localPath(en.locale, en.slug) });
		}
	}
	return links;
}

// Base-path aware absolute URL (import.meta.env.BASE_URL is "" or "/blog/" inside Astro).
export function absUrl(path, base) {
	const b = base ?? "/";
	const normalized = b.endsWith("/") ? b : `${b}/`;
	return new URL(normalized.replace(/^\//, "") + path.replace(/^\//, ""), SITE_URL).href;
}
