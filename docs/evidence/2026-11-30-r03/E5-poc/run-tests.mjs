/**
 * R3-D3/D4/D5/D6 assertion suite. Non-zero exit on ANY unexpected result.
 * Run from E5-poc/: node run-tests.mjs
 */
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadThemeConfig, defaults, validateEffective, parseYamlSafe, pickWhitelisted } from "./theme/src/loader.mjs";
import overlaySchema from "./theme/src/schemas/overlay.schema.json" with { type: "json" };
import effectiveSchema from "./theme/src/schemas/effective.schema.json" with { type: "json" };

const here = resolve(fileURLToPath(import.meta.url).replace(/[^/]+$/, ""));
const FIX = join(here, "fixtures");

let pass = 0, fail = 0;
function t(name, fn) {
	try { fn(); console.log(`PASS  ${name}`); pass++; }
	catch (e) { console.log(`FAIL  ${name}\n      ${e.message.split("\n").slice(0, 4).join("\n      ")}`); fail++; }
}
function eq(a, b, msg = "not deep-equal") { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`); }
function ok(v, msg = "expected truthy") { if (!v) throw new Error(msg); }
function throwsWith(fn, re) {
	try { fn(); } catch (e) { if (!re.test(e.message)) throw new Error(`error "${e.message.slice(0, 200)}" does not match ${re}`); return e.message; }
	throw new Error(`expected throw matching ${re}, got none`);
}
const cleanup = [];
function withFixture(name, fn) {
	const dir = mkdtempSync(join(here, "tmp-fix-"));
	cleanup.push(dir);
	if (name !== null) writeFileSync(join(dir, "suntory.yaml"), readFileSync(join(FIX, name)));
	return fn(dir);
}

t("T01 absent suntory.yaml → defaults, source=null", () => {
	withFixture(null, (d) => {
		const { effective, source } = loadThemeConfig(d);
		eq(effective, defaults);
		ok(source === null, "source should be null");
	});
});

t("T02 empty file → defaults, no crash", () => {
	withFixture("empty.yaml", (d) => eq(loadThemeConfig(d).effective, defaults));
});

t("T03 comments-only file → defaults", () => {
	withFixture("comments-only.yaml", (d) => eq(loadThemeConfig(d).effective, defaults));
});

t("T04 unknown key → pre-merge error with key path", () => {
	withFixture("bad-key.yaml", (d) => throwsWith(() => loadThemeConfig(d), /pre-merge[\s\S]*site: unknown key 'ttle'/));
});

t("T05 invalid enum → allowed-values error", () => {
	withFixture("bad-enum.yaml", (d) => throwsWith(() => loadThemeConfig(d), /features\.comment\.provider: must be equal to one of the allowed values/));
});

t("T06 empty title → type error (not silent null)", () => {
	withFixture("bad-empty-value.yaml", (d) => throwsWith(() => loadThemeConfig(d), /site\.title: must be string/));
});

t("T07 link item without url → required error inside array item", () => {
	withFixture("bad-item.yaml", (d) => throwsWith(() => loadThemeConfig(d), /links/));
});

t("T08 nav.items array replaced wholesale", () => {
	withFixture("valid.yaml", (d) => {
		const { effective } = loadThemeConfig(d);
		eq(effective.nav.items, [{ preset: "home" }, { name: "留言板", url: "/guestbook/" }]);
	});
});

t("T09 partial site.title keeps lang/timeZone defaults", () => {
	withFixture("valid.yaml", (d) => {
		const { effective } = loadThemeConfig(d);
		eq(effective.site, { title: "我的博客", lang: "zh-CN", timeZone: "Asia/Shanghai" });
		ok(effective.features.comment.provider === "giscus", "nested provider merged");
	});
});

t("T10 validateEffective rejects incomplete merged object (required kept)", () => {
	const broken = structuredClone(defaults);
	delete broken.site.title;
	const msg = validateEffective(broken);
	ok(msg, "expected error string");
	ok(/site.*missing required 'title'/.test(msg), `message must name site.title: ${msg}`);
});

t("T11 loader does not modify user file (hash stable)", () => {
	withFixture("valid.yaml", (d) => {
		const f = join(d, "suntory.yaml");
		const before = createHash("sha256").update(readFileSync(f)).digest("hex");
		loadThemeConfig(d);
		const after = createHash("sha256").update(readFileSync(f)).digest("hex");
		eq(before, after, "user file hash changed");
	});
});

t("T12 client module excludes credentials and internal keys", () => {
	withFixture("valid.yaml", (d) => {
		const { effective, client } = loadThemeConfig(d);
		ok(effective.features.comment.accessToken, "server keeps token");
		eq(client.features.comment, { enable: true });
		ok(!JSON.stringify(client).includes("SUPERSECRET_ALPHA_42"), "client leaks accessToken");
		ok(!("demoPage" in client.features), "client exposes internal demoPage");
		ok(!("provider" in client.features.comment), "client exposes provider (non-whitelisted)");
	});
});

t("T12b features.demoPage:false is a real internal switch (route suppressed)", () => {
	// effective-side assertion: loader applies the override; the injected-route
	// decision lives in the integration hook (index.mjs astro:config:setup).
	withFixture("valid.yaml", (d) => {
		const { effective } = loadThemeConfig(d);
		eq(effective.features.demoPage, false, "demoPage override not merged");
	});
});

t("T13 overlay schema: description/enum/deprecated derived; map required stripped, entity required kept", () => {
	const o = JSON.stringify(overlaySchema);
	ok(o.includes('"description"'), "description not derived");
	ok(o.includes('"enum"'), "enum not derived");
	ok(o.includes('"deprecated"'), "@deprecated not derived");
	ok(!overlaySchema.properties.site.required, "overlay still requires map keys");
	ok(o.includes('"required":["label","url"]'), "entity required fields were stripped");
});

t("T14 effective schema keeps map-level required", () => {
	ok(effectiveSchema.properties.site.required?.includes("title"), "effective site.title not required");
});

t("T15 YAML alias → rejected", () => {
	throwsWith(() => parseYamlSafe(readFileSync(join(FIX, "yaml-alias.yaml"), "utf8"), "a"), /alias/i);
});

t("T16 YAML merge key << → rejected", () => {
	throwsWith(() => parseYamlSafe(readFileSync(join(FIX, "yaml-mergekey.yaml"), "utf8"), "a"), /<<|alias/i);
});

t("T17 YAML custom tag → rejected", () => {
	throwsWith(() => parseYamlSafe(readFileSync(join(FIX, "yaml-tag.yaml"), "utf8"), "a"), /tag/i);
});

t("T18 multi-document → rejected", () => {
	throwsWith(() => parseYamlSafe(readFileSync(join(FIX, "yaml-multidoc.yaml"), "utf8"), "a"), /multi-document/);
});

t("T19 duplicate key → rejected", () => {
	throwsWith(() => parseYamlSafe(readFileSync(join(FIX, "yaml-dupkey.yaml"), "utf8"), "a"), /duplicate key|Map keys must be unique/i);
});

t("T20 tab indentation → parse error", () => {
	throwsWith(() => parseYamlSafe(readFileSync(join(FIX, "yaml-tabs.yaml"), "utf8"), "a"), /tab|indent/i);
});

t("T21 top-level sequence → mapping required", () => {
	withFixture("yaml-seq-top.yaml", (d) => throwsWith(() => loadThemeConfig(d), /top level must be a mapping/));
});

t("T22 error path names paths, not secret values", () => {
	withFixture(null, (d) => {
		writeFileSync(join(d, "suntory.yaml"), "features:\n  comment:\n    accessToken: \"SUPERSECRET_ALPHA_42\"\nsite:\n  ttle: x\n");
		const msg = throwsWith(() => loadThemeConfig(d), /unknown key 'ttle'/);
		ok(!msg.includes("SUPERSECRET_ALPHA_42"), "error message echoed the secret value");
	});
});

t("T23 pickWhitelisted copies only listed paths", () => {
	eq(pickWhitelisted({ a: { b: 1, c: 2 }, d: 3 }, ["a.b"]), { a: { b: 1 } });
});

for (const d of cleanup) rmSync(d, { recursive: true, force: true });
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
