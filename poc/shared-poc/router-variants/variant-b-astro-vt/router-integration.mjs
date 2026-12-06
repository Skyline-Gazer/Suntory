import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const clientEntry = path.join(here, "src/router/astro-vt-client.js").split(path.sep).join("/");
const cssSource = path.join(here, "src/router/astro-vt.css");

const VT_META_TAGS =
  '<meta name="astro-view-transitions-enabled" content="true" />' +
  '<meta name="astro-view-transitions-fallback" content="animate" />';

function withBase(base, assetPath) {
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  return `${normalizedBase}${assetPath.replace(/^\/+/, "")}`;
}

function patchHtmlFiles(dir, cssHref) {
  const linkTag = `<link rel="stylesheet" href="${cssHref}" />`;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      patchHtmlFiles(full, cssHref);
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      let html = fs.readFileSync(full, "utf8");
      const additions = [];
      if (!html.includes(cssHref)) additions.push(linkTag);
      if (!html.includes("astro-view-transitions-enabled")) additions.push(VT_META_TAGS);
      if (additions.length > 0) {
        html = html.replace("</head>", `${additions.join("")}</head>`);
      }
      html = html.replace("<header>", '<header data-astro-transition-persist="site-header">');
      fs.writeFileSync(full, html);
    }
  }
}

export default function astroVtRouterVariant() {
  let base = "/";
  return {
    name: "c3-variant-b-astro-vt",
    hooks: {
      "astro:config:setup": ({ config, injectScript }) => {
        base = config.base || "/";
        injectScript("page", `import "${clientEntry}";`);
      },
      "astro:build:done": ({ dir }) => {
        const outDir = fileURLToPath(dir);
        const cssHref = withBase(base, "astro-vt.css");
        fs.copyFileSync(cssSource, path.join(outDir, "astro-vt.css"));
        patchHtmlFiles(outDir, cssHref);
      },
    },
  };
}
