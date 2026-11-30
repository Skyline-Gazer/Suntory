import { defineConfig } from "astro/config";
import suntoryMini from "suntory-mini";

export default defineConfig({
  integrations: [suntoryMini()],
});
