import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";

export default defineConfig({
  site: "https://poc.example.com",
  integrations: [
    suntoryTheme({
      locales: ["en", "ja"],
      defaultLocale: "en",
      archivePageSize: 2,
      siteTitle: "Suntory Shared PoC",
      siteDescription: "Disposable Shared PoC candidate; not a product release",
    }),
  ],
});
