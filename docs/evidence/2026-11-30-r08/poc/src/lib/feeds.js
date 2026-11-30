// Locale feed assembly from the shared model.
// Canonical fidelity + contract fixes:
//  - RSS item links use the PRODUCT form: relative `url()`-style path passed
//    straight into @astrojs/rss — validate.py MEASURES whether the serializer
//    absolutizes it (RSS 2.0 does not require absolute IRIs; contract recommends
//    absolute).
//  - Atom entry URLs are absolute (product toAbsoluteUrl form, RFC 4287 required).
//  - Encrypted entries: keep listing, title + dates only; description emptied;
//    content = notice (canonical 9df2a1a policy).
//  - Feed content HTML gets root-relative resource refs absolutized (contract).
//  - RSS and Atom are built from ONE shared entry-set render (fixes D8).
import rss from "@astrojs/rss";
import { LOCALES, feedEntries, pagePath, absUrl } from "../data/posts.js";
import { buildAtomXml, stripInvalidXmlChars } from "./atom.js";
import { absolutizeRefs } from "./xml.js";

const BASE = import.meta.env.BASE_URL || "/";

export function originAbs() {
	const b = BASE === "/" ? "" : BASE.replace(/\/$/, "");
	return `https://poc.example.com${b}`;
}

function feedEntryView(e) {
	const notice = "<p><em>🔒 This article is password-protected.</em></p>";
	const bodyHtml = e.encrypted ? notice : stripInvalidXmlChars(e.body);
	return {
		title: e.title,
		linkAbs: absUrl(pagePath(e), BASE),
		published: new Date(e.published),
		updated: new Date(e.updated ?? e.published),
		description: e.encrypted ? "" : e.description,
		contentHtml: absolutizeRefs(bodyHtml, originAbs()),
	};
}

export function buildRss(locale) {
	const items = feedEntries(locale).map(feedEntryView);
	return rss({
		title: `R8 PoC (${locale})`,
		description: `RSS feed for locale ${locale}`,
		site: absUrl("/", BASE),
		items: items.map((item) => ({
			title: item.title,
			pubDate: item.published,
			description: item.description,
			link: item.linkAbs, // contract form: absolute canonical article links
			content: item.contentHtml,
		})),
		customData: `<language>${LOCALES[locale].rssLang}</language>`,
	});
}

export function buildAtom(locale, feedRelPath) {
	const items = feedEntries(locale).map(feedEntryView);
	const xml = buildAtomXml({
		title: `R8 PoC (${locale})`,
		subtitle: `Atom feed for locale ${locale}`,
		lang: LOCALES[locale].htmlLang,
		author: "R8 PoC Author",
		siteUrl: absUrl("/", BASE),
		feedUrl: absUrl(feedRelPath, BASE),
		items: items.map((item) => ({
			id: item.linkAbs,
			title: item.title,
			link: item.linkAbs,
			published: item.published,
			updated: item.updated,
			description: item.description,
			contentHtml: item.contentHtml,
		})),
	});
	return new Response(xml, {
		headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
	});
}
