// Minimal R3 PoC: theme integration consuming plain-data suntory.yaml
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import Ajv2020 from "ajv/dist/2020.js";
import schema from "./suntory.schema.json" with { type: "json" };

export const defaults = {
  site: { title: "Default Title", lang: "zh-CN", timeZone: "Asia/Shanghai" },
  features: { comment: { enable: false }, music: { enable: false } },
  nav: { items: ["/", "/archive/"] },
};

// merge: objects deep, arrays replaced, null explicit, absent keeps default
function isPlainObject(v) { return typeof v === "object" && v !== null && !Array.isArray(v); }
export function deepMerge(base, over) {
  if (!isPlainObject(base) || !isPlainObject(over)) return over;
  const out = { ...base };
  for (const [k, v] of Object.entries(over)) out[k] = k in base ? deepMerge(base[k], v) : v;
  return out;
}

export function loadThemeConfig(root, logger) {
  const file = join(root, "suntory.yaml");
  if (!existsSync(file)) return { config: defaults, source: null };
  let raw;
  try { raw = parse(readFileSync(file, "utf8")); }
  catch (e) { throw new Error(`suntory.yaml is not valid YAML: ${e.message}`); }
  if (raw === null || typeof raw !== "object") {
    throw new Error("suntory.yaml is empty or not a mapping — write keys explicitly (e.g. title: \"\")");
  }
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const ok = ajv.validate(schema, raw);
  if (!ok) {
    const lines = ajv.errors.map(e => {
      const where = e.instancePath ? `suntory.yaml's ${e.instancePath.slice(1).replace(/\//g, ".")}` : "suntory.yaml (root)";
      const detail = e.keyword === "additionalProperties" ? `unknown key '${e.params.additionalProperty}'${e.params.additionalProperty === e.params.additionalProperty ? "" : ""}` : e.message;
      return `  ${where}: ${detail}`;
    });
    const err = new Error(`Invalid suntory-theme configuration:\n${lines.join("\n")}`);
    if (logger) logger.error(err.message); 
    throw err;
  }
  return { config: deepMerge(defaults, raw), source: "suntory.yaml" };
}

const VIRTUAL_ID = "virtual:suntory-config";
const RESOLVED = "\0" + VIRTUAL_ID;

export default function suntoryMini(options = {}) {
  let effective = null;
  return {
    name: "suntory-mini",
    hooks: {
      "astro:config:setup": ({ updateConfig, injectRoute, addWatchFile, logger }) => {
        const { config, source } = loadThemeConfig(options.root ?? process.cwd(), logger);
        effective = config;
        logger.info(`suntory-theme config loaded (${source ?? "defaults only"}) — site.title="${config.site.title}"`);
        addWatchFile(join(process.cwd(), "suntory.yaml")); // dev restart on config change
        const vitePlugin = {
          name: "suntory-mini-config",
          resolveId(id) { if (id === VIRTUAL_ID) return RESOLVED; },
          load(id) { if (id === RESOLVED) return `export default ${JSON.stringify(effective)};`; },
        };
        updateConfig({ vite: { plugins: [vitePlugin] } });
        if (config.features.demoPage !== false) {
          injectRoute({ pattern: "/suntory-demo", entrypoint: join(fileURLToPath(new URL(".", import.meta.url)), "demo.astro"), prerender: true });
        }
        updateConfig({ vite: {} });
      },
      "astro:config:done": ({ config, injectTypes }) => { effective._astroSite = config.site; },
    },
  };
}
