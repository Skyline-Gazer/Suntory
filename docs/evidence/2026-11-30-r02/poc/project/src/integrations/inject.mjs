export function injectPoC() {
  return {
    name: "r02-inject-poc",
    hooks: {
      "astro:config:setup": ({ injectRoute }) => {
        injectRoute({ pattern: "/injected", entrypoint: "./src/integrations/injected-endpoint.ts", prerender: true });
      },
    },
  };
}
