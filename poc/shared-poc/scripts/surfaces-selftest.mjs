#!/usr/bin/env node
// W1 self-test for B2-W1-SURFACES-FEEDS-INDEX (public surfaces on disposable poc.7 lineage).
import { createHash, randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { cp, mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { identityOf } from "suntory-theme/identity";
import * as publication from "suntory-theme/publication";
import { t as viewTranslate } from "../theme/src/views/i18n.js";

const {
  indexExportForLocale,
  listEligibleTermIds,
  publicationOf,
  relatedPostsFor,
  stripMarkdownDirectives,
} = publication;

const identityConfig = {
  locales: { default: "en", supported: ["en", "ja"] },
};

const HERE = path.dirname(fileURLToPath(import.meta.url));
const POC_ROOT = path.resolve(HERE, "..");
const evidenceDir = (() => {
  const index = process.argv.indexOf("--evidence-dir");
  return index >= 0 ? process.argv[index + 1] : null;
})();

const baseConfig = {
  site: { timeZone: "UTC" },
  isProd: true,
  preview: { private: false },
  buildInstant: "2020-02-01T12:00:00Z",
};

const assertions = [];
let failed = 0;

function assert(id, ok, detail = "") {
  assertions.push([ok ? "PASS" : "FAIL", id, detail].join("\t"));
  if (!ok) {
    console.error("FAIL", id, detail);
    failed += 1;
  } else console.log("PASS", id, detail);
}

function entry(overrides = {}) {
  return {
    data: {
      title: "t",
      description: "d",
      published: "2020-01-01",
      tags: [],
      draft: false,
      private: false,
      unlisted: false,
      noindex: false,
      ...overrides,
    },
  };
}

function item(identity, dataOverrides = {}, publicationOverrides = null) {
  const data = entry(dataOverrides);
  const pub = publicationOverrides ?? publicationOf(data, baseConfig);
  return { entry: data, identity, publication: pub };
}

// OUT-0039/0059: JSON-LD only when list-eligible (proxy for discoverable public posts).
assert(
  "OUT-0039-jsonld-eligible",
  publicationOf(entry({ published: "2020-01-01" }), baseConfig).list === true,
  "",
);
assert(
  "OUT-0059-jsonld-suppressed-noindex",
  publicationOf(entry({ published: "2020-01-01", noindex: true }), baseConfig).list === false,
  "",
);
assert(
  "OUT-0059-jsonld-suppressed-unlisted",
  publicationOf(entry({ published: "2020-01-01", unlisted: true }), baseConfig).list === false,
  "",
);

// THEB-40 held: feeds must consume frozen identity.feedId — no URN grammar in publication.js.
assert(
  "THEB-40-no-uniformFeedUrn-export",
  publication.uniformFeedUrn === undefined,
  publication.uniformFeedUrn ? "uniformFeedUrn still exported" : "",
);
const frozenIdentity = identityOf(
  { id: "posts/stable::stable", data: { declaredId: "stable-identity", published: "2020-01-01" } },
  identityConfig,
);
assert(
  "THEB-40-frozen-feedId-en",
  frozenIdentity.feedId === "urn:suntory:post:stable-identity:en",
  frozenIdentity.feedId,
);
const localeIdentity = identityOf(
  { id: "ja/hello::hello", data: { published: "2020-01-01" } },
  identityConfig,
);
assert(
  "THEB-40-frozen-feedId-ja",
  localeIdentity.feedId === "urn:suntory:post:hello:ja",
  localeIdentity.feedId,
);

// Mirror directive stripping: containers, indentation, leaf directives, prose & fenced code preservation.
const stripped = stripMarkdownDirectives("::: tip\nInner prose\n:::\n\nTrailing");
assert(
  "mirror-strip-container",
  stripped.includes("Inner prose") && !stripped.includes(":::") && stripped.includes("Trailing"),
  stripped.includes("Inner prose") ? "stripped" : "missing-inner",
);

const indentedStripped = stripMarkdownDirectives("   ::: note\nIndented prose\n   :::\n\nAfter");
assert(
  "mirror-strip-indented-container",
  indentedStripped === "Indented prose\n\nAfter",
  JSON.stringify(indentedStripped),
);

const ipv6Prose = stripMarkdownDirectives("::1 is the IPv6 loopback address.\n\n::std is C++ syntax.");
assert(
  "mirror-preserve-ordinary-colon-prose",
  ipv6Prose === "::1 is the IPv6 loopback address.\n\n::std is C++ syntax.",
  JSON.stringify(ipv6Prose),
);

const leafStripped = stripMarkdownDirectives("::youtube[Demo]{#abc}\n\nKeep me");
assert(
  "mirror-strip-leaf-directive",
  leafStripped === "Keep me",
  JSON.stringify(leafStripped),
);

const fencedMd = "```md\n::: tip\nkeep inside fence\n:::\n```\n\n~~~\n::: note\nkeep tilde\n:::\n~~~";
const fencedStripped = stripMarkdownDirectives(fencedMd);
assert(
  "mirror-preserve-fenced-code-directives",
  fencedStripped === fencedMd,
  JSON.stringify(fencedStripped),
);

// OUT-0350: empty tag routes — only list-eligible posts contribute tag ids.
const posts = [
  item({ locale: "en", storageId: "a", contentKey: "a", urlSlug: "a", declaredId: "id-a" }, { tags: ["ai"] }),
  item({ locale: "en", storageId: "no-id", contentKey: "no-id", urlSlug: "no-id" }, { tags: ["ai"], title: "no-id" }),
  item(
    { locale: "en", storageId: "b", contentKey: "b", urlSlug: "b", declaredId: "id-b" },
    { tags: ["ai"] },
    publicationOf(entry({ published: "2020-01-01", noindex: true }), baseConfig),
  ),
  item(
    { locale: "en", storageId: "c", contentKey: "c", urlSlug: "c", declaredId: "id-c" },
    { tags: ["empty-tag"] },
    publicationOf(entry({ published: "2020-01-01", unlisted: true }), baseConfig),
  ),
  item({ locale: "ja", storageId: "ja/a", contentKey: "a", urlSlug: "a", declaredId: "id-a" }, { tags: ["ai"], title: "ja-a" }),
];
assert("OUT-0350-tag-list-filter", JSON.stringify(listEligibleTermIds(posts, "en")) === JSON.stringify(["ai"]), "");

// index_exports: excludes non-list posts AND posts without declaredId (no contentKey fallback).
const exportsEn = indexExportForLocale(posts, "en", baseConfig, (it) => `https://example.test/posts/${it.identity.urlSlug}/`);
assert(
  "OUT-0020-index-export-declared-only",
  exportsEn.length === 1 && exportsEn[0].declaredId === "id-a" && exportsEn[0].title === "t",
  JSON.stringify(exportsEn),
);

// Same declaredId in a different locale is allowed.
const exportsJa = indexExportForLocale(posts, "ja", baseConfig, (it) => `https://example.test/ja/posts/${it.identity.urlSlug}/`);
assert(
  "OUT-0020-index-export-cross-locale-same-id",
  exportsJa.length === 1 && exportsJa[0].declaredId === "id-a" && exportsJa[0].locale === "ja",
  JSON.stringify(exportsJa),
);

// Duplicate declaredId in the same locale fails closed.
const dupPosts = [
  item({ locale: "en", storageId: "d1", contentKey: "d1", urlSlug: "d1", declaredId: "dup-id" }, { published: "2020-01-02" }),
  item({ locale: "en", storageId: "d2", contentKey: "d2", urlSlug: "d2", declaredId: "dup-id" }, { published: "2020-01-01" }),
];
let dupErr = "";
try {
  indexExportForLocale(dupPosts, "en", baseConfig, () => "https://example.test/");
} catch (err) {
  dupErr = String(err?.message ?? err);
}
assert(
  "OUT-0020-index-export-duplicate-id-fails-closed",
  dupErr.includes("INDEX_EXPORT_DUPLICATE_ID"),
  dupErr,
);

// Related posts: excludes zero-score candidates, deterministic tie-break, excludes non-discoverable.
const relatedSource = item(
  { locale: "en", storageId: "src", contentKey: "src", urlSlug: "src" },
  { tags: ["ai"], published: "2020-01-05" },
);
const relatedPool = [
  relatedSource,
  item({ locale: "en", storageId: "r1", contentKey: "r1", urlSlug: "r1" }, { tags: ["ai"], published: "2020-01-04", title: "r1" }),
  item({ locale: "en", storageId: "r2", contentKey: "r2", urlSlug: "r2" }, { tags: ["ai"], published: "2020-01-03", title: "r2" }),
  item({ locale: "en", storageId: "unrelated", contentKey: "unrelated", urlSlug: "unrelated" }, { tags: ["other"], published: "2020-01-06", title: "unrelated" }),
  item(
    { locale: "en", storageId: "hidden", contentKey: "hidden", urlSlug: "hidden" },
    { tags: ["ai"], published: "2020-01-02" },
    publicationOf(entry({ published: "2020-01-02", noindex: true }), baseConfig),
  ),
];
const related = relatedPostsFor(relatedSource, relatedPool, baseConfig, 5);
assert(
  "OUT-0010-related-deterministic-and-nonzero",
  related.length === 2 && related[0].identity.storageId === "r1" && related[1].identity.storageId === "r2",
  related.map((row) => row.identity.storageId).join(","),
);

const untaggedSource = item(
  { locale: "en", storageId: "untagged", contentKey: "untagged", urlSlug: "untagged" },
  { tags: [], published: "2020-01-05" },
);
assert(
  "OUT-0010-related-empty-for-untagged",
  relatedPostsFor(untaggedSource, relatedPool, baseConfig, 5).length === 0,
  "",
);

// Localized view copy (Post.astro related heading).
assert("i18n-related-en", viewTranslate("en", "relatedPosts") === "Related", viewTranslate("en", "relatedPosts"));
assert("i18n-related-ja", viewTranslate("ja", "relatedPosts") === "関連記事", viewTranslate("ja", "relatedPosts"));
assert("i18n-related-fallback", viewTranslate("fr", "relatedPosts") === "Related", viewTranslate("fr", "relatedPosts"));

// Runtime verification of respond.js (both C1 theme and C2 overlay) using virtual module hooks.
const virtualConfig = {
  site: { title: "Suntory PoC", description: "Test", timeZone: "UTC" },
  siteUrl: "https://example.test",
  base: "/",
  isProd: true,
  preview: { private: false },
  buildInstant: "2020-02-01T12:00:00Z",
  locales: { default: "en", supported: ["en", "ja"] },
  archive: { pageSize: 2 },
  feeds: { limit: 20, maxItems: 20 },
  taxonomies: { tags: { ai: { label: { en: "AI", ja: "AI" }, slug: { en: "ai", ja: "ai" } } } },
};
const virtualPosts = [
  {
    id: "hello::hello",
    body: "::: tip\nInner tip\n:::\n\n::1 is the IPv6 loopback address.\n\n```md\n::: tip\ncode\n:::\n```",
    data: {
      title: "Hello",
      description: "Desc",
      published: "2020-01-02",
      declaredId: "hello",
      tags: ["ai"],
      draft: false,
      private: false,
      unlisted: false,
      noindex: false,
    },
  },
  {
    id: "cjk::cjk",
    body: "No declaredId post",
    data: {
      title: "CJK",
      description: "No id",
      published: "2020-01-04",
      tags: ["ai"],
      draft: false,
      private: false,
      unlisted: false,
      noindex: false,
    },
  },
];

globalThis.__SUNTORY_SELFTEST_CONFIG__ = virtualConfig;
globalThis.__SUNTORY_SELFTEST_POSTS__ = virtualPosts;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "suntory-theme:public") return { url: "virtual:suntory-theme-public", shortCircuit: true };
    if (specifier === "astro:content") return { url: "virtual:astro-content", shortCircuit: true };
    if (context.parentURL?.endsWith("/theme/index.js") && specifier === "./src/config.js") {
      return { url: "virtual:suntory-theme-config-stub", shortCircuit: true };
    }
    if (context.parentURL?.endsWith("/theme/index.js") && specifier === "./src/content-tree.js") {
      return { url: "virtual:suntory-theme-tree-stub", shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === "virtual:suntory-theme-public") {
      return { format: "module", source: "export default globalThis.__SUNTORY_SELFTEST_CONFIG__;", shortCircuit: true };
    }
    if (url === "virtual:astro-content") {
      return {
        format: "module",
        source: `export async function getCollection(name) { return name === "posts" ? globalThis.__SUNTORY_SELFTEST_POSTS__ : []; }`,
        shortCircuit: true,
      };
    }
    if (url === "virtual:suntory-theme-config-stub") {
      return {
        format: "module",
        source: `
          export class ConfigError extends Error {}
          export function loadSiteConfig() { return { deprecations: [] }; }
          export function publicProjection() { return globalThis.__SUNTORY_SELFTEST_CONFIG__; }
          export function redact(v) { return typeof v; }
        `,
        shortCircuit: true,
      };
    }
    if (url === "virtual:suntory-theme-tree-stub") {
      return {
        format: "module",
        source: `export function assertContentTree() { return { files: 0, ids: 0, warnings: [] }; }`,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

// Verify suntoryTheme() injects both default and locale index-export routes.
const { default: suntoryTheme } = await import(pathToFileURL(path.join(POC_ROOT, "theme/index.js")).href);
const injectedRoutes = [];
suntoryTheme().hooks["astro:config:setup"]({
  config: { site: "https://example.test", base: "/", root: pathToFileURL(path.join(POC_ROOT, "consumer/")) },
  command: "build",
  injectRoute: (routeSpec) => injectedRoutes.push(routeSpec),
  updateConfig: () => {},
  logger: { info: () => {}, warn: () => {} },
});
const defaultIndexRoute = injectedRoutes.find((r) => r.pattern === "/index-export.json");
const localeIndexRoute = injectedRoutes.find((r) => r.pattern === "/[locale]/index-export.json");
assert(
  "route-inject-index-export-default",
  Boolean(
    defaultIndexRoute &&
      defaultIndexRoute.prerender === true &&
      defaultIndexRoute.entrypoint.replaceAll("\\", "/").endsWith("/src/routes/default/index-export.json.js") &&
      existsSync(defaultIndexRoute.entrypoint),
  ),
  defaultIndexRoute?.entrypoint ?? "missing",
);
assert(
  "route-inject-index-export-locale",
  Boolean(
    localeIndexRoute &&
      localeIndexRoute.prerender === true &&
      localeIndexRoute.entrypoint.replaceAll("\\", "/").endsWith("/src/routes/locale/[locale]/index-export.json.js") &&
      existsSync(localeIndexRoute.entrypoint),
  ),
  localeIndexRoute?.entrypoint ?? "missing",
);

const { respond: respondC1 } = await import(pathToFileURL(path.join(POC_ROOT, "theme/src/respond.js")).href);
const c1IndexRes = await respondC1("index-export", "en");
const c1IndexJson = JSON.parse(await c1IndexRes.text());
assert(
  "respond-c1-index-export-json",
  c1IndexRes.headers.get("content-type") === "application/json; charset=utf-8" &&
    c1IndexJson.length === 1 &&
    c1IndexJson[0].declaredId === "hello",
  JSON.stringify(c1IndexJson),
);

const c1MirrorRes = await respondC1("mirror", "en", { slug: "hello" });
const c1MirrorText = await c1MirrorRes.text();
assert(
  "respond-c1-mirror-directives-and-prose",
  c1MirrorText.includes("Inner tip") &&
    c1MirrorText.includes("::1 is the IPv6 loopback address.") &&
    c1MirrorText.includes("```md\n::: tip\ncode\n:::\n```"),
  JSON.stringify(c1MirrorText),
);

const c1RssText = await (await respondC1("rss", "en")).text();
const c1AtomText = await (await respondC1("atom", "en")).text();
assert(
  "respond-c1-feeds-frozen-urn",
  c1RssText.includes("<guid isPermaLink=\"false\">urn:suntory:post:hello:en</guid>") &&
    c1AtomText.includes("<id>urn:suntory:post:hello:en</id>"),
  "",
);

// C2 overlay runtime verification: overlay c2/overrides onto a disposable copy of theme.
const c2Stage = await mkdtemp(path.join(POC_ROOT, ".c2-respond-check-"));
try {
  await cp(path.join(POC_ROOT, "theme"), path.join(c2Stage, "theme"), { recursive: true });
  await cp(path.join(POC_ROOT, "c2/overrides"), path.join(c2Stage, "theme"), { recursive: true });
  const { respond: respondC2 } = await import(pathToFileURL(path.join(c2Stage, "theme/src/respond.js")).href);
  const c2IndexRes = await respondC2("index-export", "en");
  const c2IndexJson = JSON.parse(await c2IndexRes.text());
  const c2RssRes = await respondC2("rss", "en");
  const c2RssText = await c2RssRes.text();
  assert(
    "respond-c2-overlay-index-export-and-rss",
    c2IndexRes.headers.get("content-type") === "application/json; charset=utf-8" &&
      c2IndexJson.length === 1 &&
      c2IndexJson[0].declaredId === "hello" &&
      c2RssText.includes("<guid isPermaLink=\"false\">urn:suntory:post:hello:en</guid>"),
    JSON.stringify(c2IndexJson),
  );
} finally {
  await rm(c2Stage, { recursive: true, force: true });
}

async function publishEvidenceAtomically(dir, tsvContent) {
  await mkdir(dir, { recursive: true });
  const lockDir = path.join(dir, ".surfaces-evidence.lock");
  for (let attempt = 0; attempt < 200; attempt += 1) {
    try {
      await mkdir(lockDir);
      break;
    } catch (err) {
      if (err?.code !== "EEXIST" || attempt === 199) throw err;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
  const suffix = `${process.pid}.${randomBytes(6).toString("hex")}`;
  const tmpTsv = path.join(dir, `.surfaces-assertions.${suffix}.tmp`);
  const tmpSum = path.join(dir, `.SHA256SUMS.${suffix}.tmp`);
  try {
    const digest = createHash("sha256").update(tsvContent).digest("hex");
    await writeFile(tmpTsv, tsvContent, "utf8");
    await writeFile(tmpSum, `${digest}  surfaces-assertions.tsv\n`, "utf8");
    await rename(tmpTsv, path.join(dir, "surfaces-assertions.tsv"));
    await rename(tmpSum, path.join(dir, "SHA256SUMS"));
  } finally {
    await rm(tmpTsv, { force: true });
    await rm(tmpSum, { force: true });
    await rm(lockDir, { recursive: true, force: true });
  }
}

if (evidenceDir) {
  const tsv = `${assertions.join("\n")}\n`;
  await publishEvidenceAtomically(evidenceDir, tsv);
}

process.exit(failed ? 1 : 0);
