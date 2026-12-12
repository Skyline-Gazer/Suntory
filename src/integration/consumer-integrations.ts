// Consumer-facing Astro integrations bundle (public export via suntory-theme entry).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import mdx from "@astrojs/mdx";
import svelte from "@astrojs/svelte";
import { themeExpressiveCode, themeMarkdown } from "./theme-markdown.mjs";

/** Integrations a thin consumer site should register before `suntoryTheme()`. */
export function suntoryIntegrations(): import("astro").AstroIntegration[] {
	return [
		{
			name: "suntory-markdown",
			hooks: {
				"astro:config:setup": ({ config, updateConfig }) => {
					updateConfig({
						markdown: themeMarkdown(
							fileURLToPath(new URL("content/posts/", config.root)),
						),
					});
				},
			},
		},
		svelte(),
		themeExpressiveCode(),
		mdx(),
		consumerIcons(),
	];
}

function consumerIcons(): import("astro").AstroIntegration {
	return {
		name: "suntory-consumer-icons",
		hooks: {
			"astro:config:setup": ({ config, updateConfig }) => {
				const rootManifest = new URL("../../package.json", import.meta.url);
				const siteManifest = new URL("package.json", config.root);
				const collections = new Map<string, string>();
				for (const manifest of [rootManifest, siteManifest]) {
					const resolve = createRequire(manifest).resolve;
					const packages = JSON.parse(readFileSync(manifest, "utf8"));
					for (const name of Object.keys({
						...packages.dependencies,
						...packages.devDependencies,
					})) {
						if (name.startsWith("@iconify-json/")) {
							collections.set(
								name.slice("@iconify-json/".length),
								resolve(`${name}/icons.json`),
							);
						}
					}
				}
				const moduleId = "\0virtual:astro-icon";
				updateConfig({
					vite: {
						plugins: [
							{
								name: "suntory-consumer-icons",
								resolveId: (id) =>
									id === "virtual:astro-icon" ? moduleId : undefined,
								load(id) {
									if (id !== moduleId) return;
									const icons = Object.fromEntries(
										[...collections].map(([name, file]) => [
											name,
											JSON.parse(readFileSync(file, "utf8")),
										]),
									);
									return `export default ${JSON.stringify(icons)}; export const config = {};`;
								},
							},
						],
					},
				});
			},
		},
	};
}
