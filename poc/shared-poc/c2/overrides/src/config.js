// Node/build-side configuration boundary. The effective YAML config is read here only;
// routes receive a default-deny public projection (see publicProjection).
import fs from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { z } from "astro/zod";
import { parseInstant, validateTimeZone } from "./dates.js";

const LOCALE_TAG = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Route segments owned by the theme; a taxonomy term slug must never shadow them
// (OUT-0349). Mirrors the content-tree reserved set so config and content agree.
const RESERVED_TERM_SEGMENTS = new Set([
  "admin",
  "api",
  "_astro",
  "posts",
  "tags",
  "archive",
  "sitemap.xml",
  "rss.xml",
  "atom.xml",
  "llms.txt",
  "llms-full.txt",
]);

// Removed configuration keys (OUT-0488). Presence is a migration error, never a silent drop.
const REMOVED_KEYS = [
  {
    path: ["removed", "music", "enable"],
    label: "removed.music.enable",
    fix: "delete removed.music.enable; the music player feature was removed",
  },
  {
    path: ["removed", "gallery", "enable"],
    label: "removed.gallery.enable",
    fix: "delete removed.gallery.enable; the gallery feature was removed",
  },
];

// Known deprecated keys (OUT-0431). They emit a structured WARN and never fail the build.
const DEPRECATED_KEYS = [
  { path: ["legacyComments"], label: "legacyComments", replacement: null, apply: false },
  { path: ["pageSize"], label: "pageSize", replacement: "archive.pageSize", apply: true },
  {
    path: ["feedLimit"],
    label: "feedLimit",
    replacement: "feeds.maxItems",
    apply: true,
    skipIfPresent: [["feeds", "limit"]],
  },
];

const termSchema = z.strictObject({
  label: z.record(z.string(), z.string()).default({}),
  slug: z.record(z.string(), z.string()).default({}),
});

const schema = z.strictObject({
  site: z.strictObject({
    title: z.string().min(1),
    description: z.string().default(""),
    timeZone: z.string().default("UTC"),
  }),
  locales: z.strictObject({
    default: z.string(),
    supported: z.array(z.string()).min(1),
  }),
  content: z
    .strictObject({
      root: z.string().default("content"),
      posts: z.string().default("content/posts"),
      pages: z.string().default("content/pages"),
    })
    .default({ root: "content", posts: "content/posts", pages: "content/pages" }),
  archive: z.strictObject({ pageSize: z.number().int().min(1).max(100).default(10) }).default({ pageSize: 10 }),
  feeds: z
    .strictObject({
      limit: z.number().int().min(1).max(100).optional(),
      maxItems: z.number().int().min(1).max(100).default(20),
    })
    .default({ maxItems: 20 }),
  taxonomies: z.strictObject({ tags: z.record(z.string(), termSchema).default({}) }).default({ tags: {} }),
  build: z.strictObject({ instant: z.string().optional() }).default({}),
  devPrivatePreview: z.boolean().default(false),
});

export class ConfigError extends Error {
  constructor(code, { file, path: at, expected, receivedType, fix, detail }) {
    super(
      `[${code}] file=${file} path=${at ?? "(root)"} expected=${expected ?? "valid value"} received=${receivedType ?? "unknown"} fix=${fix ?? "see the configuration contract"}${
        detail ? ` detail=${detail}` : ""
      }`,
    );
    this.name = "ConfigError";
    this.code = code;
  }
}

export function redact(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return `array(len=${value.length})`;
  return typeof value;
}

function hasPath(object, segments) {
  let cursor = object;
  for (const segment of segments) {
    if (cursor === null || typeof cursor !== "object" || !Object.hasOwn(cursor, segment)) return false;
    cursor = cursor[segment];
  }
  return true;
}

function getPath(object, segments) {
  let cursor = object;
  for (const segment of segments) {
    if (cursor === null || typeof cursor !== "object") return undefined;
    cursor = cursor[segment];
  }
  return cursor;
}

function setPath(object, segments, value) {
  let cursor = object;
  for (let index = 0; index < segments.length - 1; index += 1) {
    const segment = segments[index];
    if (cursor[segment] === undefined) cursor[segment] = {};
    else if (cursor[segment] === null || typeof cursor[segment] !== "object" || Array.isArray(cursor[segment])) return;
    cursor = cursor[segment];
  }
  cursor[segments[segments.length - 1]] = value;
}

function deletePath(object, segments) {
  let cursor = object;
  for (let index = 0; index < segments.length - 1; index += 1) {
    if (cursor === null || typeof cursor !== "object") return;
    cursor = cursor[segments[index]];
  }
  if (cursor !== null && typeof cursor === "object") delete cursor[segments[segments.length - 1]];
}

