// C3 HARNESS ADAPTER — NOT a frozen input and NOT a router definition.
// Maps the Q-FIXTURE placeholder dialect (suntory.yaml) to the frozen C1 candidate
// config schema. Identical, variant-neutral transform for A/B/C/D: it never reads
// fixture.json/router_variant and never selects a navigation/router strategy.
import fs from "node:fs";
import path from "node:path";
import { parse as parseYaml, stringify as stringifyYaml } from "yaml";

const [, , fixtureDir, outFile] = process.argv;
const f = parseYaml(fs.readFileSync(path.join(fixtureDir, "suntory.yaml"), "utf8"));
const contentRoot = f?.content?.root ?? "content";
const mapped = {
  site: {
    title: f?.site?.title ?? "C3 Router Fixture",
    description: "",
    timeZone: f?.site?.timezone ?? "UTC",
  },
  locales: {
    default: f?.site?.defaultLocale ?? "en",
    supported: Array.isArray(f?.site?.locales) ? f.site.locales : ["en"],
  },
  content: { root: contentRoot, posts: contentRoot, pages: `${contentRoot}/pages` },
};
fs.writeFileSync(outFile, stringifyYaml(mapped));
console.log("mapped", path.basename(fixtureDir), "->", outFile);
