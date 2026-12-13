import type { CollectionEntry } from "astro:content";
import type { GetStaticPaths } from "astro";
import type { PublicProjection } from "@/integration/public-projection";
import {
	canonicalPostLocale,
	getSortedPosts,
	isPubliclyListed,
} from "./content-utils";

// The integration provides this virtual module for both source and packed builds.
const { default: projection }: { default: PublicProjection } = await import(
	"suntory-theme:public" as string
);
const { locales } = projection;

export const localePaths: GetStaticPaths = () =>
	locales.supported.map((locale) => ({ params: { locale } }));

// Root lists the default language. Mirrors have one path per post across locales.
export async function getExportPosts(
	locale: string | null = locales.default,
): Promise<CollectionEntry<"posts">[]> {
	return (await getSortedPosts()).filter(
		(post) =>
			isPubliclyListed(post.data, true) &&
			!Object.hasOwn(post.data, "private") &&
			!post.data.noindex &&
			(locale === null ||
				canonicalPostLocale(post, locales.default) === locale),
	);
}