// OUT-0488: a stale upgrade config that still carries a removed key must fail closed and the
// diagnostic must name every removed key present. Exit-code-only success is not acceptable.
function assertNoRemovedKeys(raw, file) {
  const found = REMOVED_KEYS.filter((entry) => hasPath(raw, entry.path));
  if (found.length === 0) return;
  const labels = found.map((entry) => entry.label);
  const error = new ConfigError("CONFIG_REMOVED_KEY", {
    file,
    path: labels.join(","),
    expected: "no removed keys",
    receivedType: "removed key present",
    fix: `${found.map((entry) => entry.fix).join("; ")}; migrate the configuration before upgrading`,
    detail: `removed-key migration names [${labels.join(",")}]`,
  });
  error.removedKeys = labels;
  throw error;
}

function isValidDeprecatedAliasValue(entry, value) {
  if (value === null || value === undefined) return false;
  if (entry.label === "pageSize" || entry.label === "feedLimit") {
    return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 100;
  }
  return true;
}

// OUT-0431: known deprecated keys are accepted with a structured warning and never fail.
function extractDeprecations(raw, file) {
  const deprecations = [];
  for (const entry of DEPRECATED_KEYS) {
    if (!hasPath(raw, entry.path)) continue;
    const value = getPath(raw, entry.path);
    if (entry.apply && isValidDeprecatedAliasValue(entry, value)) {
      const replacement = entry.replacement.split(".");
      const skipBecause = entry.skipIfPresent?.some((other) => hasPath(raw, other)) ?? false;
      if (!skipBecause && !hasPath(raw, replacement)) setPath(raw, replacement, value);
    }
    deletePath(raw, entry.path);
    deprecations.push(
      entry.replacement
        ? `[CONFIG_DEPRECATED_KEY] file=${file} path=${entry.label} replacement=${entry.replacement} fix=rename ${entry.label} to ${entry.replacement}; the deprecated alias is accepted with a warning`
        : `[CONFIG_DEPRECATED_KEY] file=${file} path=${entry.label} replacement=none fix=remove ${entry.label}; the deprecated setting is ignored and accepted with a warning`,
    );
  }
  return deprecations;
}

function zodDiagnostics(error, file) {
  const issues = error.issues ?? [];
  const diagnostics = issues.map((issue) => {
    const at = issue.path.length > 0 ? issue.path.join(".") : "(root)";
    const code = issue.code === "unrecognized_keys" ? "CONFIG_UNKNOWN_KEY" : "CONFIG_SCHEMA";
    return new ConfigError(code, {
      file,
      path: at,
      expected: issue.expected ?? (issue.code === "unrecognized_keys" ? "no unknown keys" : "valid value"),
      receivedType: issue.received ?? issue.code,
      fix: issue.code === "unrecognized_keys" ? "remove unknown keys; values are redacted" : "correct the field type or value",
    });
  });
  return diagnostics.length > 0 ? diagnostics : [new ConfigError("CONFIG_SCHEMA", { file, expected: "valid configuration" })];
}

