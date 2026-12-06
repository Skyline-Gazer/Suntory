import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";
import hybridVtRouterVariant from "./router-integration.mjs";

export default defineConfig({
  site: "https://poc.example.com",
  integrations: [
    suntoryTheme({ configFile: "suntory.config.yaml" }),
    hybridVtRouterVariant(),
  ],
});
