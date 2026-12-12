import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import type { AstroConfig } from "astro";
import { siteConfig } from "../config";
import type { PublicProjection } from "./public-projection";

/** Package root (works from source in the monorepo and from dist/ in the tarball). */
export function themePackageRoot(moduleUrl: string): string {
	const here = path.dirname(fileURLToPath(moduleUrl));
	if (here.endsWith(`${path.sep}dist${path.sep}integration`)) {
		return path.resolve(here, "../..");
	}
	if (here.endsWith(`${path.sep}src${path.sep}integration`)) {
		return path.resolve(here, "../..");
	}
	return path.resolve(here, "..");
}

export function themeViteAliases(
	packageRoot: string,
): NonNullable<AstroConfig["vite"]>["resolve"] {
	const src = path.join(packageRoot, "src");
	const requireFromPackage = createRequire(
		path.join(packageRoot, "package.json"),
	);
	const calloutsTheme = requireFromPackage.resolve(
		`rehype-callouts/theme/${siteConfig.post.rehypeCallouts.theme}`,
	);
	return {
		alias: {
			"@": src,
			"@components": path.join(src, "components"),
			"@assets": path.join(src, "assets"),
			"@constants": path.join(src, "constants"),
			"@utils": path.join(src, "utils"),
			"@i18n": path.join(src, "i18n"),
			"@layouts": path.join(src, "layouts"),
			"@rehype-callouts-theme": calloutsTheme,
		},
	};
}

export function themeVitePlugins(
	packageRoot: string,
	projection: PublicProjection,
): NonNullable<AstroConfig["vite"]>["plugins"] {
	const siteModule = path.join(packageRoot, "src/config/siteConfig.ts");
	const [language, ...localeParts] = projection.locales.default.split("-");
	const defaults = {
		title: projection.site.title,
		description: projection.site.description,
		lang: [language, ...localeParts.map((part) => part.toUpperCase())].join(
			"_",
		),
		site_url: projection.siteUrl,
	};
	return [
		tailwindcss(),
		{
			name: "suntory-consumer-site-config",
			enforce: "pre",
			transform(code, id) {
				if (id !== siteModule) return;
				return {
					code: `${code}\nObject.assign(siteConfig, ${JSON.stringify(defaults)});`,
					map: null,
				};
			},
		},
	];
}
