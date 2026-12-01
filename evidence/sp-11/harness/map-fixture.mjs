#!/usr/bin/env node
// SP-11 fixture -> candidate-C1 adapter (adapted from the SP-07 adapter;
//
// Q-FIXTURE fixes the *fixture input dialect* only; its spec states that field
// spellings are placeholders which downstream candidate construction must map to
// the candidate's SPEC. This adapter performs exactly that mapping and records
// every decision, never rewriting the frozen fixture and never resolving a
// semantic gap silently.
//
//   fixture dialect (suntory.yaml, content/data/taxonomies.yaml, frontmatter keys)
//     -> C1 SPEC (suntory.config.yaml, taxonomies.tags, declaredId/image)
//
// Taxonomy rule (ICR-OD-06 option (a): optional registry + implicit fallback):
//   a frontmatter tag is a term reference. It resolves to a registered term when
//   it equals a term id or a term slug; otherwise it is an *implicit* free term.
//   C1 models no implicit fallback, so an implicit tag is left verbatim and is
//   reported as IMPLICIT/UNMAPPED -- it is never silently registered, because
//   registering it would erase binding outcome OUT-0347 (FX-TAX-FREE).
//
// Usage: node map-fixture.mjs --fixture DIR --consumer DIR --report TSV
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";

const args = process.argv.slice(2);
function opt(name) {
  const i = args.indexOf(name);
  if (i === -1 || i + 1 >= args.length) throw new Error(`missing ${name}`);
  return args[i + 1];
}
const FIXTURE = path.resolve(opt("--fixture"));
const CONSUMER = path.resolve(opt("--consumer"));
const REPORT = path.resolve(opt("--report"));

function loadYaml() {
  const bases = [
    path.join(CONSUMER, "node_modules", "suntory-theme", "package.json"),
    path.join(CONSUMER, "package.json"),
  ];
  for (const base of bases) {
    try { return createRequire(fs.realpathSync(base))("yaml"); } catch { /* next */ }
  }
  throw new Error("yaml module unavailable; run after the candidate install");
}
const YAML = loadYaml();

const rows = [];
function rec(fixtureKey, disposition, target, note) {
  rows.push([fixtureKey, disposition, target, note]);
}
const sha = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

const fixtureJson = JSON.parse(fs.readFileSync(path.join(FIXTURE, "fixture.json"), "utf8"));
const rawYaml = fs.readFileSync(path.join(FIXTURE, "suntory.yaml"), "utf8");
const raw = YAML.parse(rawYaml);
if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
  throw new Error("fixture suntory.yaml is not a mapping");
}

// --- configuration mapping -------------------------------------------------
const ALLOWED_TOP = new Set(["site", "content", "features", "devPrivatePreview", "comments", "analytics", "vndb", "removed"]);
for (const key of Object.keys(raw)) {
  if (!ALLOWED_TOP.has(key)) throw new Error(`unhandled fixture config key: ${key}`);
}
const site = raw.site ?? {};
const contentCfg = raw.content ?? {};
const title = site.title;
const timeZone = site.timezone ?? "UTC";
const defaultLocale = site.defaultLocale ?? fixtureJson.default_locale;
const supported = site.locales ?? fixtureJson.locales;
const base = site.base ?? fixtureJson.base ?? "/";
const contentRootRel = contentCfg.root ?? "content";
if (!title) throw new Error("fixture config has no site.title");
if (!Array.isArray(supported) || supported.length === 0) throw new Error("fixture config has no locales");
if (!supported.includes(defaultLocale)) throw new Error("default locale not in locales");

rec("site.title", "MAPPED", "site.title", title);
rec("site.timezone", "MAPPED", "site.timeZone", timeZone);
rec("site.defaultLocale", "MAPPED", "locales.default", defaultLocale);
rec("site.locales", "MAPPED", "locales.supported", supported.join(","));
rec("site.base", "MAPPED", "astro.config.mjs base", base);
rec("content.root", "MAPPED", "content.root", contentRootRel);
rec("build_instant", "MAPPED", "build.instant", fixtureJson.build_instant ?? "(absent)");
if (fixtureJson.build_instant) rec("fixture.json:build_instant", "MAPPED", "build.instant", fixtureJson.build_instant);
for (const key of ["features", "removed", "devPrivatePreview", "comments", "analytics", "vndb"]) {
  if (raw[key] !== undefined) rec(key, "UNMAPPED", "-", "candidate C1 models no such feature surface; absence assertions apply to this key");
}