function assertUnderProject(value, base, field, file, root) {
  if (path.isAbsolute(value)) {
    throw new ConfigError("CONFIG_PATH_ABSOLUTE", { file, path: field, expected: "relative path", receivedType: "string", fix: "use a relative path inside the project" });
  }
  const lexicalBase = path.resolve(base);
  const target = path.resolve(root, value);
  const lexicalRelative = path.relative(lexicalBase, target);
  if (lexicalRelative.startsWith("..") || path.isAbsolute(lexicalRelative)) {
    throw new ConfigError("CONFIG_PATH_ESCAPE", { file, path: field, expected: "path inside the allowed root", receivedType: "string", fix: "keep content paths inside the site content directory" });
  }
  if (!fs.existsSync(target)) return;
  if (fs.lstatSync(target).isSymbolicLink()) {
    throw new ConfigError("CONFIG_PATH_SYMLINK", { file, path: field, expected: "real directory", receivedType: "symlink", fix: "replace the content root symlink with a real directory" });
  }
  const realRoot = fs.realpathSync(root);
  const realBase = fs.existsSync(lexicalBase) ? fs.realpathSync(lexicalBase) : lexicalBase;
  const realTarget = fs.realpathSync(target);
  for (const realRelative of [path.relative(realBase, realTarget), path.relative(realRoot, realTarget)]) {
    if (realRelative.startsWith("..") || path.isAbsolute(realRelative)) {
      throw new ConfigError("CONFIG_PATH_ESCAPE", { file, path: field, expected: "path inside the real project root", receivedType: "string", fix: "keep content paths inside the project" });
    }
  }
}
export function loadSiteConfig({ root = process.cwd(), configFile = "suntory.config.yaml", env = process.env } = {}) {
  const file = path.resolve(root, configFile);
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    throw new ConfigError("CONFIG_MISSING", { file: configFile, expected: "readable YAML file", receivedType: "absent", fix: `create ${configFile}` });
  }

  let raw;
  try {
    raw = parseYaml(text);
  } catch (error) {
    const line = error.linePos?.[0]?.line;
    throw new ConfigError("CONFIG_YAML", {
      file: configFile,
      path: line ? `line ${line}` : "(root)",
      expected: "valid YAML 1.2",
      receivedType: "parse error",
      fix: "fix the YAML syntax; values are not echoed",
    });
  }
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ConfigError("CONFIG_TYPE", { file: configFile, expected: "mapping", receivedType: redact(raw), fix: "make the document a mapping" });
  }

  assertNoRemovedKeys(raw, configFile);
  const deprecations = extractDeprecations(raw, configFile);

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const diagnostics = zodDiagnostics(parsed.error, configFile);
    const first = diagnostics[0];
    first.diagnostics = diagnostics.map((diagnostic) => diagnostic.message);
    throw first;
  }
  const config = parsed.data;
  if (raw.feeds?.limit !== undefined) {
    if (raw.feeds?.maxItems === undefined) config.feeds.maxItems = raw.feeds.limit;
    deprecations.push("[CONFIG_DEPRECATED_KEY] path=feeds.limit replacement=feeds.maxItems fix=rename feeds.limit to feeds.maxItems; C2 keeps the alias as a warning");
  }
  config.feeds = { maxItems: config.feeds.maxItems };

  if (!LOCALE_TAG.test(config.locales.default)) {
    throw new ConfigError("CONFIG_LOCALE_TAG", { file: configFile, path: "locales.default", expected: "lowercase BCP-47 tag", receivedType: "string", fix: "use a lowercase tag such as en" });
  }
  for (const locale of config.locales.supported) {
    if (!LOCALE_TAG.test(locale)) {
      throw new ConfigError("CONFIG_LOCALE_TAG", { file: configFile, path: "locales.supported[]", expected: "lowercase BCP-47 tag", receivedType: "string", fix: "use lowercase tags such as en or ja" });
    }
  }
  if (new Set(config.locales.supported).size !== config.locales.supported.length) {
    throw new ConfigError("CONFIG_LOCALE_DUPLICATE", { file: configFile, path: "locales.supported", expected: "unique tags", receivedType: "array", fix: "remove the duplicate locale" });
  }
  if (!config.locales.supported.includes(config.locales.default)) {
    throw new ConfigError("CONFIG_DEFAULT_LOCALE", { file: configFile, path: "locales.default", expected: `one of ${config.locales.supported.join(",")}`, receivedType: "string", fix: "add the locale to locales.supported" });
  }
  if (!validateTimeZone(config.site.timeZone)) {
    throw new ConfigError("CONFIG_TIMEZONE", { file: configFile, path: "site.timeZone", expected: "IANA time zone", receivedType: "string", fix: "use e.g. UTC or Asia/Tokyo" });
  }
  assertUnderProject(config.content.root, root, "content.root", configFile, root);
  const contentBase = path.resolve(root, config.content.root);
  assertUnderProject(config.content.posts, contentBase, "content.posts", configFile, root);
  assertUnderProject(config.content.pages, contentBase, "content.pages", configFile, root);

  const slugOwners = new Map();
  for (const [termId, term] of Object.entries(config.taxonomies.tags)) {
    if (!SLUG.test(termId)) {
      throw new ConfigError("CONFIG_TERM_ID", { file: configFile, path: `taxonomies.tags.${termId}`, expected: "lowercase kebab-case id", receivedType: "string", fix: "rename the term id" });
    }
    for (const [locale, slug] of Object.entries(term.slug)) {
      if (!config.locales.supported.includes(locale)) {
        throw new ConfigError("CONFIG_TERM_LOCALE", { file: configFile, path: `taxonomies.tags.${termId}.slug.${locale}`, expected: "configured locale", receivedType: "string", fix: "remove the locale or add it to locales.supported" });
      }
      if (!SLUG.test(slug)) {
        throw new ConfigError("CONFIG_TERM_SLUG", { file: configFile, path: `taxonomies.tags.${termId}.slug.${locale}`, expected: "lowercase URL slug", receivedType: "string", fix: "use lowercase kebab-case" });
      }
    }
    for (const locale of config.locales.supported) {
      const hasLocaleSlug = Object.hasOwn(term.slug, locale);
      const hasDefaultSlug = Object.hasOwn(term.slug, config.locales.default);
      const effectiveSlug = term.slug[locale] ?? term.slug[config.locales.default] ?? termId;
      const slugPath = hasLocaleSlug
        ? `taxonomies.tags.${termId}.slug.${locale}`
        : hasDefaultSlug
          ? `taxonomies.tags.${termId}.slug.${config.locales.default}`
          : `taxonomies.tags.${termId}`;
      if (RESERVED_TERM_SEGMENTS.has(effectiveSlug)) {
        throw new ConfigError("CONFIG_TERM_RESERVED", {
          file: configFile,
          path: slugPath,
          expected: "non-reserved route segment",
          receivedType: "string",
          fix: `rename the ${termId} slug; ${effectiveSlug} is a reserved route segment`,
          detail: `term=${termId} segment=${effectiveSlug} locale=${locale}`,
        });
      }
      const ownerKey = `${locale}\u0000${effectiveSlug}`;
      const owner = slugOwners.get(ownerKey);
      if (owner !== undefined && owner !== termId) {
        throw new ConfigError("CONFIG_TERM_SLUG_COLLISION", {
          file: configFile,
          path: slugPath,
          expected: "unique slug per locale",
          receivedType: "string",
          fix: `rename the slug for ${owner} or ${termId}; colliding terms [${owner},${termId}] share slug ${effectiveSlug} in locale ${locale}`,
          detail: `colliding terms [${owner},${termId}] slug=${effectiveSlug} locale=${locale}`,
        });
      }
      slugOwners.set(ownerKey, termId);
    }
    for (const [locale, label] of Object.entries(term.label)) {
      if (!config.locales.supported.includes(locale)) {
        throw new ConfigError("CONFIG_TERM_LOCALE", { file: configFile, path: `taxonomies.tags.${termId}.label.${locale}`, expected: "configured locale", receivedType: "string", fix: "remove the locale or add it to locales.supported" });
      }
      if (typeof label !== "string" || label.trim() === "") {
        throw new ConfigError("CONFIG_TERM_LABEL", { file: configFile, path: `taxonomies.tags.${termId}.label.${locale}`, expected: "non-empty label", receivedType: "string", fix: "set a label" });
      }
    }
  }

  const buildInstant = resolveBuildInstant(config, env, configFile);
  return { ...config, root: path.resolve(root), configFile, buildInstant, deprecations };
}

