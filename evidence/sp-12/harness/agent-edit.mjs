#!/usr/bin/env node
// Minimal deterministic agent-task edit on a consumer copy: set one dotted
// config key. Used only for the candidate agent-task probe (AGT-01/AGT-05).
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const args = process.argv.slice(2);
function opt(n) { const i = args.indexOf(n); if (i === -1) throw new Error(`missing ${n}`); return args[i + 1]; }
const consumer = path.resolve(opt("--consumer"));
const key = opt("--key");
const value = opt("--value");

const pkg = path.join(consumer, "node_modules", "suntory-theme", "package.json");
const YAML = createRequire(fs.realpathSync(pkg))("yaml");
const file = path.join(consumer, "suntory.config.yaml");
const doc = YAML.parse(fs.readFileSync(file, "utf8"));
const parts = key.split(".");
let cur = doc;
for (const p of parts.slice(0, -1)) { cur[p] ??= {}; cur = cur[p]; }
cur[parts[parts.length - 1]] = value;
fs.writeFileSync(file, YAML.stringify(doc));
console.log(`edited ${key}`);
