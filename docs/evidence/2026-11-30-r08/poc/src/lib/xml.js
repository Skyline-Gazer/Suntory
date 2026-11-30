// XML/JSON-LD/HTML helpers.
export function escapeXml(value) {
	return String(value ?? "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&apos;");
}

export function cdata(value) {
	return `<![CDATA[${value.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;
}

export function stripInvalidXmlChars(str) {
	return str.replace(
		// biome-ignore lint/suspicious/noControlCharactersInRegex: https://www.w3.org/TR/xml/#charsets
		/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F\uFDD0-\uFDEF\uFFFE\uFFFF]/g,
		"",
	);
}

/**
 * JSON-LD safe serialization: escape `<`, `>`, `&` so a `</script>` sequence in
 * author content cannot terminate the JSON-LD element early (XSS/HTML break).
 */
export function jsonLdSafe(obj) {
	return JSON.stringify(obj)
		.replaceAll("<", "\\u003c")
		.replaceAll(">", "\\u003e")
		.replaceAll("&", "\\u0026")
		.replaceAll("\u2028", "\\u2028")
		.replaceAll("\u2029", "\\u2029");
}

/** Resolve root-relative resource references inside feed HTML to absolute URLs. */
export function absolutizeRefs(html, originBase) {
	return html.replaceAll(/(href|src)="\/(?!\/)/g, (_m, attr) => `${attr}="${originBase}/`);
}
