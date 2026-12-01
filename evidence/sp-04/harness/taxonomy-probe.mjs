#!/usr/bin/env node
// SP-04 taxonomy registry probe. Reports each configured term exactly as the
// candidate C1 loads it: per-locale slug and label maps, and which locales carry
// a value. Read-only; uses the candidate's own loadSiteConfig.
//
// Usage: node taxonomy-probe.mjs --pkg DIR --root CONSUMER --out JSON
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const PKG = path.resolve(opt("--pkg"));
const ROOT = path.resolve(opt("--root"));
const OUT = path.resolve(opt("--out"));

const { loadSiteConfig } = await import(pathToFileURL(path.join(PKG, "src/config.js")).href);
const config = loadSiteConfig({ root: ROOT, configFile: "suntory.config.yaml", env: process.env });

const records = Object.entries(config.taxonomies.tags).map(([term, value]) => ({
  term,
  slug: value.slug,
  labels: value.label,
  // The fixture registry's per-locale membership is carried by the labels.
  locales: Object.keys(value.label),
  slug_locales: Object.keys(value.slug),
}));
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ probe: "taxonomy", locales: config.locales, records }, null, 2) + "\n");
console.log(JSON.stringify({ terms: records.length, out: OUT }, null, 2));
