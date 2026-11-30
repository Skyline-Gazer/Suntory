// Shared deterministic publication model (R8 closeout).
// Translation identity = explicit `translationKey` (NOT slug): clusters form by
// key. Slug equality without a shared key must NOT cluster (counter-example
// fixture). One record per (translationKey, locale).

export const SITE_URL = "https://poc.example.com";

// locale -> path prefix + hreflang (Google-legal) + htmlLang (BCP47) +
// rssLang (contract) + ogLocale (Open Graph language_TERRITORY underscore form)
export const LOCALES = {
	en: { prefix: "", hreflang: "en", htmlLang: "en", rssLang: "en", ogLocale: "en_US" },
	ja: { prefix: "ja", hreflang: "ja", htmlLang: "ja", rssLang: "ja", ogLocale: "ja_JP" },
	"zh-cn": { prefix: "zh-cn", hreflang: "zh-Hans", htmlLang: "zh-Hans", rssLang: "zh-Hans", ogLocale: "zh_CN" },
	fr: { prefix: "fr", hreflang: "fr", htmlLang: "fr", rssLang: "fr", ogLocale: "fr_FR" },
};
export const DEFAULT_LOCALE = "en";

// POC_RENAME=1 simulates a post rename (variant E): slug changes, key stays.
const RENAMED = process.env.POC_RENAME === "1";
const enSlugFor = (slug) => (RENAMED && slug === "legacy-en-slug" ? "renamed-en-slug" : slug);

const RAW = [
	// — full cluster: same key + same slug across locales —
	{ key: "k-hello", slug: "hello-world", locale: "en", title: "Hello World", description: "Full cluster en+ja+zh.", published: "2026-05-01T10:00:00+08:00", updated: "2026-06-15T09:30:00+08:00", body: '<p>English body with a <a href="/hello-world/">relative self link</a> and an <img src="/img/a.png" alt="a">.</p>' },
	{ key: "k-hello", slug: "hello-world", locale: "ja", title: "こんにちは世界", description: "日本語版です。", published: "2026-05-01T10:00:00+08:00", updated: "2026-06-15T09:30:00+08:00", body: "<p>日本語の本文。</p>" },
	{ key: "k-hello", slug: "hello-world", locale: "zh-cn", title: "你好世界", description: "简体中文版。", published: "2026-05-01T10:00:00+08:00", updated: "2026-06-15T09:30:00+08:00", body: "<p>简体中文正文。</p>" },

	// — REAL translation with DIFFERENT slugs (key-identity test, D7) —
	{ key: "k-renamed", slug: "legacy-en-slug", locale: "en", title: "Renamed Cluster EN", description: "Different slug per locale, one key.", published: "2026-04-01T00:00:00Z", body: "<p>EN half of a cross-slug translation pair.</p>" },
	{ key: "k-renamed", slug: "renamed-ja-slug", locale: "ja", title: "リネーム済みクラスター", description: "別スラッグ同キー。", published: "2026-04-01T00:00:00Z", body: "<p>ja half of cross-slug pair.</p>" },

	// — same slug, NO translation relation (counter-example, D7) —
	{ key: "k-clash-en", slug: "clash", locale: "en", title: "Clash EN (unrelated)", description: "Same slug, different key.", published: "2026-03-01T00:00:00Z", body: "<p>English page at /clash/.</p>" },
	{ key: "k-clash-ja", slug: "clash", locale: "ja", title: "クラッシュ JA（無関係）", description: "同一スラッグ別キー。", published: "2026-03-02T00:00:00Z", body: "<p>Japanese page at /ja/clash/ — not a translation.</p>" },

	// — escaping + JSON-LD safety —
	{ key: "k-escape", slug: "escaping-test", locale: "en", title: '</script><script>alert(1)</script> & B <Tags> "Q"', description: "5 < 6 & 7 > 5 — 中文 & emoji 🎉 — ]]> and </script>", published: "2026-03-20T00:00:00Z", body: "<p>Ampersand & CDATA end ]]> plus </p>" },

	// — single-locale —
	{ key: "k-jasolo", slug: "ja-solo-post", locale: "ja", title: "日本語のみの記事", description: "ja-only.", published: "2026-02-11T09:00:00+09:00", body: "<p>日本語のみ。</p>" },

	// — protected states —
	// Canonical 9df2a1a policy: encrypted page = masked body + meta robots
	// "noindex, noarchive"; removed from sitemap; feeds keep title+dates only,
	// description emptied, content = notice. PoC models that exact projection.
	{ key: "k-enc", slug: "encrypted-demo", locale: "en", title: "Encrypted Demo", description: "MUST-NOT-APPEAR-IN-FEEDS", published: "2026-01-05T08:00:00Z", body: "<p>SECRET-PLAINTEXT-BODY-MUST-NOT-LEAK</p>", encrypted: true },
	{ key: "k-noi", slug: "noindex-demo", locale: "en", title: "Noindex Demo", description: "Accessible page, excluded from sitemap+feeds.", published: "2026-01-06T08:00:00Z", body: "<p>Noindex body — page must exist.</p>", noindex: true },
	{ key: "k-dr", slug: "draft-demo", locale: "en", title: "Draft Demo", description: "Draft.", published: "2026-01-07T08:00:00Z", body: "<p>Draft body.</p>", draft: true },
];

// ---- eligibility predicates (one source for every surface) ----
export function builds(e) { return !e.draft; }                 // HTML page exists
export function indexable(e) { return !e.draft && !e.noindex && !e.encrypted; } // sitemap + hreflang
export function feedable(e) { return !e.draft && !e.noindex; }  // RSS/Atom listing

export const ENTRIES = RAW.map((e) => ({ ...e, slug: enSlugFor(e.slug) }));

export function pagePath(e) {
	const prefix = LOCALES[e.locale].prefix;
	return prefix ? `/${prefix}/${e.slug}/` : `/${e.slug}/`;
}
export function localPath(locale, slug) {
	const prefix = LOCALES[locale].prefix;
	if (!slug) return prefix ? `/${prefix}/` : "/";
	return prefix ? `/${prefix}/${slug}/` : `/${slug}/`;
}

/** Translation cluster for hreflang: same key, indexable, self included. */
export function clusterFor(e) {
	return ENTRIES.filter((c) => c.key === e.key && indexable(c) && c.locale !== "fr");
}

/** Reciprocal alternates (self + all cluster members; x-default → en member). */
export function alternatesFor(e) {
	const cluster = clusterFor(e);
	const links = cluster.map((c) => ({ hreflang: LOCALES[c.locale].hreflang, path: pagePath(c) }));
	const en = cluster.find((c) => c.locale === DEFAULT_LOCALE);
	if (en && cluster.length > 1) {
		links.push({ hreflang: "x-default", path: pagePath(en) });
	}
	return links;
}

export function absUrl(path, base) {
	const b = base ?? "/";
	const normalized = b.endsWith("/") ? b : `${b}/`;
	return new URL(normalized.replace(/^\//, "") + path.replace(/^\//, ""), SITE_URL).href;
}

export function feedEntries(locale) {
	return ENTRIES.filter((e) => e.locale === locale && feedable(e));
}
