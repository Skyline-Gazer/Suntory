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
	if (!yamlSpec || !/^\d+\.\d+\.\d+$/.test(yamlSpec)) {
		console.error("FAIL harness yaml dependency must be an exact version in theme/package.json", yamlSpec);
		process.exit(2);
	}
	const yamlPkg = path.join(themeDir, "node_modules", "yaml", "package.json");
	let have = fs.existsSync(yamlPkg) ? JSON.parse(fs.readFileSync(yamlPkg, "utf8")).version : null;
	if (have !== yamlSpec) {
		const installRoot = fs.mkdtempSync(path.join(os.tmpdir(), "tax-id-yaml-"));
		let failure = null;
		try {
			fs.writeFileSync(
				path.join(installRoot, "package.json"),
				JSON.stringify({ name: "tax-id-yaml-provision", version: "0.0.0", private: true }),
			);
			// Isolated install: official registry, exact version, no lifecycle scripts,
			// no peer/ancestor resolution and no lockfile. yaml 2.x has no runtime deps.
			execSync(
				`npm install --omit=dev --ignore-scripts --no-package-lock --no-save --no-audit --no-fund --registry=https://registry.npmjs.org/ yaml@${yamlSpec}`,
				{ cwd: installRoot, stdio: "pipe" },
			);
			const installed = JSON.parse(fs.readFileSync(path.join(installRoot, "node_modules", "yaml", "package.json"), "utf8"));
			if (installed.version !== yamlSpec) {
				throw new Error(`version mismatch want=${yamlSpec} have=${installed.version}`);
			}
			if (Object.keys(installed.dependencies ?? {}).length > 0) {
				throw new Error(`unexpected runtime dependencies ${JSON.stringify(installed.dependencies)}`);
			}
			const dest = path.join(themeDir, "node_modules", "yaml");
			fs.rmSync(dest, { recursive: true, force: true });
			fs.mkdirSync(path.dirname(dest), { recursive: true });
			fs.cpSync(path.join(installRoot, "node_modules", "yaml"), dest, { recursive: true });
		} catch (error) {
			failure = error;
		} finally {
			fs.rmSync(installRoot, { recursive: true, force: true });
		}
		if (failure) {
			console.error("FAIL harness yaml provisioning failed", failure.message);
			process.exit(2);
		}
		have = JSON.parse(fs.readFileSync(yamlPkg, "utf8")).version;
	}
	if (have !== yamlSpec) {
		console.error("FAIL harness yaml version mismatch", { want: yamlSpec, have });
		process.exit(2);
	}
	console.log("PASS harness yaml provisioned", yamlSpec, "from registry.npmjs.org only");
}

provisionThemeYaml();

const { assertContentTree } = await import("../theme/src/content-tree.js");
const { assertFeedIdentitiesUnique, buildFeedUrn, canonicalLocale, decodePctNormalized, diagSafe, feedEligibleData, identityOf } = await import(
	"../theme/src/identity.js",
);
const { termFor } = await import("../theme/src/taxonomy.js");