// --- taxonomy registry mapping --------------------------------------------
const taxonomies = { tags: {} };
const registry = {}; // termId -> { slug, labels }
const slugIndex = new Map(); // slug -> [termId...]
const taxonomyPath = path.join(FIXTURE, contentRootRel, "data", "taxonomies.yaml");
if (fs.existsSync(taxonomyPath)) {
  const doc = YAML.parse(fs.readFileSync(taxonomyPath, "utf8")) ?? {};
  const terms = doc.terms ?? {};
  for (const [termId, term] of Object.entries(terms)) {
    const slug = {};
    const label = {};
    // ICR-OD-06(a): the term slug is shared across locales, so it applies to
    // every supported locale; labels exist only where the registry declares them.
    for (const locale of supported) slug[locale] = term.slug;
    for (const [locale, labelText] of Object.entries(term.labels ?? {})) {
      if (!supported.includes(locale)) {
        rec(`content/data/taxonomies.yaml#${termId}.labels.${locale}`, "UNMAPPED", "-", "locale not declared by site; C1 rejects undeclared term locales");
        continue;
      }
      label[locale] = labelText;
    }
    registry[termId] = { slug: term.slug, labels: term.labels ?? {}, locales: Object.keys(label) };
    taxonomies.tags[termId] = { slug, label };
    if (!slugIndex.has(term.slug)) slugIndex.set(term.slug, []);
    slugIndex.get(term.slug).push(termId);
    rec(`content/data/taxonomies.yaml#${termId}`, "MAPPED", `taxonomies.tags.${termId}`, `slug=${term.slug} shared across ${supported.join(",")}; labels=${Object.keys(label).join(",") || "(none)"}`);
  }
  // A shared slug across two terms is exactly the FX-TAX-COLLISION input; record
  // it, never resolve it. C1 has no registry-level uniqueness check.
  for (const [slug, ids] of slugIndex) {
    if (ids.length > 1) rec(`taxonomy slug collision "${slug}"`, "UNRESOLVED", "-", `terms=${ids.join(",")}; C1 does not validate registry slug uniqueness`);
  }
} else {
  rec("content/data/taxonomies.yaml", "ABSENT", "-", "fixture declares no taxonomy registry");
}

// Resolve one fixture tag to a C1 term id, or leave it implicit.
function resolveTag(tag) {
  if (Object.hasOwn(registry, tag)) return { id: tag, kind: "registered-id" };
  const bySlug = slugIndex.get(tag) ?? [];
  if (bySlug.length === 1) return { id: bySlug[0], kind: "registered-slug" };
  if (bySlug.length > 1) return { id: bySlug[0], kind: `registered-slug-ambiguous(${bySlug.join(",")})` };
  return { id: tag, kind: "implicit" };
}

// --- content layout mapping -----------------------------------------------
const srcContent = path.join(FIXTURE, contentRootRel);
const dstContent = path.join(CONSUMER, "content");
fs.rmSync(dstContent, { recursive: true, force: true });
fs.mkdirSync(dstContent, { recursive: true });

function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const s = path.join(from, entry.name);
    const d = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(s, d);
    else if (entry.isFile()) fs.copyFileSync(s, d);
    else throw new Error(`unsupported fixture entry: ${s}`);
  }
}

const simplePosts = path.join(srcContent, "posts");
let layout;
if (fs.existsSync(simplePosts)) {
  layout = "simple";
  copyTree(srcContent, dstContent);
  rec("content layout", "MAPPED", "content/", "fixture content/posts -> C1 content/posts");
} else {
  layout = "locale-major";
  for (const entry of fs.readdirSync(srcContent, { withFileTypes: true })) {
    if (entry.isDirectory() && supported.includes(entry.name)) {
      const locDir = path.join(srcContent, entry.name);
      const posts = path.join(locDir, "posts");
      if (fs.existsSync(posts)) {
        const target = entry.name === defaultLocale ? path.join(dstContent, "posts") : path.join(dstContent, "posts", entry.name);
        copyTree(posts, target);
        rec(`content/${entry.name}/posts`, "MAPPED", path.relative(CONSUMER, target) + "/", `locale ${entry.name} posts`);
      }
      for (const sub of fs.readdirSync(locDir, { withFileTypes: true })) {
        if (!sub.isDirectory() || sub.name === "posts") continue;
        copyTree(path.join(locDir, sub.name), path.join(dstContent, sub.name));
        rec(`content/${entry.name}/${sub.name}`, "MAPPED", `content/${sub.name}/`, "copied unchanged");
      }
    } else if (entry.isDirectory()) {
      copyTree(path.join(srcContent, entry.name), path.join(dstContent, entry.name));
      rec(`content/${entry.name}`, "MAPPED", `content/${entry.name}/`, "copied unchanged");
    } else {
      throw new Error(`unsupported fixture content entry: ${entry.name}`);
    }
  }
}
rec("content layout", "MAPPED", layout === "simple" ? "content/posts" : "content/posts/<locale>", layout === "simple" ? "fixture posts root maps 1:1" : "fixture locale-major tree maps to C1 locale-suffix posts tree");
fs.mkdirSync(path.join(dstContent, "pages"), { recursive: true });
rec("content/pages", "CREATED", "content/pages", "C1 pages collection root must exist; fixture declares no standalone pages");

