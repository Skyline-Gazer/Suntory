import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { tsImport } from "tsx/esm/api";

const theme = fileURLToPath(new URL(".", import.meta.url));
const src = join(theme, "src");
const pages = new URL("./src/pages/", import.meta.url);

export default async function firefly({ site = {}, overrides = {} } = {}) {
	const { createFireflyConfig } = await tsImport("./firefly.config.mjs", import.meta.url);
	const config = createFireflyConfig({ site, siteMode: true });
	const overrideAliases = [
		["@/layouts/MainGridLayout.astro", overrides.MainGridLayout],
		["@layouts/MainGridLayout.astro", overrides.MainGridLayout],
		["@components/layout/Footer.astro", overrides.Footer],
	].flatMap(([find, replacement]) => replacement ? [{ find, replacement: fileURLToPath(replacement) }] : []);
	const themeAliases = [
		["@", ""], ["@components", "components"], ["@assets", "assets"],
		["@constants", "constants"], ["@utils", "utils"], ["@i18n", "i18n"], ["@layouts", "layouts"],
	].map(([find, dir]) => ({ find, replacement: join(src, dir) }));

	return {
		...config,
		integrations: [
			{
				name: "firefly:package",
				hooks: {
					"astro:config:setup": ({ config, injectRoute, updateConfig }) => {
						const publicDir = new URL("firefly-public/", config.cacheDir);
						rmSync(publicDir, { recursive: true, force: true });
						mkdirSync(publicDir, { recursive: true });
						cpSync(join(theme, "public"), publicDir, { recursive: true });
						if (existsSync(config.publicDir)) cpSync(config.publicDir, publicDir, { recursive: true });
						updateConfig({ publicDir });

						for (const page of readdirSync(pages, { recursive: true }).sort()) {
							if (!/\.(astro|ts)$/.test(page)) continue;
							const path = page.replaceAll("\\", "/").replace(/\.(astro|ts)$/, "");
							const pattern = `/${path}`.replace(/\/index$/, "/");
							injectRoute({ pattern, entrypoint: new URL(page.replaceAll("\\", "/"), pages) });
						}
					},
				},
			},
			...config.integrations,
		],
		vite: {
			...config.vite,
			define: { ...config.vite.define, __FIREFLY_SITE__: JSON.stringify(site) },
			resolve: {
				alias: [
					...overrideAliases,
					...themeAliases,
					...Object.entries(config.vite.resolve.alias).map(([find, replacement]) => ({ find, replacement })),
				],
			},
			ssr: { noExternal: ["firefly"] },
			server: { ...config.vite.server, fs: { allow: [process.cwd(), theme] } },
		},
	};
}
