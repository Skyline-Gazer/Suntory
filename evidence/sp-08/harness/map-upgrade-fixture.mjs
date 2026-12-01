#!/usr/bin/env node
// SP-08 fixture -> candidate-C1/C2 adapter for the SITE-UPGRADE fixture.
//
// Q-FIXTURE fixes only the *fixture input dialect*; field spellings are
// placeholders that downstream candidate construction must map to the
// candidate's SPEC. This adapter performs that mapping and never rewrites the
// frozen fixture.
//
// Two stages, because the `yaml` parser is supplied by the installed candidate:
//   scaffold  write package.json / astro.config.mjs / content.config.ts / tsconfig
//             and vendor the frozen C1 and C2 tarballs
//   map       (after install) parse the fixture dialect, copy user content/
//             public/src, rewrite frontmatter and emit suntory.config.yaml
//
// Usage:
//   node map-upgrade-fixture.mjs --stage scaffold --fixture DIR --consumer DIR \
//        --c1 TGZ --c2 TGZ --manager npm|pnpm
//   node map-upgrade-fixture.mjs --stage map --fixture DIR --consumer DIR --report TSV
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
const STAGE = opt("--stage");
const FIXTURE = path.resolve(opt("--fixture"));
const CONSUMER = path.resolve(opt("--consumer"));
const sha = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

// --- stage: scaffold -------------------------------------------------------
if (STAGE === "scaffold") {
  const C1 = path.resolve(opt("--c1"));
  const C2 = path.resolve(opt("--c2"));
  const MANAGER = opt("--manager");
  fs.rmSync(CONSUMER, { recursive: true, force: true });
  fs.mkdirSync(path.join(CONSUMER, "_vendor"), { recursive: true });
  fs.mkdirSync(path.join(CONSUMER, "src"), { recursive: true });
  fs.copyFileSync(C1, path.join(CONSUMER, "_vendor", "suntory-theme-0.0.0-poc.5.tgz"));
  fs.copyFileSync(C2, path.join(CONSUMER, "_vendor", "suntory-theme-0.0.0-poc.6.tgz"));

  fs.writeFileSync(path.join(CONSUMER, "package.json"), JSON.stringify({
    name: `sp08-upgrade-${MANAGER}`,
    private: true,
    type: "module",
    scripts: { build: "astro build", check: "astro check" },
    dependencies: {
      astro: "7.4.13",
      "suntory-theme": "file:./_vendor/suntory-theme-0.0.0-poc.5.tgz",
    },
    devDependencies: { "@astrojs/check": "0.9.12", typescript: "6.0.3" },
  }, null, 2) + "\n");

  fs.writeFileSync(path.join(CONSUMER, "astro.config.mjs"), `import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";

export default defineConfig({
  site: "https://poc.example.com",
  integrations: [suntoryTheme({ configFile: "suntory.config.yaml" })],
});
`);

  fs.writeFileSync(path.join(CONSUMER, "src", "content.config.ts"), `// Consumer-owned content collections; the theme supplies the factories.
import { defineCollection } from "astro:content";
import { pagesCollection, postsCollection } from "suntory-theme/collections";
import { loadSiteConfig } from "suntory-theme/config";

const site = loadSiteConfig();
const locales = site.locales.supported;
const defaultLocale = site.locales.default;

export const collections = {
  posts: defineCollection(postsCollection({ contentDir: site.content.posts, locales, defaultLocale })),
  pages: defineCollection(pagesCollection({ contentDir: site.content.pages, locales, defaultLocale })),
};
`);

  fs.writeFileSync(path.join(CONSUMER, "tsconfig.json"), `{
  "extends": "astro/tsconfigs/strict"
}
`);
  console.log(JSON.stringify({ stage: "scaffold", consumer: CONSUMER, manager: MANAGER }, null, 2));
  process.exit(0);
}

// --- stage: map ------------------------------------------------------------
if (STAGE !== "map") throw new Error(`unknown stage: ${STAGE}`);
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

const fixtureJson = JSON.parse(fs.readFileSync(path.join(FIXTURE, "fixture.json"), "utf8"));
const raw = YAML.parse(fs.readFileSync(path.join(FIXTURE, "suntory.yaml"), "utf8"));
if (raw === null || typeof raw !== "object" || Array.isArray(raw)) throw new Error("fixture suntory.yaml is not a mapping");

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
for (const key of ["features", "devPrivatePreview", "comments", "analytics", "vndb"]) {
  if (raw[key] !== undefined) rec(key, "UNMAPPED", "-", "candidate C1/C2 models no such feature surface");
}
if (raw.removed !== undefined) {
  rec("removed", "UNMAPPED_MAIN_SITE", "-",
    "the base upgrade site must build; the removed-key experiment feeds fixture.json removed_keys verbatim into a separate consumer config copy");
}
for (const dir of ["package.json", "pnpm-lock.yaml", "package-lock.json"]) {
  if (fs.existsSync(path.join(FIXTURE, dir))) {
    rec(dir, "DROPPED", "-", "fixture pins historical candidate poc.1 (forbidden); SP-08 installs frozen C1/C2 instead");
  }
}

