#!/usr/bin/env node
// W1 self-test for B2-W1-SURFACES-FEEDS-INDEX (public surfaces on disposable poc.7 lineage).
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { identityOf } from "suntory-theme/identity";
import * as publication from "suntory-theme/publication";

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
  const publication = publicationOverrides ?? publicationOf(data, baseConfig);
  return { entry: data, identity, publication };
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

// Mirror directive stripping.
const stripped = stripMarkdownDirectives("::: tip\nInner prose\n:::\n\nTrailing");
assert(
  "mirror-strip-container",
  stripped.includes("Inner prose") && !stripped.includes(":::"),
  stripped.includes("Inner prose") ? "stripped" : "missing-inner",
);

// OUT-0350: empty tag routes — only list-eligible posts contribute tag ids.
const posts = [
  item({ locale: "en", storageId: "a", contentKey: "a", urlSlug: "a" }, { tags: ["ai"] }),
  item({ locale: "en", storageId: "b", contentKey: "b", urlSlug: "b" }, { tags: ["ai"] }, publicationOf(entry({ published: "2020-01-01", noindex: true }), baseConfig)),
  item({ locale: "en", storageId: "c", contentKey: "c", urlSlug: "c" }, { tags: ["empty-tag"] }, publicationOf(entry({ published: "2020-01-01", unlisted: true }), baseConfig)),
];
assert("OUT-0350-tag-list-filter", JSON.stringify(listEligibleTermIds(posts, "en")) === JSON.stringify(["ai"]), "");

// index_exports excludes non-list posts.
const exports = indexExportForLocale(posts, "en", baseConfig, () => "https://example.test/posts/a/");
assert("OUT-0020-index-export-count", exports.length === 1 && exports[0].title === "t", JSON.stringify(exports));

// Related posts deterministic tie-break and excludes non-discoverable.
const relatedSource = item(
  { locale: "en", storageId: "src", contentKey: "src", urlSlug: "src" },
  { tags: ["ai"], published: "2020-01-05" },
);
const relatedPool = [
  relatedSource,
  item({ locale: "en", storageId: "r1", contentKey: "r1", urlSlug: "r1" }, { tags: ["ai"], published: "2020-01-04", title: "r1" }),
  item({ locale: "en", storageId: "r2", contentKey: "r2", urlSlug: "r2" }, { tags: ["ai"], published: "2020-01-03", title: "r2" }),
  item(
    { locale: "en", storageId: "hidden", contentKey: "hidden", urlSlug: "hidden" },
    { tags: ["ai"], published: "2020-01-02" },
    publicationOf(entry({ published: "2020-01-02", noindex: true }), baseConfig),
  ),
];
const related = relatedPostsFor(relatedSource, relatedPool, baseConfig, 2);
assert(
  "OUT-0010-related-deterministic",
  related.length === 2 && related[0].identity.storageId === "r1" && related[1].identity.storageId === "r2",
  related.map((row) => row.identity.storageId).join(","),
);

if (evidenceDir) {
  await mkdir(evidenceDir, { recursive: true });
  const tsv = `${assertions.join("\n")}\n`;
  const tsvPath = path.join(evidenceDir, "surfaces-assertions.tsv");
  await writeFile(tsvPath, tsv, "utf8");
  const digest = createHash("sha256").update(tsv).digest("hex");
  await writeFile(path.join(evidenceDir, "SHA256SUMS"), `${digest}  surfaces-assertions.tsv\n`, "utf8");
}

process.exit(failed ? 1 : 0);