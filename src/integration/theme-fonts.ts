import { createRequire } from "node:module";
import type { AstroConfig } from "astro";
import { fontProviders } from "astro/config";
import { fontConfig, fontsList } from "../config";
import { collectUsedFontCssVars } from "../utils/fontHelper";

export function resolveThemeFonts(): NonNullable<AstroConfig["fonts"]> {
	if (!fontConfig.enable) return [];
	const resolve = createRequire(import.meta.url).resolve;
	const used = collectUsedFontCssVars(fontConfig);
	return fontsList
		.filter((f) => used.has(f.cssVariable))
		.map((f) => {
			let provider:
				| typeof f.provider
				| ReturnType<typeof fontProviders.google>
				| ReturnType<typeof fontProviders.local>;
			switch (f.provider) {
				case "google":
					provider = fontProviders.google();
					break;
				case "fontsource":
					provider = fontProviders.fontsource();
					break;
				case "local":
					provider = fontProviders.local();
					if (f.options?.variants)
						return {
							...f,
							provider,
							options: {
								...f.options,
								variants: f.options.variants.map((v) => ({
									...v,
									src: v.src.map((file) =>
										/^@fontsource\/[a-z-]+\/files\/[a-z0-9-]+\.woff2$/.test(
											file,
										)
											? resolve(file)
											: file,
									),
								})),
							},
						} as NonNullable<AstroConfig["fonts"]>[number];
					break;
				case "bunny":
					provider = fontProviders.bunny();
					break;
				case "fontshare":
					provider = fontProviders.fontshare();
					break;
				case "npm":
					provider = fontProviders.npm();
					break;
				default:
					provider = f.provider;
			}
			return { ...f, provider } as NonNullable<AstroConfig["fonts"]>[number];
		});
}
