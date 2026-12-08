import { defineCollection } from "astro:content";
import type { CollectionConfig } from "astro/content/config";
import { glob } from "astro/loaders";
import { type ZodType, z } from "astro/zod";
import {
	buildFeedUrn,
	ContentIdentityError,
} from "../scripts/lib/content-identity";

type PostData = {
	title: string;
	published: Date;
	updated?: Date;
	draft: boolean;
	description: string;
	image: string;
	tags: string[];
	category: string | null;
	lang: string;
	pinned: boolean;
	author: string;
	sourceLink: string;
	licenseName: string;
	licenseUrl: string;
	comment: boolean;
	private: boolean;
	noindex: boolean;
	unlisted: boolean;
	/** E-R2-002 v1.1: explicit stable identity used for feed URNs. */
	id?: string;
	series: string;
	seriesOrder?: number;
	prevTitle: string;
	prevSlug: string;
	nextTitle: string;
	nextSlug: string;
};

type ProjectLink = {
	label: string;
	icon: string;
	value: string;
};

type ProjectData = {
	title: string;
	published: Date;
	draft: boolean;
	order?: number;
	description: string;
	image: string;
	tags: string[];
	link: ProjectLink[];
	status: string;
	lang: string;
};

type ContentCollection<T> = CollectionConfig<
	ZodType<T>,
	ReturnType<typeof glob>
>;

const postsCollection: ContentCollection<PostData> = defineCollection({
	loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" }),
	schema: z
		.object({
			title: z.string(),
			published: z.date(),
			updated: z.date().optional(),
			draft: z.boolean().optional().default(false),
			description: z.string().optional().default(""),
			image: z.string().optional().default(""),
			tags: z.array(z.string()).optional().default([]),
			category: z.string().optional().nullable().default(""),
			lang: z.string().optional().default(""),
			pinned: z.boolean().optional().default(false),
			author: z.string().optional().default(""),
			sourceLink: z.string().optional().default(""),
			licenseName: z.string().optional().default(""),
			licenseUrl: z.string().optional().default(""),
			comment: z.boolean().optional().default(true),
			// Canonical publication flags (OD-03 / ICR-OD-16, L5-WP-10):
			// draft/private = never published anywhere; noindex = render but keep out of
			// sitemap/feeds/listings; unlisted = direct URL renders but stays out of all
			// listings/feeds/indexes. Fail closed on legacy encryption keys below.
			private: z.boolean().optional().default(false),
			noindex: z.boolean().optional().default(false),
			unlisted: z.boolean().optional().default(false),
			series: z.string().optional().default(""),
			seriesOrder: z.number().optional(),
			// E-R2-002 v1.1 (BLK-02=A): explicit stable identity. Optional at the
			// schema level so draft/quarantine posts still parse; feed-eligible
			// entries are required to carry one by the build-time uniqueness
			// assertion below (exit 2 family — never a slug/path fallback).
			id: z.string().optional(),

			/* For internal use */
			prevTitle: z.string().default(""),
			prevSlug: z.string().default(""),
			nextTitle: z.string().default(""),
			nextSlug: z.string().default(""),
		})
		// Keep unknown keys so the fail-closed check below can see legacy fields
		// (z.object's default strip mode would silently drop them first).
		.passthrough()
		// P2-NEW-OD-01 / SEC-R11-01 (L5-WP-10): legacy encryption keys fail closed.
		// Never silently stripped, auto-decrypted, or auto-published — the build
		// aborts with the offending file's route so the author can migrate.
		.superRefine((data, ctx) => {
			for (const key of ["password", "passwordHint", "encrypted"]) {
				if (key in data) {
					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						path: [key],
						message: `LEGACY_ENCRYPTION_FORBIDDEN: frontmatter key "${key}" is no longer supported (F-34 removal, L5-WP-10). Remove the key and publish the content plainly, or move the file to src/content/_quarantine/`,
					});
				}
			}
		}),
});

const specCollection: ContentCollection<Record<string, never>> =
	defineCollection({
		loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/spec" }),
		schema: z.object({}),
	});

const projectsCollection: ContentCollection<ProjectData> = defineCollection({
	loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/projects" }),
	schema: z.object({
		title: z.string(),
		published: z.date(),
		draft: z.boolean().optional().default(false),
		order: z.number().optional(),
		description: z.string().optional().default(""),
		image: z.string().optional().default(""),
		tags: z.array(z.string()).optional().default([]),
		link: z
			.array(
				z.object({
					label: z.string(),
					icon: z.string().optional().default(""),
					value: z.string(),
				}),
			)
			.optional()
			.default([]),
		status: z.string().optional().default(""),
		lang: z.string().optional().default(""),
	}),
});

export const collections: {
	posts: typeof postsCollection;
	spec: typeof specCollection;
	projects: typeof projectsCollection;
} = {
	posts: postsCollection,
	spec: specCollection,
	projects: projectsCollection,
};

/**
 * E-R2-002 v1.1 per-entry declaredId validation (BLK-02=A). Exported for the
 * build-time feed gate in content-utils: every feed-eligible post must carry
 * an explicit frontmatter `id` that survives the RFC 8141 declaredId grammar
 * and the canonical-locale check. Missing ids fail closed (exit 2 family)
 * with an actionable diagnostic — identity never falls back to contentKey,
 * slug, URL, or path.
 */
export function validateFeedIdentity(
	declaredId: unknown,
	locale: unknown,
	sourcePath: string,
): { urn: string; declaredId: string; locale: string; decoded: string } {
	const built = buildFeedUrn(declaredId, locale);
	if (!built.ok) {
		const missing = built.error === "missing_declaredId";
		throw new ContentIdentityError(
			built.error,
			built.code,
			`[FEED_${missing ? "DECLARED_ID_MISSING" : "URN_INVALID"}] source=${sourcePath} declaredId=${missing ? "(absent)" : String(declaredId)} locale=${String(locale)} reason=${built.error} fix=${missing ? 'add a stable "id:" frontmatter key to the post; identity never falls back to contentKey, slug, URL, or path (OUT-0342, E-R2-002 v1.1 exit 2)' : "use an RFC 8141-safe id (pct-encode any character outside A-Za-z0-9._~!$&'()*+,;=@-) and a canonical BCP-47 locale (OUT-0342, E-R2-002 v1.1 exit 3/4)"}`,
			[sourcePath],
		);
	}
	return {
		urn: built.urn,
		declaredId: built.declaredId,
		locale: built.locale,
		decoded: built.decoded,
	};
}
