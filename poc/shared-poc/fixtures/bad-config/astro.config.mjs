import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";

export default defineConfig({
  site: "https://poc.example.com",
  integrations: [
    suntoryTheme({
      locales: ["en"],
      defaultLocale: "en",
      unknownOption: true,
    }),
  ],
});
