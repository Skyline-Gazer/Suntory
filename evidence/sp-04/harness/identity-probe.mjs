#!/usr/bin/env node
// SP-04 identity probe. Computes the candidate C1 identity record for a content
// file using the candidate's OWN modules (generateId from src/collections.js and
// identityOf/pageIdentityOf from src/identity.js), so the observation is the
// candidate's behaviour and not a re-implementation.
//
// The probe reads files only. To probe a file move it is given a copy of the
// consumer tree under a different path; it never edits the frozen fixture.
//
// Usage: node identity-probe.mjs --pkg DIR --root CONSUMER --file REL [--file REL ...] --out JSON
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const all = (n) => { const out = []; for (let i = 0; i < args.length; i += 1) if (args[i] === n) out.push(args[i + 1]); return out; };
const PKG = path.resolve(opt("--pkg"));
const ROOT = path.resolve(opt("--root"));
const FILES = all("--file");
const OUT = path.resolve(opt("--out"));
if (!FILES.length) throw new Error("--file required");

const require = createRequire(path.join(PKG, "package.json"));
const YAML = require("yaml");
const mod = (rel) => import(pathToFileURL(path.join(PKG, rel)).href);
const { loadSiteConfig } = await mod("src/config.js");
const { makeGenerateId } = await mod("src/collections.js");
const { identityOf, pageIdentityOf } = await mod("src/identity.js");

const config = loadSiteConfig({ root: ROOT, configFile: "suntory.config.yaml", env: process.env });
const generateId = makeGenerateId({ locales: config.locales.supported, defaultLocale: config.locales.default });
const sha = (buf) => crypto.createHash("sha256").update(buf).digest("hex");

const records = [];
for (const rel of FILES) {
  const abs = path.resolve(ROOT, rel);
  const text = fs.readFileSync(abs, "utf8");
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) throw new Error(`no frontmatter in ${rel}`);
  const data = YAML.parse(match[1]) ?? {};
  const pagesRoot = path.resolve(ROOT, config.content.pages);
  const postsRoot = path.resolve(ROOT, config.content.posts);
  const isPage = abs.startsWith(pagesRoot + path.sep);
  const kind = isPage ? "pages" : "posts";
  const base = isPage ? pagesRoot : postsRoot;
  const entry = path.relative(base, abs).replaceAll("\\", "/");
  const id = generateId({ entry, data });
  const entryObj = { id, data, digest: sha(Buffer.from(text)) };
  const identity = isPage ? pageIdentityOf(entryObj, config) : identityOf(entryObj, config);
  records.push({ file: rel, kind, astro_entry: entry, id, ...identity });
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ probe: "identity", records }, null, 2) + "\n");
console.log(JSON.stringify({ records: records.length, out: OUT }, null, 2));
