// Direct routes and their attachments include unlisted and noindex posts.
// The content schema defaults an absent draft flag to false. Raw callers
// must fail closed on any other value that the schema would reject.
export function isPostRoutable(
	data: { draft?: unknown },
	isProd: boolean,
): boolean {
	return (
		data.draft === undefined ||
		data.draft === false ||
		(!isProd && data.draft === true)
	);
}
