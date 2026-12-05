import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assertContentTree } from "../theme/src/content-tree.js";
import { buildFeedUrn, decodePctNormalized, identityOf } from "suntory-theme/identity";
import { termFor } from "suntory-theme/taxonomy";

const here = path.dirname(fileURLToPath(import.meta.url));
const pocRoot = path.resolve(here, "..");

const config = {
  root: pocRoot,
  site: { timeZone: "UTC" },
  locales: { default: "en", supported: ["en", "ja"] },
  content: { root: "content", posts: "content/posts", pages: "content/pages" },
  taxonomies: { tags: { poc: { label: { en: "PoC" }, slug: { en: "poc" } } } },
  build: { instant: "2020-02-01T00:00:00Z" },
};

let fail = 0;
function pass(name) {
  console.log("PASS", name);
}
function failCase(name, detail) {
  console.error("FAIL", name, detail);
  fail += 1;
}
function assertEq(name, actual, expected) {
  if (actual !== expected) failCase(name, { actual, expected });
  else pass(name);
}

assertEq("feed urn default locale", buildFeedUrn("hello", "en").urn, "urn:post:hello:en");
assertEq("feed urn non-default locale", buildFeedUrn("hello", "ja").urn, "urn:post:hello:ja");
assertEq("locale lowercases", buildFeedUrn("x", "en-US").urn, "urn:post:x:en-us");
assertEq("pct hex uppercases on build", buildFeedUrn("a%3ab", "en").urn, "urn:post:a%3Ab:en");
if (buildFeedUrn("", "en").error !== "missing_declaredId") failCase("missing id", buildFeedUrn("", "en"));
else pass("missing id");
if (buildFeedUrn("bad:id", "en").error !== "unescaped_colon_in_declaredId") failCase("colon id", buildFeedUrn("bad:id", "en"));
else pass("colon id");
assertEq("decode collision key", decodePctNormalized("a%3Ab"), decodePctNormalized("a%3ab"));

const entry = {
  id: "hello::hello",
  data: { declaredId: "stable" },
};
const id = identityOf(entry, { locales: { default: "en", supported: ["en", "ja"] } });
assertEq("identity feedId grammar", id.feedId, "urn:post:stable:en");

const implicit = termFor(config, "free-tag", "en");
assertEq("RC-01 implicit term id", implicit.id, "free-tag");
assertEq("RC-01 implicit label", implicit.label, "free-tag");

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "tax-id-legacy-"));
function writePost(rel, body) {
  const file = path.join(scratch, "content/posts", rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, body);
}
function writeAlbum(name) {
  const dir = path.join(scratch, "content/albums", name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "urls.txt"), "http://example/a.jpg\n");
  fs.writeFileSync(path.join(dir, "metadata.json"), '{"title":"legacy"}');
}

const scratchConfig = { ...config, root: scratch };

writePost(
  "ja/hello.md",
  `---
title: JA Hello
published: "2020-01-02"
id: hello
tags: [poc]
---
Body
`,
);
writePost(
  "free.md",
  `---
title: Free tag
published: "2020-01-02"
id: free-1
tags: [unregistered-free-tag]
---
body
`,
);
writeAlbum("legacy-gallery");

let tree;
try {
  tree = assertContentTree({ root: scratch, config: scratchConfig });
  pass("scratch tree baseline");
} catch (error) {
  failCase("scratch tree baseline", error.message);
}

if (!tree?.warnings?.some((w) => w.includes("LEGACY_GALLERY_QUARANTINE"))) {
  failCase("legacy gallery warn", tree?.warnings);
} else pass("legacy gallery warn");

writePost(
  "feed-b.md",
  `---
title: B
published: "2020-01-02"
id: a%3Ab
---
b
`,
);
writePost(
  "feed-c.md",
  `---
title: C
published: "2020-01-02"
id: a%3ab
---
c
`,
);
try {
  assertContentTree({ root: scratch, config: scratchConfig });
  failCase("collision tree should fail");
} catch (error) {
  if (!String(error.message).includes("FEED_URN_COLLISION")) failCase("collision diagnostic", error.message);
  else pass("feed urn collision");
}

fs.unlinkSync(path.join(scratch, "content/posts/feed-b.md"));
fs.unlinkSync(path.join(scratch, "content/posts/feed-c.md"));
writePost(
  "no-id.md",
  `---
title: Missing
published: "2020-01-02"
---
no id
`,
);
try {
  assertContentTree({ root: scratch, config: scratchConfig });
  failCase("missing feed id should fail");
} catch (error) {
  if (!String(error.message).includes("FEED_DECLARED_ID_MISSING")) failCase("missing id diagnostic", error.message);
  else pass("missing feed id fail-closed");
}

const legacyFixture = path.join(pocRoot, "fixtures/legacy");
try {
  assertContentTree({
    root: legacyFixture,
    config: {
      ...config,
      root: legacyFixture,
      content: { root: "content", posts: "content/posts", pages: "content/pages" },
    },
  });
  failCase("legacy encrypt should fail");
} catch (error) {
  if (!String(error.message).includes("LEGACY_ENCRYPTED_FAIL_CLOSED")) failCase("legacy encrypt", error.message);
  else pass("legacy encrypted fail-closed");
}

const reservedFixture = path.join(pocRoot, "fixtures/reserved");
try {
  assertContentTree({
    root: reservedFixture,
    config: {
      ...config,
      root: reservedFixture,
      build: { instant: "2020-02-01T00:00:00Z" },
      content: { root: "content", posts: "content/posts", pages: "content/pages" },
    },
  });
  failCase("reserved fixture should fail");
} catch (error) {
  const message = String(error.message);
  if (!message.includes("CONTENT_RESERVED_SLUG") || !message.includes("reserved=")) failCase("reserved diagnostic", message);
  else pass("reserved slug full list");
}

process.exit(fail ? 1 : 0);