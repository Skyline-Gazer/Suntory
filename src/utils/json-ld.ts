/**
 * Serialize structured data for a `<script type="application/ld+json">` block.
 *
 * `JSON.stringify` leaves `<`, `>` and `&` untouched, so a post title such as
 * `</script><img …>` would close the block and inject markup. U+2028 and
 * U+2029 are escaped too: they are valid in JSON strings but terminate a line
 * in the script grammar. `\uXXXX` is equivalent JSON, so consumers are
 * unaffected.
 */
export function serializeJsonLd(value: unknown): string {
	return JSON.stringify(value).replace(
		/[<>&\u2028\u2029]/g,
		(char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`,
	);
}
