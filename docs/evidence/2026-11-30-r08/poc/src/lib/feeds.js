// Locale feed assembly — one shared model drives both RSS (via @astrojs/rss)
// and Atom (contract-fixed builder). Feed content = already-sanitized HTML fixture.
import rss from "@astrojs/rss";
import { LOCALES, entriesForLocale, clusterFor, localPath, absUrl } from "../data/posts.js";
import { buildAtomXml, stripInvalidXmlChars } from "./atom.js";

const BASE = import.meta.env.BASE_URL || "/";

function feedItem(entry) {
	const isEncrypted = Boolean(entry.encrypted);
	return {
		entry,
		isEncrypted,
		title: isEncrypted && !entry.title.startsWith("🔒") ? `🔒 ${entry.title}` : entry.title,
		// Existing product policy: encrypted posts stay listed, body replaced by notice.
		contentHtml: isEncrypted
			? "<p><em>🔒 This article is password-protected.</em></p>"
			: stripInvalidXmlChars(entry.body),
		description: isEncrypted ? "" : entry.description,
		published: new Date(entry.published),
		updated: new Date(entry.updated ?? entry.published),
	};
}

export function feedEntries(locale) {
	return entriesForLocale(locale).map(feedItem);
}

function itemLink(entry) {
	return absUrl(localPath(entry.locale, entry.slug), BASE);
}

export async function buildRss(locale, feedPath) {
	const items = feedEntries(locale);
	return rss({
		title: `R8 PoC (${locale})`,
		description: `RSS feed for locale ${locale}`,
		site: absUrl("/", BASE),
		items: items.map((item) => ({
			title: item.title,
			pubDate: item.published,
			description: item.description,
			link: itemLink(item.entry),
			content: item.contentHtml,
		})),
		customData: `<language>${LOCALES[locale].rssLang}</language>`,
	});
}

export function buildAtom(locale, feedPath) {
	const items = feedEntries(locale);
	return buildAtomXml({
		title: `R8 PoC (${locale})`,
		subtitle: `Atom feed for locale ${locale}`,
		lang: LOCALES[locale].htmlLang,
		author: "R8 PoC Author",
		siteUrl: absUrl("/", BASE),
		feedUrl: absUrl(feedPath, BASE),
		items: items.map((item) => ({
			id: itemLink(item.entry),
			title: item.title,
			link: itemLink(item.entry),
			published: item.published,
			updated: item.updated,
			description: item.description,
			contentHtml: item.contentHtml,
		})),
	});
}

export const LOCALE_LIST = Object.keys(LOCALES);
