import firefly from "firefly";
import site from "./site.json" with { type: "json" };

export default await firefly({
  site,
  overrides: {
    MainGridLayout: new URL("./src/overrides/MainGridLayout.astro", import.meta.url),
    Footer: new URL("./src/overrides/Footer.astro", import.meta.url),
  },
});