// --- user-owned public/src assets ----------------------------------------
for (const dir of ["public", "src"]) {
  const from = path.join(FIXTURE, dir);
  if (!fs.existsSync(from)) continue;
  fs.mkdirSync(path.join(CONSUMER, dir), { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const s = path.join(from, entry.name);
    const d = path.join(CONSUMER, dir, entry.name);
    // Idempotent: a repeated mapping must reproduce the same consumer tree.
    fs.rmSync(d, { recursive: true, force: true });
    if (entry.isDirectory()) copyTree(s, d);
    else fs.copyFileSync(s, d);
    rec(`${dir}/${entry.name}`, "MAPPED", `${dir}/${entry.name}`, "user-owned file copied unchanged");
  }
}
for (const dir of ["package.json", "pnpm-lock.yaml", "package-lock.json"]) {
  if (fs.existsSync(path.join(FIXTURE, dir))) {
    rec(dir, "DROPPED", "-", "fixture pins a historical candidate (poc.1..poc.4 are forbidden); SP-11 installs frozen C1 instead");
  }
}

// --- frontmatter key mapping ----------------------------------------------
const POST_MAP = new Map([["id", "declaredId"], ["cover", "image"]]);
// C1 has no alias/redirect surface: alias is dropped and the old route is simply
// absent (404). AUTH-ICR-IDENTITY-rename_slug makes the alias stub optional.
const POST_DROP = new Set(["category", "alias"]);
const PAGE_MAP = new Map([["id", "declaredId"]]);
const PAGE_DROP = new Set(["category", "cover", "alias", "published", "tags", "draft", "private", "unlisted", "expiresAt", "translationKey"]);
// Legacy protected/encrypted keys are passed through unchanged: they are data the
// candidate must reject at build time (LEGACY_ENCRYPTED_FAIL_CLOSED), not harness
// input to normalize. Mapping them away would erase the fail-closed assertion.
const LEGACY_KEYS = ["encrypted", "password", "passwordHint", "cipher", "legacyGuid"];
const POST_KEYS = new Set(["title", "published", "updated", "expiresAt", "draft", "private", "unlisted", "noindex", "declaredId", "slug", "translationKey", "tags", "description", "image", ...LEGACY_KEYS]);
const PAGE_KEYS = new Set(["title", "description", "updated", "slug", "declaredId", "noindex"]);

function isPageFile(abs) {
  const rel = path.relative(dstContent, abs).replaceAll("\\", "/");
  return rel === "pages" || rel.startsWith("pages/");
}

const mappedInventory = [];
function walk(dst) {
  for (const entry of fs.readdirSync(dst, { withFileTypes: true })) {
    const abs = path.join(dst, entry.name);
    if (entry.isDirectory()) { walk(abs); continue; }
    if (!/\.(md|mdx|markdown)$/i.test(entry.name)) continue;
    const page = isPageFile(abs);
    const map = page ? PAGE_MAP : POST_MAP;
    const drop = page ? PAGE_DROP : POST_DROP;
    const keys = page ? PAGE_KEYS : POST_KEYS;
    const text = fs.readFileSync(abs, "utf8");
    const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
    if (!match) throw new Error(`no frontmatter in ${abs}`);
    const seen = [];
    const lines = match[1].split(/\r?\n/).map((line) => {
      const m = /^([A-Za-z_][A-Za-z0-9_]*):(.*)$/.exec(line);
      if (!m) return line;
      const key = m[1];
      seen.push(key);
      const value = m[2].trim();
      if (drop.has(key)) {
        rec(`${page ? "pages" : "posts"} frontmatter ${key}`, "DROPPED", "-", "candidate C1 schema has no such field");
        return null;
      }
      if (key === "cover" && /^["']?\//.test(value)) {
        // A fixture cover is a site-owned public path (public/img/...). C1's
        // `image` field is an Astro content-collection image resolved relative to
        // the entry, so a public absolute path is not representable. Record the
        // gap instead of inventing an asset relocation.
        rec(`${page ? "pages" : "posts"} frontmatter cover`, "UNMAPPED", "-", `public path ${value} has no C1 content-relative image equivalent; key dropped`);
        return null;
      }
      if (map.has(key)) {
        const target = map.get(key);
        rec(`${page ? "pages" : "posts"} frontmatter ${key}`, "MAPPED", target, "key rename");
        return `${target}:${m[2]}`;
      }
      if (["published", "updated", "expiresAt"].includes(key) && value !== "" && !/^["']/.test(value)) {
        rec(`${page ? "pages" : "posts"} frontmatter ${key}`, "MAPPED", key, "unquoted YAML timestamp quoted: C1 schema requires a string");
        return `${key}: "${value}"`;
      }
      if (LEGACY_KEYS.includes(key)) {
        rec(`${page ? "pages" : "posts"} frontmatter ${key}`, "PASSTHROUGH", key, "legacy protected/encrypted marker passed through so the candidate fails closed itself");
        return line;
      }
      if (!keys.has(key)) {
        rec(`${page ? "pages" : "posts"} frontmatter ${key}`, "PASSTHROUGH", key, "key outside the mapped dialect; passed through so the candidate schema decides (unknown-key fixtures are diagnostic inputs)");
        return line;
      }
      return line;
    }).filter((line) => line !== null);
    if (!page && !seen.includes("published")) throw new Error(`post without published: ${abs}`);
    const rewritten = `---\n${lines.join("\n")}\n---${text.slice(match[0].length)}`;
    fs.writeFileSync(abs, rewritten);
    mappedInventory.push([path.relative(CONSUMER, abs), sha(Buffer.from(rewritten))]);
  }
}
walk(dstContent);

// --- resolve frontmatter tags to C1 term ids ------------------------------
function resolveTagsInFile(abs) {
  const text = fs.readFileSync(abs, "utf8");
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) return;
  const fm = YAML.parse(match[1]) ?? {};
  if (!Array.isArray(fm.tags)) return;
  const resolved = fm.tags.map((tag) => {
    const r = resolveTag(String(tag));
    rec(`posts frontmatter tags entry "${tag}"`, r.kind === "implicit" ? "IMPLICIT" : "MAPPED", r.id,
      r.kind === "implicit"
        ? "unregistered free tag: ICR-OD-06(a) requires an implicit term; C1 has no implicit fallback and rejects it"
        : `tag resolves to registered term via ${r.kind}`);
    return r.id;
  });
  // Rewrite the tags block in place, preserving everything else.
  const lines = match[1].split(/\r?\n/);
  const out = [];
  let inTags = false;
  for (const line of lines) {
    if (/^tags:\s*$/.test(line)) { inTags = true; out.push(line); continue; }
    if (inTags && /^\s*-\s+/.test(line)) continue; // drop original entries
    if (inTags) inTags = false;
    out.push(line);
  }
  // Re-insert resolved entries immediately after the tags: line.
  const final = [];
  for (const line of out) {
    final.push(line);
    if (/^tags:\s*$/.test(line)) for (const id of resolved) final.push(`  - ${JSON.stringify(id)}`);
  }
  const rewritten = `---\n${final.join("\n")}\n---${text.slice(match[0].length)}`;
  fs.writeFileSync(abs, rewritten);
}
(function walkTags(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walkTags(abs);
    else if (/\.(md|mdx|markdown)$/i.test(entry.name) && !isPageFile(abs)) resolveTagsInFile(abs);
  }
})(dstContent);
// Re-hash after tag resolution so the mapping inventory reflects the consumer tree.
mappedInventory.length = 0;
(function rehash(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) rehash(abs);
    else if (/\.(md|mdx|markdown)$/i.test(entry.name)) mappedInventory.push([path.relative(CONSUMER, abs), sha(fs.readFileSync(abs))]);
  }
})(dstContent);

