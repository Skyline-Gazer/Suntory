import type { AstroIntegration, AstroUserConfig } from "astro";

export function themeExpressiveCode(): AstroIntegration;
export function themeMarkdown(
	postsDir?: string,
): Pick<NonNullable<AstroUserConfig["markdown"]>, "processor">;
