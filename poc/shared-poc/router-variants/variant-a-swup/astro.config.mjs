import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";
import swupRouterVariant from "./router-integration.mjs";

export default defineConfig({
  site: "https://poc.example.com",
  integrations: [
    suntoryTheme({ configFile: "suntory.config.yaml" }),
    swupRouterVariant(),
  ],
});
