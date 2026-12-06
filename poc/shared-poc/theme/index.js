// Disposable Shared PoC candidate poc.7 (W2 integrated). The integration reads the
// site-owned YAML config in Node, exposes only a default-deny public projection to
// routes, enforces the RH-33 Vite client-import boundary, validates/publishes leaf
// bundle attachments, and supports opt-in post-build Pagefind indexing.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import { validateAttachments, publishAttachments } from "./src/attachments.js";
import { ConfigError, loadSiteConfig, publicProjection, redact } from "./src/config.js";
import { assertContentTree } from "./src/content-tree.js";
import { localeFromFile, storageIdFromFile } from "./src/identity.js";
import { suntoryConfigServerBoundary } from "./src/server-boundary.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const route = (...parts) => path.join(here, "src/routes", ...parts);
const pkgVersion = (() => {
  try {
    return JSON.parse(fs.readFileSync(path.join(here, "package.json"), "utf8")).version ?? "0.0.0-poc.7";
  } catch {
    return "0.0.0-poc.7";
  }
})();

const ALLOWED_OPTIONS = new Set(["configFile", "attachments", "pagefind"]);
const MARKDOWN_EXT = /\.(md|mdx|markdown)$/i;

const DEFAULT_ROUTES = [
  ["/[...path]", "default/[...path].astro"],
  ["/sitemap.xml", "default/sitemap.xml.js"],
  ["/rss.xml", "default/rss.xml.js"],
  ["/atom.xml", "default/atom.xml.js"],
  ["/llms.txt", "default/llms.txt.js"],
  ["/llms-full.txt", "default/llms-full.txt.js"],
  ["/posts/[...slug].md", "default/posts/[...slug].md.js"],
  ["/index-export.json", "default/index-export.json.js"],
];

const LOCALE_ROUTES = [
  ["/[locale]/[...path]", "locale/[locale]/[...path].astro"],
  ["/[locale]/sitemap.xml", "locale/[locale]/sitemap.xml.js"],
  ["/[locale]/rss.xml", "locale/[locale]/rss.xml.js"],
  ["/[locale]/atom.xml", "locale/[locale]/atom.xml.js"],
  ["/[locale]/llms.txt", "locale/[locale]/llms.txt.js"],
  ["/[locale]/llms-full.txt", "locale/[locale]/llms-full.txt.js"],
  ["/[locale]/posts/[...slug].md", "locale/[locale]/posts/[...slug].md.js"],
  ["/[locale]/index-export.json", "locale/[locale]/index-export.json.js"],
];

function parseAttachmentOption(raw) {
  if (raw === undefined || raw === true) return { enabled: true };
  if (raw === false) return { enabled: false };
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ConfigError("CONFIG_TYPE", {
      file: "astro.config.mjs",
      path: "suntoryTheme.attachments",
      expected: "boolean or object",
      receivedType: redact(raw),
      fix: "pass boolean or { enabled?, maxFileBytes?, manifestPath? }",
    });
  }
  return {
    enabled: raw.enabled !== false,
    maxFileBytes: raw.maxFileBytes,
    manifestPath: raw.manifestPath,
  };
}

function parsePagefindOption(raw) {
  if (raw === undefined || raw === false) return { enabled: false };
  if (raw === true) return { enabled: true, options: {} };
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ConfigError("CONFIG_TYPE", {
      file: "astro.config.mjs",
      path: "suntoryTheme.pagefind",
      expected: "boolean or object",
      receivedType: redact(raw),
      fix: "pass boolean or { enabled?, outputSubdir?, excludeSelectors?, rootSelector?, forceLanguage?, packageName? }",
    });
  }
  const { enabled = true, ...options } = raw;
  if (typeof enabled !== "boolean") {
    throw new ConfigError("CONFIG_TYPE", {
      file: "astro.config.mjs",
      path: "suntoryTheme.pagefind.enabled",
      expected: "boolean",
      receivedType: redact(enabled),
      fix: "pass a boolean for suntoryTheme.pagefind.enabled",
    });
  }
  return { enabled, options };
}

function parseFrontmatterAndBody(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!match) return { data: {}, body: text };
  const parsed = parseYaml(match[1]);
  const data = parsed !== null && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  return { data, body: match[2] ?? "" };
}

function collectPostEntriesForAttachments(root, siteConfig) {
  const contentRootRel = siteConfig?.content?.root;
  const postsRel = siteConfig?.content?.posts;
  if (typeof contentRootRel !== "string" || typeof postsRel !== "string") return null;
  const contentRoot = path.resolve(root, contentRootRel);
  const postsDir = path.resolve(root, postsRel);
  if (!fs.existsSync(contentRoot) || !fs.existsSync(postsDir)) return null;

  const entries = [];
  const stack = [postsDir];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const dirent of fs.readdirSync(current, { withFileTypes: true })) {
      if (dirent.isSymbolicLink()) continue;
      const fullPath = path.join(current, dirent.name);
      if (dirent.isDirectory()) {
        stack.push(fullPath);
      } else if (dirent.isFile() && MARKDOWN_EXT.test(dirent.name)) {
        const text = fs.readFileSync(fullPath, "utf8");
        const { data, body } = parseFrontmatterAndBody(text);
        const relFromContent = path.relative(contentRoot, fullPath).split(path.sep).join("/");
        const locale = localeFromFile(fullPath, siteConfig, "posts");
        const storageId = storageIdFromFile(fullPath, siteConfig, "posts");
        const contentKey =
          locale === siteConfig.locales.default
            ? storageId
            : storageId.startsWith(`${locale}/`)
              ? storageId.slice(locale.length + 1)
              : storageId;
        const slug = data.slug ? String(data.slug) : contentKey;
        const urlId = locale === siteConfig.locales.default ? slug : `${locale}/${slug}`;
        entries.push({
          urlId,
          file: relFromContent,
          data,
          body,
          ...(data.attachments !== undefined ? { attachments: data.attachments } : {}),
        });
      }
    }
  }
  return { contentRoot, entries };
}

