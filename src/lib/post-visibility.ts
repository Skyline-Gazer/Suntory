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

let cachedBuildInstantMs: number | undefined;

/** Build-time clock, fixed once per process (WP-L5-I4A D4). */
export function getBuildInstant(): Date {
	if (cachedBuildInstantMs === undefined) {
		const raw =
			typeof process !== "undefined"
				? process.env.SUNTORY_BUILD_INSTANT
				: undefined;
		if (typeof raw === "string" && raw !== "" && raw !== "unset") {
			const parsed = new Date(raw);
			cachedBuildInstantMs = Number.isNaN(parsed.getTime())
				? Date.now()
				: parsed.getTime();
		} else {
			cachedBuildInstantMs = Date.now();
		}
	}
	return new Date(cachedBuildInstantMs);
}

/** Whether `published` is on or before the build-time clock (WP-L5-I4A D6). */
export function isPublishedAsOfBuild(published: Date): boolean {
	return published.getTime() <= getBuildInstant().getTime();
}
