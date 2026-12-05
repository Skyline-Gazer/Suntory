import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pocRoot = path.resolve(here, "..");
const themeDir = path.join(pocRoot, "theme");

function provisionThemeYaml() {
	const manifest = JSON.parse(fs.readFileSync(path.join(themeDir, "package.json"), "utf8"));
	const yamlSpec = manifest.dependencies?.yaml;
	if (!yamlSpec) {
		console.error("FAIL harness missing yaml dependency in theme/package.json");
		process.exit(2);
	}
	const want = yamlSpec.replace(/^[^\d]*/, "");
	const yamlPkg = path.join(themeDir, "node_modules", "yaml", "package.json");
	let have = fs.existsSync(yamlPkg) ? JSON.parse(fs.readFileSync(yamlPkg, "utf8")).version : null;
	if (have !== want) {
		execSync(`npm install --omit=dev --ignore-scripts --no-package-lock --no-save yaml@${yamlSpec}`, {
			cwd: themeDir,
			stdio: "pipe",
		});
		have = JSON.parse(fs.readFileSync(yamlPkg, "utf8")).version;
	}
	if (have !== want) {
		console.error("FAIL harness yaml version mismatch", { want, have });
		process.exit(2);
	}
	console.log("PASS harness yaml provisioned", want);
}

provisionThemeYaml();

const { assertContentTree } = await import("../theme/src/content-tree.js");
const { buildFeedUrn, canonicalLocale, decodePctNormalized, feedEligibleData, identityOf } = await import(
	"suntory-theme/identity",
);
const { termFor } = await import("suntory-theme/taxonomy");

const config = {
	root: pocRoot,
	site: { timeZone: "UTC" },
	locales: { default: "en", supported: ["en", "ja"] },
	content: { root: "content", posts: "content/posts", pages: "content/pages" },
	taxonomies: { tags: { poc: { label: { en: "PoC" }, slug: { en: "poc" } } } },
	buildInstant: "2020-02-01T00:00:00Z",
	build: { instant: "2020-01-01" },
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
assertEq("pct-encoded slash allowed", buildFeedUrn("repo%2Fpost", "en").urn, "urn:post:repo%2Fpost:en");
if (buildFeedUrn("repo/post", "en").error !== "declaredId_contains_forbidden_unencoded_chars") {
	failCase("raw slash rejected by E-R2-002 NSS", buildFeedUrn("repo/post", "en"));
} else pass("raw slash rejected by E-R2-002 NSS");
if (buildFeedUrn("", "en").error !== "missing_declaredId") failCase("missing id", buildFeedUrn("", "en"));
else pass("missing id");
if (buildFeedUrn("bad:id", "en").error !== "unescaped_colon_in_declaredId") failCase("colon id", buildFeedUrn("bad:id", "en"));
else pass("colon id");
assertEq("decode collision key", decodePctNormalized("a%3Ab"), decodePctNormalized("a%3ab"));
if (!canonicalLocale("en-a").error) failCase("malformed locale en-a", canonicalLocale("en-a"));
else pass("malformed locale en-a rejected");

const entry = {
	id: "hello::hello",
	data: { declaredId: "stable", published: "2020-01-01" },
};
const id = identityOf(entry, { locales: { default: "en", supported: ["en", "ja"] }, site: { timeZone: "UTC" }, buildInstant: "2020-02-01T00:00:00Z" });
assertEq("identity feedId grammar", id.feedId, "urn:post:stable:en");

const draftBad = identityOf(
	{ id: "draft::draft", data: { declaredId: "bad:id", draft: true, published: "2020-01-01" } },
	{ locales: { default: "en", supported: ["en", "ja"] }, site: { timeZone: "UTC" }, buildInstant: "2020-02-01T00:00:00Z" },
);
if (draftBad.feedId !== undefined) failCase("draft invalid id non-throw", draftBad);
else pass("draft invalid id non-throw");

const scheduledCfg = {
	site: { timeZone: "UTC" },
	buildInstant: "2020-02-01T00:00:00Z",
	build: { instant: "2099-01-01" },
};
if (feedEligibleData({ published: "2099-06-01" }, scheduledCfg)) failCase("buildInstant overrides raw yaml for eligibility");
else pass("buildInstant overrides raw yaml for eligibility");

const implicit = termFor(config, "free-tag", "en");
assertEq("RC-01 implicit term id", implicit.id, "free-tag");
assertEq("RC-01 implicit label", implicit.label, "free-tag");

const protoTag = termFor(config, "constructor", "en");
assertEq("constructor free tag slug", protoTag.id, "constructor");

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
writePost(
	"route-default.md",
	`---
title: Default ja/foo slug
published: "2020-01-02"
id: route-a
slug: ja/foo
---
body
`,
);
writePost(
	"ja/foo.md",
	`---
title: JA foo path
published: "2020-01-02"
id: route-b
---
body
`,
);
writeAlbum("legacy-gallery");

let tree;
try {
	tree = assertContentTree({ root: scratch, config: scratchConfig });
	pass("scratch tree baseline with distinct routes");
} catch (error) {
	failCase("scratch tree baseline with distinct routes", error.message);
}

if (!tree?.warnings?.some((w) => w.includes("LEGACY_GALLERY_QUARANTINE"))) {
	failCase("legacy gallery warn", tree?.warnings);
} else pass("legacy gallery warn");

writePost(
	"tag-collide-a.md",
	`---
title: tag a
published: "2020-01-02"
id: tag-a
tags: [Hello]
---
body
`,
);
writePost(
	"tag-collide-b.md",
	`---
title: tag b
published: "2020-01-02"
id: tag-b
tags: [hello]
---
body
`,
);
try {
	assertContentTree({ root: scratch, config: scratchConfig });
	failCase("implicit tag slug collision should fail");
} catch (error) {
	if (!String(error.message).includes("TAXONOMY_IMPLICIT_TAG_COLLISION")) {
		failCase("implicit tag collision diagnostic", error.message);
	} else pass("implicit tag slug collision");
}

fs.unlinkSync(path.join(scratch, "content/posts/tag-collide-a.md"));
fs.unlinkSync(path.join(scratch, "content/posts/tag-collide-b.md"));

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
writePost(
	"consumer-cjk.md",
	`---
title: CJK
published: "2020-01-04"
tags: [cjk]
---
body
`,
);
writePost(
	"ja/solo.md",
	`---
title: Solo
published: "2020-01-03"
tags: [ja-only]
---
body
`,
);
try {
	assertContentTree({ root: scratch, config: scratchConfig });
	failCase("missing feed id should fail");
} catch (error) {
	const message = String(error.message);
	if (!message.includes("FEED_DECLARED_ID_MISSING")) failCase("missing id diagnostic", message);
	else pass("missing feed id fail-closed (consumer-like scratch)");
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
			buildInstant: "2020-02-01T00:00:00Z",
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