export function resolveBuildInstant(config, env = process.env, configFile = "suntory.config.yaml") {
  const explicit = env.SUNTORY_BUILD_INSTANT ?? config.build.instant;
  if (explicit) {
    try {
      return parseInstant(explicit, { timeZone: config.site.timeZone }).toISOString();
    } catch (error) {
      throw new ConfigError("CONFIG_BUILD_INSTANT", { file: configFile, path: "build.instant", expected: "explicit ISO timestamp with offset or Z", receivedType: error.code ?? "invalid", fix: "use e.g. 2026-12-01T00:00:00Z" });
    }
  }
  if (env.SOURCE_DATE_EPOCH) {
    const seconds = Number(env.SOURCE_DATE_EPOCH);
    if (!Number.isInteger(seconds) || seconds < 0) {
      throw new ConfigError("CONFIG_BUILD_INSTANT", { file: configFile, path: "SOURCE_DATE_EPOCH", expected: "non-negative integer seconds", receivedType: "string", fix: "set a valid epoch" });
    }
    return new Date(seconds * 1000).toISOString();
  }
  return new Date().toISOString();
}

// Default-deny projection: only fields routes and public surfaces need.
// Never spread the effective config; never include env values or unknown keys.
export function publicProjection(config, { site, base, isProd }) {
  return {
    site: {
      title: config.site.title,
      description: config.site.description,
      timeZone: config.site.timeZone,
    },
    locales: {
      default: config.locales.default,
      supported: config.locales.supported,
    },
    base,
    siteUrl: site,
    buildInstant: config.buildInstant,
    isProd,
    archive: { pageSize: config.archive.pageSize },
    feeds: { maxItems: config.feeds.maxItems },
    taxonomies: {
      tags: Object.fromEntries(
        Object.entries(config.taxonomies.tags).map(([id, term]) => [
          id,
          {
            label: Object.fromEntries(Object.entries(term.label)),
            slug: Object.fromEntries(Object.entries(term.slug)),
          },
        ]),
      ),
    },
    content: { posts: config.content.posts, pages: config.content.pages },
    // OUT-0387: private preview is opt-in and dev-only; production is always fail-closed.
    preview: { private: isProd !== true && config.devPrivatePreview === true },
  };
}
