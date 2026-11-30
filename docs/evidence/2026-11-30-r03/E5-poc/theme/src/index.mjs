// R3 PoC integration: one-line glue, two-phase validation, client/server split.
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadThemeConfig, CLIENT_WHITELIST } from "./loader.mjs";

const CLIENT_ID = "virtual:suntory-config/client";
const SERVER_ID = "virtual:suntory-config/server";
const RES_C = "\0" + CLIENT_ID;
const RES_S = "\0" + SERVER_ID;

export default function suntoryMini(options = {}) {
	let client = null;
	let server = null;
	return {
		name: "suntory-mini",
		hooks: {
			"astro:config:setup": ({ updateConfig, injectRoute, addWatchFile, logger }) => {
				const root = options.root ?? process.cwd();
				const { effective, client: pub, source } = loadThemeConfig(root);
				client = pub;
				server = effective;
				logger.info(`theme config loaded (${source ?? "defaults only"}); client-exposed keys: ${CLIENT_WHITELIST.length}`);
				const file = join(root, "suntory.yaml");
				if (existsSync(file)) addWatchFile(file); // dev restart on config change
				const plugin = {
					name: "suntory-mini-config",
					enforce: "pre",
					resolveId(id) {
						if (id === CLIENT_ID) return RES_C;
						if (id === SERVER_ID) return RES_S;
					},
					load(id) {
						if (id === RES_C) return `export default ${JSON.stringify(client)};`;
						if (id === RES_S) return `export default ${JSON.stringify(server)};`;
					},
				};
				updateConfig({ vite: { plugins: [plugin] } });
				if (effective.features.demoPage !== false) {
					injectRoute({
						pattern: "/suntory-demo",
						entrypoint: join(fileURLToPath(new URL(".", import.meta.url)), "pages", "demo.astro"),
						prerender: true,
					});
				}
			},
		},
	};
}

// Test helper (R3-D3): content hash of the user config file, proving the loader
// never rewrites it.
export function fileHash(root, file = "suntory.yaml") {
	return createHash("sha256").update(readFileSync(join(root, file))).digest("hex");
}
