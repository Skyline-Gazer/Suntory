import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const clientEntry = path.join(here, "src/router/astro-vt-client.js").split(path.sep).join("/");

const VT_META_TAGS =
  '<meta name="astro-view-transitions-enabled" content="true" />' +
  '<meta name="astro-view-transitions-fallback" content="animate" />';

function patchHtmlFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      patchHtmlFiles(full);
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      let html = fs.readFileSync(full, "utf8");
      if (!html.includes("astro-view-transitions-enabled")) {
        html = html.replace("</head>", `${VT_META_TAGS}</head>`);
      }
      html = html.replace("<header>", '<header data-astro-transition-persist="site-header">');
      fs.writeFileSync(full, html);
    }
  }
}

export default function astroVtRouterVariant() {
  return {
    name: "c3-variant-b-astro-vt",
    hooks: {
      "astro:config:setup": ({ injectScript }) => {
        injectScript("page", `import "${clientEntry}";`);
      },
      "astro:build:done": ({ dir }) => {
        patchHtmlFiles(fileURLToPath(dir));
      },
    },
  };
}