// --- emit C1 configuration ------------------------------------------------
const config = {
  site: { title, description: "", timeZone },
  locales: { default: defaultLocale, supported },
  content: { root: "content", posts: "content/posts", pages: "content/pages" },
  taxonomies,
  build: fixtureJson.build_instant ? { instant: fixtureJson.build_instant } : {},
};
const configPath = path.join(CONSUMER, "suntory.config.yaml");
fs.writeFileSync(configPath, YAML.stringify(config));

// --- reports ---------------------------------------------------------------
fs.mkdirSync(path.dirname(REPORT), { recursive: true });
const header = "fixture_key\tdisposition\ttarget\tnote\n";
const seenRow = new Set();
const uniqueRows = rows.filter((r) => {
  const key = r.join("\t");
  if (seenRow.has(key)) return false;
  seenRow.add(key);
  return true;
});
fs.writeFileSync(REPORT, header + uniqueRows.map((r) => r.join("\t")).join("\n") + "\n");
fs.writeFileSync(REPORT.replace(/\.tsv$/, "-mapped-files.tsv"), "path\tsha256\n" + mappedInventory.sort((a, b) => a[0].localeCompare(b[0])).map((r) => r.join("\t")).join("\n") + "\n");

console.log(JSON.stringify({ fixture: fixtureJson.fixture_id, layout, mapped_files: mappedInventory.length, config: configPath, base }, null, 2));
