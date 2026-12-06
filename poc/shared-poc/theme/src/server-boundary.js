// RH-33 / G-P11-30: server-only configuration boundary.
//
// `suntory-theme/config` reads the effective YAML config in Node and returns the
// default-deny public projection. It must never be bundled into a client graph: doing so
// would leak the server-side config surface. This module is the Vite guard wired by the
// Astro integration (B2-W2); a client import fails with an explicit boundary error naming
// both the offending import and the boundary.
export const CONFIG_BOUNDARY = "server-only-config";

const CONFIG_SPECIFIERS = new Set([
  "suntory-theme/config",
  "suntory-theme/src/config.js",
  "suntory-theme/src/config",
]);

export function isConfigSpecifier(id) {
  if (typeof id !== "string") return false;
  const bare = id.split(/[?#]/, 1)[0];
  return CONFIG_SPECIFIERS.has(bare);
}

export function configClientBoundaryError(id, importer) {
  const error = new Error(
    `[CONFIG_CLIENT_IMPORT_BOUNDARY] import=${id} boundary=${CONFIG_BOUNDARY} importer=${importer ?? "(entry)"} expected=server-only import actual=client bundle fix=import suntory-theme/config only from build/server code; client code must read the injected suntory-theme:public projection`,
  );
  error.name = "ConfigClientBoundaryError";
  error.code = "CONFIG_CLIENT_IMPORT_BOUNDARY";
  error.boundary = CONFIG_BOUNDARY;
  error.importId = id;
  return error;
}

export function suntoryConfigServerBoundary() {
  return {
    name: "suntory-theme:server-only-config",
    enforce: "pre",
    resolveId(id, importer, options) {
      if (!isConfigSpecifier(id)) return null;
      if (options?.ssr === true) return null;
      throw configClientBoundaryError(id, importer);
    },
  };
}