export default function suntoryTheme(rawOptions = {}) {
  if (rawOptions === null || typeof rawOptions !== "object" || Array.isArray(rawOptions)) {
    throw new ConfigError("CONFIG_TYPE", {
      file: "astro.config.mjs",
      path: "suntoryTheme",
      expected: "object",
      receivedType: redact(rawOptions),
      fix: "pass { configFile, attachments?, pagefind? }",
    });
  }
  for (const key of Object.keys(rawOptions)) {
    if (!ALLOWED_OPTIONS.has(key)) {
      throw new ConfigError("CONFIG_UNKNOWN_KEY", {
        file: "astro.config.mjs",
        path: `suntoryTheme.${key}`,
        expected: "configFile | attachments | pagefind",
        receivedType: redact(rawOptions[key]),
        fix: "remove the unknown option; values are redacted",
      });
    }
  }
  const configFile = rawOptions.configFile ?? "suntory.config.yaml";
  if (typeof configFile !== "string" || configFile.trim() === "") {
    throw new ConfigError("CONFIG_FILE", {
      file: "astro.config.mjs",
      path: "suntoryTheme.configFile",
      expected: "non-empty relative path",
      receivedType: redact(configFile),
      fix: "use e.g. suntory.config.yaml",
    });
  }

  const attachmentsOpt = parseAttachmentOption(rawOptions.attachments);
  const pagefindOpt = parsePagefindOption(rawOptions.pagefind);

  let runtimeState = null;

  return {
    name: "suntory-theme",
    hooks: {
      "astro:config:setup": ({ config, command, injectRoute, updateConfig, logger }) => {
        if (!config.site) {
          throw new ConfigError("CONFIG_SITE_REQUIRED", {
            file: "astro.config.mjs",
            path: "site",
            expected: "absolute site URL",
            receivedType: "absent",
            fix: "set site; sitemap, feeds and canonical URLs require it",
          });
        }

        const root = fileURLToPath(config.root);
        const isProd = command === "build" || command === "preview";
        const siteConfig = loadSiteConfig({ root, configFile, env: process.env });
        const tree = assertContentTree({
          root,
          config: {
            ...siteConfig,
            isProd,
            preview: { private: !isProd && siteConfig.devPrivatePreview === true },
          },
        });
        for (const deprecation of siteConfig.deprecations ?? []) logger.warn(deprecation);
        for (const warning of tree.warnings) logger.warn(warning);

        const projection = publicProjection(siteConfig, {
          site: new URL(String(config.site)).href,
          base: config.base,
          isProd,
        });

        let collectedAttachments = null;
        if (attachmentsOpt.enabled) {
          collectedAttachments = collectPostEntriesForAttachments(root, siteConfig);
          if (collectedAttachments && collectedAttachments.entries.length > 0) {
            validateAttachments({
              entries: collectedAttachments.entries,
              contentRoot: collectedAttachments.contentRoot,
              config: projection,
              maxFileBytes: attachmentsOpt.maxFileBytes,
            });
          }
        }

        runtimeState = { root, siteConfig, projection, collectedAttachments };
        const serialized = JSON.stringify(projection);

        updateConfig({
          vite: {
            plugins: [
              suntoryConfigServerBoundary(),
              {
                name: "suntory-theme:public",
                resolveId(id) {
                  if (id === "suntory-theme:public") return "\0suntory-theme:public";
                },
                load(id) {
                  if (id === "\0suntory-theme:public") return `export default ${serialized};`;
                },
              },
            ],
          },
        });

        for (const [pattern, file] of [...DEFAULT_ROUTES, ...LOCALE_ROUTES]) {
          injectRoute({ pattern, entrypoint: route(file), prerender: true });
        }
        logger.info(
          `suntory-theme ${pkgVersion}: ${tree.files} posts, ${tree.ids} url ids, ${DEFAULT_ROUTES.length + LOCALE_ROUTES.length} routes`,
        );
      },

      "astro:build:done": async ({ dir, logger }) => {
        if (!runtimeState) return;
        const outputRoot = fileURLToPath(dir);

        if (attachmentsOpt.enabled && runtimeState.collectedAttachments?.entries.length > 0) {
          const result = publishAttachments({
            entries: runtimeState.collectedAttachments.entries,
            contentRoot: runtimeState.collectedAttachments.contentRoot,
            outputRoot,
            config: runtimeState.projection,
            maxFileBytes: attachmentsOpt.maxFileBytes,
            manifestPath: attachmentsOpt.manifestPath,
          });
          if (result.copied.length > 0) {
            logger.info(`suntory-theme attachments: published ${result.copied.length} asset(s)`);
          }
        }

        if (pagefindOpt.enabled) {
          const { runPagefind } = await import("./src/search-pagefind.js");
          await runPagefind({
            ...pagefindOpt.options,
            dir: outputRoot,
            root: runtimeState.root,
            logger,
          });
        }
      },
    },
  };
}
