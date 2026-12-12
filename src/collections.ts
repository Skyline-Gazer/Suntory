import { type CollectionConfig, defineCollection } from "astro/content/config";
import { glob } from "astro/loaders";
import { type ZodType, z } from "astro/zod";

type PostData = {
	slug?: string;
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
	slug?: string;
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

export type SuntoryCollectionOptions = {
	contentRoot?: string;
	pagesDirectory?: string;
};

type SuntoryCollections = {
	posts: ContentCollection<PostData>;
	spec: ContentCollection<Record<string, never>>;
	projects: ContentCollection<ProjectData>;
};

export function suntoryCollections({
	contentRoot = "content",
	pagesDirectory = "pages",
}: SuntoryCollectionOptions = {}): SuntoryCollections {
	const postsCollection: ContentCollection<PostData> = defineCollection({
		loader: glob({ pattern: "**/*.{md,mdx}", base: `./${contentRoot}/posts` }),
		schema: z.preprocess(
			(raw, ctx) => {
				// Diagnose legacy keys before strict validation, even if another field is invalid.
				if (raw && typeof raw === "object" && "private" in raw) {
					ctx.addIssue({
						code: "custom",
						path: ["private"],
						message:
							raw.private === false
								? 'Legacy field "private" was removed. Manually remove "private: false".'
								: 'Legacy field "private" was removed. Replace it with "draft: true" to keep this article unpublished.',
					});
				}
				return raw;
			},
			z
				.strictObject({
					password: z.unknown().optional(),
					passwordHint: z.unknown().optional(),
					encrypted: z.unknown().optional(),
					slug: z.string().optional(),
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
		),
	});

	const specCollection: ContentCollection<Record<string, never>> =
		defineCollection({
			loader: glob({
				pattern: "**/*.{md,mdx}",
				base: `./${contentRoot}/${pagesDirectory}`,
			}),
			schema: z.object({}),
		});

	const projectsCollection: ContentCollection<ProjectData> = defineCollection({
		loader: glob({
			pattern: "**/*.{md,mdx}",
			base: `./${contentRoot}/projects`,
		}),
		schema: z.strictObject({
			slug: z.string().optional(),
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

	return {
		posts: postsCollection,
		spec: specCollection,
		projects: projectsCollection,
	};
}
