/**
 * R3-D7 route B/C source: the SAME config model expressed in Zod v4.
 * Overlay schema: strictObject (unknown keys REJECT, not silently stripped),
 * every config-map field .optional(), entity array items keep required fields.
 * Effective schema: completeness mirror of the merged defaults.
 * z.toJSONSchema() produces the IDE/artifact schema; z.infer() produces the TS types.
 */
import { z } from "zod";

const NavPreset = z.strictObject({ preset: z.enum(["home", "archive", "about"]) });
const NavCustom = z.strictObject({ name: z.string(), url: z.string() });
const NavItem = z.union([NavPreset, NavCustom]);
const ProfileLink = z.strictObject({ label: z.string(), url: z.string(), icon: z.string().optional() });

export const overlaySchemaZod = z.strictObject({
	site: z
		.strictObject({
			title: z.string().optional(),
			lang: z.string().optional(),
			timeZone: z.string().optional(),
		})
		.optional(),
	profile: z
		.strictObject({
			name: z.string().optional(),
			links: z.array(ProfileLink).optional(),
		})
		.optional(),
	nav: z.strictObject({ items: z.array(NavItem).optional() }).optional(),
	features: z
		.strictObject({
			comment: z
				.strictObject({
					enable: z.boolean().optional(),
					provider: z.enum(["twikoo", "giscus", "waline"]).optional(),
					accessToken: z.string().optional(),
				})
				.optional(),
			analytics: z.strictObject({ googleAnalyticsId: z.string().optional() }).optional(),
			demoPage: z.boolean().optional(),
		})
		.optional(),
});

export const effectiveSchemaZod = z.strictObject({
	site: z.strictObject({ title: z.string(), lang: z.string(), timeZone: z.string() }),
	profile: z.strictObject({ name: z.string(), links: z.array(ProfileLink) }),
	nav: z.strictObject({ items: z.array(NavItem) }),
	features: z.strictObject({
		comment: z.strictObject({
			enable: z.boolean(),
			provider: z.enum(["twikoo", "giscus", "waline"]).optional(),
			accessToken: z.string().optional(),
		}),
		analytics: z.strictObject({ googleAnalyticsId: z.string() }),
		demoPage: z.boolean(),
	}),
});

export const inferOverlayType = overlaySchemaZod; // z.infer<typeof overlaySchemaZod> is the TS type (route B)
