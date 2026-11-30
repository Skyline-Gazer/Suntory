// Atom 1.0 (RFC 4287) builder — contract form: xml:lang, feed <id> = feed URL,
// RFC3339 timestamps, deterministic empty-feed <updated> documented below.
import { escapeXml, cdata, stripInvalidXmlChars } from "./xml.js";

// Contract: empty feeds emit a DETERMINISTIC epoch timestamp instead of the
// build clock (baseline 9df2a1a used `new Date()` — non-reproducible).
export const EMPTY_FEED_UPDATED = new Date(0).toISOString();

export function buildAtomXml({ title, subtitle, lang, author, siteUrl, feedUrl, items }) {
	const latestUpdated = items.reduce(
		(latest, item) => (item.updated > latest ? item.updated : latest),
		new Date(0),
	);

	const entries = items
		.map(
			(item) => `  <entry>
    <title>${escapeXml(item.title)}</title>
    <link href="${escapeXml(item.link)}" rel="alternate" type="text/html"/>
    <id>${escapeXml(item.id)}</id>
    <published>${item.published.toISOString()}</published>
    <updated>${item.updated.toISOString()}</updated>
    ${item.description ? `<summary>${escapeXml(item.description)}</summary>` : ""}
    <content type="html">${cdata(item.contentHtml)}</content>
    <author><name>${escapeXml(author)}</name></author>
  </entry>`,
		)
		.join("\n");

	return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${escapeXml(lang)}">
  <title>${escapeXml(title)}</title>
  <subtitle>${escapeXml(subtitle)}</subtitle>
  <link href="${escapeXml(siteUrl)}" rel="alternate" type="text/html"/>
  <link href="${escapeXml(feedUrl)}" rel="self" type="application/atom+xml"/>
  <id>${escapeXml(feedUrl)}</id>
  <updated>${items.length ? latestUpdated.toISOString() : EMPTY_FEED_UPDATED}</updated>
${entries}
</feed>
`;
}

export { stripInvalidXmlChars };