const config = {
	root: pocRoot,
	site: { timeZone: "UTC" },
	locales: { default: "en", supported: ["en", "ja"] },
	content: { root: "content", posts: "content/posts", pages: "content/pages" },
	taxonomies: {
		tags: {
			poc: { label: { en: "PoC" }, slug: { en: "poc" } },
			registry: { label: { en: "Registry term" }, slug: { en: "shared" } },
		},
	},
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
assertEq("RFC 8141 raw slash allowed", buildFeedUrn("repo/post-1", "en").urn, "urn:post:repo/post-1:en");
if (buildFeedUrn("/leading", "en").error !== "declaredId_contains_forbidden_unencoded_chars") {
	failCase("RFC 8141 leading raw slash rejected", buildFeedUrn("/leading", "en"));
} else pass("RFC 8141 leading raw slash rejected");
assertEq("raw slash and pct-encoded slash collide on decode", decodePctNormalized("repo/post-1"), decodePctNormalized("repo%2Fpost-1"));
if (buildFeedUrn("bad id", "en").error !== "declaredId_contains_forbidden_unencoded_chars") {
	failCase("unencoded space rejected by RFC 8141 NSS", buildFeedUrn("bad id", "en"));
} else pass("unencoded space rejected by RFC 8141 NSS");
if (buildFeedUrn("", "en").error !== "missing_declaredId") failCase("missing id", buildFeedUrn("", "en"));
else pass("missing id");
if (buildFeedUrn("bad:id", "en").error !== "unescaped_colon_in_declaredId") failCase("colon id", buildFeedUrn("bad:id", "en"));
else pass("colon id");
assertEq("decode collision key", decodePctNormalized("a%3Ab"), decodePctNormalized("a%3ab"));

// BCP-47 well-formedness (review finding 3): reject malformed regions/extensions,
// accept valid extensions; lowercase only after structural validation.
for (const bad of ["en-a", "en-u-a", "en-12", "en--US", "en-", "en_US", "12-en", "e"]) {
	if (!canonicalLocale(bad).error) failCase(`malformed locale ${bad} rejected`, canonicalLocale(bad));
	else pass(`malformed locale ${bad} rejected`);
}
assertEq("locale region lowercases", buildFeedUrn("x", "zh-CN").urn, "urn:post:x:zh-cn");
assertEq("valid BCP-47 extension accepted", buildFeedUrn("x", "en-US-u-ca-gregory").urn, "urn:post:x:en-us-u-ca-gregory");
for (const gf of ["en-gb-oed", "EN-GB-OED", "sgn-be-fr", "i-klingon", "zh-hakka"]) {
	assertEq(`grandfathered BCP-47 locale ${gf} accepted`, buildFeedUrn("hello", gf).urn, `urn:post:hello:${gf.toLowerCase()}`);
}

// Snapshot-level feed identity collision check (prevents post-setup edit bypass)
if (typeof assertFeedIdentitiesUnique !== "function") {
	failCase("assertFeedIdentitiesUnique exported", typeof assertFeedIdentitiesUnique);
} else {
	try {
		assertFeedIdentitiesUnique(
			[
				{ id: "a::a", data: { id: "repo/post-1", published: "2020-01-01" } },
				{ id: "b::b", data: { id: "repo%2Fpost-1", published: "2020-01-02" } },
			],
			config,
		);
		failCase("snapshot feed collision rejected", "expected throw");
	} catch (error) {
		if (!String(error.message).includes("FEED_URN_COLLISION")) {
			failCase("snapshot feed collision code", error.message);
		} else {
			pass("snapshot feed collision rejected with FEED_URN_COLLISION");
		}
	}
	assertFeedIdentitiesUnique(
		[
			{ id: "a::a", data: { id: "repo/post-1", published: "2020-01-01" } },
			{ id: "ja/a::a", data: { id: "repo/post-1", published: "2020-01-02" } },
		],
		config,
	);
	pass("snapshot feed uniqueness allows same id across distinct locales");
}
assertEq("private-use locale accepted", canonicalLocale("en-x-private").normalized, "en-x-private");

// Review finding 4: surrounding whitespace is invalid input, not silently rewritten;
// an all-whitespace value is still the missing-id case.
if (buildFeedUrn(" hello ", "en").code !== 3) failCase("padded id rejected", buildFeedUrn(" hello ", "en"));
else pass("padded id rejected");
if (buildFeedUrn("hello\n", "en").code !== 3) failCase("trailing newline id rejected", buildFeedUrn("hello\n", "en"));
else pass("trailing newline id rejected");
if (buildFeedUrn("   ", "en").error !== "missing_declaredId") failCase("blank id is missing", buildFeedUrn("   ", "en"));
else pass("blank id is missing");

// Review finding 1: feed identity comes from explicit frontmatter id only.
// A legacy declaredId must neither satisfy the explicit-id requirement nor win over id.
const identityCfg = { locales: { default: "en", supported: ["en", "ja"] }, site: { timeZone: "UTC" }, buildInstant: "2020-02-01T00:00:00Z" };
const entry = {
	id: "hello::hello",
	data: { id: "stable", published: "2020-01-01" },
};
const id = identityOf(entry, identityCfg);
assertEq("identity feedId grammar", id.feedId, "urn:post:stable:en");
assertEq(
	"explicit id wins over legacy declaredId",
	identityOf({ id: "hello::hello", data: { id: "explicit", declaredId: "legacy", published: "2020-01-01" } }, identityCfg).feedId,
	"urn:post:explicit:en",
);
assertEq(
	"legacy declaredId is not an explicit id",
	identityOf({ id: "hello::hello", data: { declaredId: "legacy", published: "2020-01-01" } }, identityCfg).declaredId,
	undefined,
);
assertEq(
	"legacy declaredId produces no feed urn",
	identityOf({ id: "hello::hello", data: { declaredId: "legacy", published: "2020-01-01" } }, identityCfg).feedId,
	undefined,
);

// Control-character-safe diagnostics (residual risk from thread 4810311929).
assertEq("diagSafe escapes C1 and line separators", diagSafe("a\u0085b\u2028c\u2029d"), "a?b?c?d");

const draftBad = identityOf(
	{ id: "draft::draft", data: { id: "bad:id", draft: true, published: "2020-01-01" } },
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

// Review finding 2: collision detection must match actual term identity and routing.
// (a) An exact repeated tag is one term, not a collision.
writePost(
	"dup-tag.md",
	`---
title: Duplicate tag
published: "2020-01-02"
id: dup-tag
tags: [repeat-me, repeat-me]
---
body
`,
);
try {
	assertContentTree({ root: scratch, config: scratchConfig });
	pass("repeated identical tag deduped");
} catch (error) {
	failCase("repeated identical tag deduped", error.message);
}
fs.unlinkSync(path.join(scratch, "content/posts/dup-tag.md"));

// (b) The same slug in different locales routes to different tag pages.
writePost(
	"locale-tag-en.md",
	`---
title: EN locale tag
published: "2020-01-02"
id: locale-tag-en
tags: [Hello]
---
body
`,
);
writePost(
	"ja/locale-tag-ja.md",
	`---
title: JA locale tag
published: "2020-01-02"
id: locale-tag-ja
tags: [hello]
---
body
`,
);
try {
	assertContentTree({ root: scratch, config: scratchConfig });
	pass("same tag slug across locales allowed");
} catch (error) {
	failCase("same tag slug across locales allowed", error.message);
}
fs.unlinkSync(path.join(scratch, "content/posts/locale-tag-en.md"));
fs.unlinkSync(path.join(scratch, "content/posts/ja/locale-tag-ja.md"));

// (c) A registered term and a free tag resolving to the same locale route collide.
writePost(
	"registered-tag.md",
	`---
title: Registered tag
published: "2020-01-02"
id: registered-tag
tags: [registry]
---
body
`,
);
writePost(
	"implicit-shared-tag.md",
	`---
title: Implicit shared tag
published: "2020-01-02"
id: implicit-shared-tag
tags: [Shared]
---
body
`,
);
try {
	assertContentTree({ root: scratch, config: scratchConfig });
	failCase("registered and implicit same slug should fail");
} catch (error) {
	if (!String(error.message).includes("TAXONOMY_IMPLICIT_TAG_COLLISION")) {
		failCase("registered/implicit collision diagnostic", error.message);
	} else pass("registered and implicit tag route collision");
}
fs.unlinkSync(path.join(scratch, "content/posts/registered-tag.md"));
fs.unlinkSync(path.join(scratch, "content/posts/implicit-shared-tag.md"));

// (d) Reusing one free tag across posts in one locale is not a collision.
writePost(
	"shared-tag-a.md",
	`---
title: Shared free tag A
published: "2020-01-02"
id: shared-tag-a
tags: [same-free-tag]
---
body
`,
);
writePost(
	"shared-tag-b.md",
	`---
title: Shared free tag B
published: "2020-01-02"
id: shared-tag-b
tags: [same-free-tag]
---
body
`,
);
try {
	assertContentTree({ root: scratch, config: scratchConfig });
	pass("same free tag reused across posts allowed");
} catch (error) {
	failCase("same free tag reused across posts allowed", error.message);
}
fs.unlinkSync(path.join(scratch, "content/posts/shared-tag-a.md"));
fs.unlinkSync(path.join(scratch, "content/posts/shared-tag-b.md"));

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

for (const rel of ["no-id.md", "consumer-cjk.md", "ja/solo.md"]) fs.unlinkSync(path.join(scratch, "content/posts", rel));

// Review finding 1: a legacy declaredId alone must not satisfy the explicit-id requirement.
writePost(
	"legacy-only.md",
	`---
title: Legacy only
published: "2020-01-02"
declaredId: legacy
---
body
`,
);
try {
	assertContentTree({ root: scratch, config: scratchConfig });
	failCase("legacy declaredId alone should fail closed");
} catch (error) {
	if (!String(error.message).includes("FEED_DECLARED_ID_MISSING")) failCase("legacy declaredId fail-closed diagnostic", error.message);
	else pass("legacy declaredId alone fails closed");
}
fs.unlinkSync(path.join(scratch, "content/posts/legacy-only.md"));

writePost(
	"both-ids.md",
	`---
title: Both ids
published: "2020-01-02"
id: explicit
declaredId: legacy
---
body
`,
);
try {
	assertContentTree({ root: scratch, config: scratchConfig });
	pass("explicit id accepted alongside legacy field");
} catch (error) {
	failCase("explicit id accepted alongside legacy field", error.message);
}
fs.unlinkSync(path.join(scratch, "content/posts/both-ids.md"));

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

// Finding 3: draft/unpublished free tag sharing slug with published registered tag must NOT block production build
const draftTagDir = fs.mkdtempSync(path.join(os.tmpdir(), "tax-draft-tag-"));
try {
	fs.mkdirSync(path.join(draftTagDir, "content/posts"), { recursive: true });
	fs.writeFileSync(
		path.join(draftTagDir, "content/posts/pub.md"),
		'---\ntitle: Pub\npublished: "2020-01-01"\nid: pub-1\ntags: [poc]\n---\nbody\n',
	);
	fs.writeFileSync(
		path.join(draftTagDir, "content/posts/draft.md"),
		'---\ntitle: Draft\npublished: "2020-01-02"\ndraft: true\ntags: [PoC]\n---\nbody\n',
	);
	assertContentTree({
		root: draftTagDir,
		config: {
			...config,
			root: draftTagDir,
			content: { root: "content", posts: "content/posts", pages: "content/pages" },
		},
	});
	pass("draft free tag colliding with published registered tag does not block production build");
	try {
		assertContentTree({
			root: draftTagDir,
			config: {
				...config,
				isProd: false,
				root: draftTagDir,
				content: { root: "content", posts: "content/posts", pages: "content/pages" },
			},
		});
		failCase("draft free tag collision in dev mode should fail", "unexpected pass");
	} catch (devErr) {
		if (!String(devErr.message).includes("TAXONOMY_IMPLICIT_TAG_COLLISION")) {
			failCase("draft free tag collision in dev mode diagnostic", devErr.message);
		} else {
			pass("draft free tag collision caught in dev mode (isProd: false)");
		}
	}
} catch (error) {
	failCase("draft free tag should not block production build", error.message);
} finally {
	fs.rmSync(draftTagDir, { recursive: true, force: true });
}

// Finding 4: normalized locale folders (JA/ vs ja/) must derive the same locale and catch tag collisions
const normLocaleDir = fs.mkdtempSync(path.join(os.tmpdir(), "tax-norm-locale-"));
try {
	fs.mkdirSync(path.join(normLocaleDir, "content/posts/JA"), { recursive: true });
	fs.mkdirSync(path.join(normLocaleDir, "content/posts/ja"), { recursive: true });
	fs.writeFileSync(
		path.join(normLocaleDir, "content/posts/JA/guide.md"),
		'---\ntitle: Guide\npublished: "2020-01-01"\nid: g-1\ntags: [Hello]\n---\nbody\n',
	);
	fs.writeFileSync(
		path.join(normLocaleDir, "content/posts/ja/events.md"),
		'---\ntitle: Events\npublished: "2020-01-02"\nid: e-1\ntags: [hello]\n---\nbody\n',
	);
	try {
		assertContentTree({
			root: normLocaleDir,
			config: {
				...config,
				root: normLocaleDir,
				content: { root: "content", posts: "content/posts", pages: "content/pages" },
			},
		});
		failCase("normalized JA/ vs ja/ tag collision should fail", "unexpected pass");
	} catch (error) {
		if (!String(error.message).includes("TAXONOMY_IMPLICIT_TAG_COLLISION") || !String(error.message).includes("locale=ja")) {
			failCase("normalized JA/ vs ja/ tag collision diagnostic", error.message);
		} else {
			pass("normalized JA/ vs ja/ locale folder tag collision caught in locale=ja");
		}
	}
} finally {
	fs.rmSync(normLocaleDir, { recursive: true, force: true });
}

// --- CodeRabbit BCP-47 edge cases (RFC 5646 §2.1 & §2.2.9) ---
assertEq("private-use-only BCP-47 tag x-private accepted", canonicalLocale("x-private").normalized, "x-private");
assertEq("private-use-only BCP-47 feed URN", buildFeedUrn("hello", "x-private").urn, "urn:post:hello:x-private");
assertEq("repeated variant subtag sl-rozaj-rozaj rejected", canonicalLocale("sl-rozaj-rozaj").code, 4);
assertEq("repeated extension singleton en-a-foo-a-bar rejected", canonicalLocale("en-a-foo-a-bar").code, 4);

process.exit(fail ? 1 : 0);