import { removeFileExtension } from "@utils/url-utils";
import { ContentIdentityError } from "./content-identity";

export type PostSlugEntry = {
	id: string;
	filePath?: string;
};

export function assertUniquePostSlugsForLocale(
	posts: PostSlugEntry[],
	locale: string,
): void {
	const seen = new Map<string, string>();
	for (const post of posts) {
		const slug = removeFileExtension(post.id);
		const source = post.filePath ?? post.id;
		const prior = seen.get(slug);
		if (prior !== undefined) {
			throw new ContentIdentityError(
				"unescaped_colon_in_declaredId",
				5,
				`[POST_SLUG_COLLISION] slug=${slug} locale=${locale} entries=${prior}, ${source} fix=use distinct slugs within the same locale; file contents are not echoed (WP-L5-ML1 M7)`,
				[prior, source],
			);
		}
		seen.set(slug, source);
	}
}
