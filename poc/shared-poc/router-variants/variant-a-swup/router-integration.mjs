import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const clientEntry = path.join(here, "src/router/swup-client.js").split(path.sep).join("/");
const cssSource = path.join(here, "src/router/swup-router.css");

function withBase(base, assetPath) {
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  return `${normalizedBase}${assetPath.replace(/^\/+/, "")}`;
}

function injectStylesheetLink(dir, cssHref) {
  const linkTag = `<link rel="stylesheet" href="${cssHref}" />`;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      injectStylesheetLink(full, cssHref);
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      let html = fs.readFileSync(full, "utf8");
      if (!html.includes(cssHref)) {
        html = html.replace("</head>", `${linkTag}</head>`);
        fs.writeFileSync(full, html);
      }
    }
  }
}

export default function swupRouterVariant() {
  let base = "/";
  return {
    name: "c3-variant-a-swup",
    hooks: {
      "astro:config:setup": ({ config, injectScript }) => {
        base = config.base || "/";
        injectScript("page", `import "${clientEntry}";`);
      },
      "astro:build:done": ({ dir }) => {
        const outDir = fileURLToPath(dir);
        const cssHref = withBase(base, "swup-router.css");
        fs.copyFileSync(cssSource, path.join(outDir, "swup-router.css"));
        injectStylesheetLink(outDir, cssHref);
      },
    },
  };
}
