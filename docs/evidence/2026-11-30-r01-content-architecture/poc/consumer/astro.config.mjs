import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";

export default defineConfig({
  site: "https://example.com",
  integrations: [
    suntoryTheme({
      styles: ["./src/styles/custom.css"],
    }),
  ],
});
