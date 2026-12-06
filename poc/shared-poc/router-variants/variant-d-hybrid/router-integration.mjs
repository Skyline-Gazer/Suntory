import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const cssSource = path.join(here, "src/router/hybrid-vt.css");
const LINK_TAG = '<link rel="stylesheet" href="/hybrid-vt.css" />';

function injectStylesheetLink(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      injectStylesheetLink(full);
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      let html = fs.readFileSync(full, "utf8");
      if (!html.includes("/hybrid-vt.css")) {
        html = html.replace("</head>", `${LINK_TAG}</head>`);
        fs.writeFileSync(full, html);
      }
    }
  }
}

export default function hybridVtRouterVariant() {
  return {
    name: "c3-variant-d-hybrid",
    hooks: {
      "astro:build:done": ({ dir }) => {
        const outDir = fileURLToPath(dir);
        fs.copyFileSync(cssSource, path.join(outDir, "hybrid-vt.css"));
        injectStylesheetLink(outDir);
      },
    },
  };
}