// --- user content ---------------------------------------------------------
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
if (!fs.existsSync(simplePosts)) throw new Error("SITE-UPGRADE fixture has no content/posts");
copyTree(srcContent, dstContent);
rec("content layout", "MAPPED", "content/", "fixture content/posts -> candidate content/posts");

// --- user-owned public/src assets ----------------------------------------
for (const dir of ["public", "src"]) {
  const from = path.join(FIXTURE, dir);
  if (!fs.existsSync(from)) continue;
  fs.mkdirSync(path.join(CONSUMER, dir), { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const s = path.join(from, entry.name);
    const d = path.join(CONSUMER, dir, entry.name);
    if (fs.existsSync(d)) throw new Error(`fixture ${dir}/${entry.name} collides with consumer scaffolding`);
    if (entry.isDirectory()) copyTree(s, d);
    else fs.copyFileSync(s, d);
    rec(`${dir}/${entry.name}`, "MAPPED", `${dir}/${entry.name}`, "user-owned file copied unchanged");
  }
}

// --- frontmatter key mapping ---------------------------------------------
const POST_MAP = new Map([["id", "declaredId"], ["cover", "image"]]);
const POST_DROP = new Set(["category", "alias"]);
const POST_KEYS = new Set(["title", "published", "updated", "expiresAt", "draft", "private", "unlisted", "noindex", "declaredId", "slug", "translationKey", "tags", "description", "image"]);

const mappedInventory = [];
function walk(dst) {
  for (const entry of fs.readdirSync(dst, { withFileTypes: true })) {
    const abs = path.join(dst, entry.name);
    if (entry.isDirectory()) { walk(abs); continue; }
    if (!/\.(md|mdx|markdown)$/i.test(entry.name)) continue;
    const text = fs.readFileSync(abs, "utf8");
    const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
    if (!match) throw new Error(`no frontmatter in ${abs}`);
    const lines = match[1].split(/\r?\n/).map((line) => {
      const m = /^([A-Za-z_][A-Za-z0-9_]*):(.*)$/.exec(line);
      if (!m) return line;
      const key = m[1];
      const value = m[2].trim();
      if (POST_DROP.has(key)) {
        rec(`posts frontmatter ${key}`, "DROPPED", "-", "candidate C1/C2 schema has no such field");
        return null;
      }
      if (POST_MAP.has(key)) {
        const target = POST_MAP.get(key);
        rec(`posts frontmatter ${key}`, "MAPPED", target, "key rename");
        return `${target}:${m[2]}`;
      }
      if (["published", "updated", "expiresAt"].includes(key) && value !== "" && !/^["']/.test(value)) {
        rec(`posts frontmatter ${key}`, "MAPPED", key, "bare YAML timestamp quoted; candidate schema requires a string");
        return `${key}: "${value}"`;
      }
      if (!POST_KEYS.has(key)) throw new Error(`unmapped frontmatter key ${key} in ${abs}`);
      return line;
    }).filter((line) => line !== null);
    const rewritten = `---\n${lines.join("\n")}\n---${text.slice(match[0].length)}`;
    fs.writeFileSync(abs, rewritten);
    mappedInventory.push([path.relative(CONSUMER, abs), sha(Buffer.from(rewritten))]);
  }
}
walk(dstContent);

// --- emit candidate configuration ----------------------------------------
const config = {
  site: { title, description: "", timeZone },
  locales: { default: defaultLocale, supported },
  content: { root: "content", posts: "content/posts", pages: "content/pages" },
  taxonomies: { tags: {} },
  build: fixtureJson.build_instant ? { instant: fixtureJson.build_instant } : {},
};
fs.writeFileSync(path.join(CONSUMER, "suntory.config.yaml"), YAML.stringify(config));

fs.mkdirSync(path.dirname(REPORT), { recursive: true });
const header = "fixture_key\tdisposition\ttarget\tnote\n";
const seen = new Set();
const unique = rows.filter((r) => { const k = r.join("\t"); if (seen.has(k)) return false; seen.add(k); return true; });
fs.writeFileSync(REPORT, header + unique.map((r) => r.join("\t")).join("\n") + "\n");
fs.writeFileSync(REPORT.replace(/\.tsv$/, "-mapped-files.tsv"),
  "path\tsha256\n" + mappedInventory.sort((a, b) => a[0].localeCompare(b[0])).map((r) => r.join("\t")).join("\n") + "\n");

console.log(JSON.stringify({ fixture: fixtureJson.fixture_id, mapped_files: mappedInventory.length, config: path.join(CONSUMER, "suntory.config.yaml") }, null, 2));
