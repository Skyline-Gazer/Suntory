const FIELD_OPENER = /^(\s*)(:{3,})[\t ]*field(?:-group)?(?:[\t ]|$)/i;
const FENCE_OPENER = /^[\t ]{0,3}(`{3,}|~{3,})/;

/** Normalizes spaced field containers for the directive parser. */
export function remarkFields() {
	const parser = this.parser;
	this.parser = function parseFields(source) {
		if (typeof source !== "string" || !source.includes("field"))
			return parser(source);
		let fence = null;
		const normalized = source
			.split(/(\r?\n)/)
			.map((part) => {
				if (part === "\n" || part === "\r\n") return part;

				const fenceMatch = part.match(FENCE_OPENER);
				if (fenceMatch) {
					const marker = fenceMatch[1];
					if (!fence) {
						fence = { character: marker[0], length: marker.length };
					} else if (
						marker[0] === fence.character &&
						marker.length >= fence.length &&
						new RegExp(
							`^[\\t ]{0,3}${fence.character}{${fence.length},}[\\t ]*$`,
						).test(part)
					) {
						fence = null;
					}
					return part;
				}

				if (fence) return part;

				const match = part.match(FIELD_OPENER);
				if (!match) return part;
				const prefix = part.slice(
					0,
					match[0].length - match[0].trimStart().length,
				);
				const marker = match[2];
				const rest = part.slice(match[0].length).trim();
				const name = /field-group/i.test(match[0]) ? "field-group" : "field";
				if (name === "field-group" || !rest) return `${prefix}${marker}${name}`;
				if (rest.startsWith("{") || rest.startsWith("["))
					return `${prefix}${marker}${name}${rest}`;
				return `${prefix}${marker}${name}{name="${rest.replaceAll('"', "&quot;")}"}`;
			})
			.join("");
		return parser(normalized);
	};
}
