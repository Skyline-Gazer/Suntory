/**
 * Resolves how a navigation bar icon should render (URL image vs Iconify name).
 */
export type NavIconResolution =
	| { kind: "url"; src: string }
	| { kind: "iconify"; name: string }
	| { kind: "none" };

function isIconUrlString(value: string): boolean {
	return (
		value.startsWith("http://") ||
		value.startsWith("https://") ||
		value.startsWith("//") ||
		value.startsWith("/")
	);
}

export function resolveNavIcon(
	icon?: string,
	iconurl?: string,
): NavIconResolution {
	if (iconurl?.trim()) {
		return { kind: "url", src: iconurl.trim() };
	}
	if (!icon?.trim()) {
		return { kind: "none" };
	}
	const trimmed = icon.trim();
	if (isIconUrlString(trimmed)) {
		return { kind: "url", src: trimmed };
	}
	return { kind: "iconify", name: trimmed };
}
