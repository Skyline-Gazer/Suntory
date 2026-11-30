import { defineConfig } from "astro/config";
export default defineConfig({
  site: "https://example.com",
  output: "static",
  base: process.env.POIC_BASE ? `/${process.env.POIC_BASE}` : undefined,
  i18n: {
    locales: ["en", "ja"],
    defaultLocale: "en",
    routing: { prefixDefaultLocale: process.env.POIC_PREFIX === "1" },
  },
});
