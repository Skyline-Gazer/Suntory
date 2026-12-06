import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const clientEntry = path.join(here, "src/router/swup-client.js").split(path.sep).join("/");

export default function swupRouterVariant() {
  return {
    name: "c3-variant-a-swup",
    hooks: {
      "astro:config:setup": ({ injectScript }) => {
        injectScript("page", `import "${clientEntry}";`);
      },
    },
  };
}
