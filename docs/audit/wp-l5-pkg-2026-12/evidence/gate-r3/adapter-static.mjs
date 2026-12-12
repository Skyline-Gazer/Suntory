import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";
import { parse } from "yaml";
import suntoryTheme, { suntoryIntegrations } from "suntory-theme";

// Static output by default. To deploy on a platform adapter, install and
// configure your own adapter (see README.md — not bundled with suntory-theme).
export default defineConfig({
	site: "https://example.test",
	output: "static",
 adapter: cloudflare({prerenderEnvironment:"node"}),
	base: process.env.BASE_URL ?? "/",
	integrations: [
		...suntoryIntegrations(),
		suntoryTheme({ parseYaml: parse }),
	],
});