#!/usr/bin/env node
// Candidate diagnostics CLI. Exit codes: 0 clean, 1 unexpected, 2 validation errors, 64 bad args.
// Scope: content-tree checks only (duplicate/reserved/legacy/symlink/unreadable).
// Full frontmatter schema validation remains Astro's build/sync diagnostic.
import { assertContentTree } from "../src/content-tree.js";
import { VERSION } from "../src/config.js";

const USAGE = `Usage: suntory-theme validate [--root DIR] [--locales en,ja] [--default-locale en] [--json]
       suntory-theme --version`;

function parse(argv) {
  const options = { root: process.cwd(), locales: ["en"], defaultLocale: "en", json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") options.json = true;
    else if (arg === "--root") options.root = argv[++index];
    else if (arg === "--locales") options.locales = String(argv[++index] ?? "").split(",").filter(Boolean);
    else if (arg === "--default-locale") options.defaultLocale = argv[++index];
    else if (arg === "--help" || arg === "-h") options.help = true;
    else {
      const error = new Error(`[CLI_UNKNOWN_ARG] arg=${arg} expected=--root|--locales|--default-locale|--json fix=see --help`);
      error.exitCode = 64;
      throw error;
    }
  }
  if (!options.root) {
    const error = new Error("[CLI_MISSING_VALUE] arg=--root fix=pass a directory");
    error.exitCode = 64;
    throw error;
  }
  if (options.locales.length === 0) {
    const error = new Error("[CLI_MISSING_VALUE] arg=--locales fix=pass comma-separated tags");
    error.exitCode = 64;
    throw error;
  }
  return options;
}

const argv = process.argv.slice(2);
if (argv[0] === "--version" || argv[0] === "-v") {
  console.log(VERSION);
  process.exit(0);
}
if (argv[0] === "--help" || argv[0] === "-h") {
  console.log(USAGE);
  process.exit(0);
}
if (argv[0] !== "validate") {
  console.error(`[CLI_UNKNOWN_COMMAND] command=${argv[0] ?? "(none)"} expected=validate fix=run suntory-theme --help`);
  process.exit(64);
}

try {
  const options = parse(argv.slice(1));
  if (options.help) {
    console.log(USAGE);
    process.exit(0);
  }
  const result = assertContentTree({
    root: options.root,
    locales: options.locales,
    defaultLocale: options.defaultLocale,
  });
  if (options.json) console.log(JSON.stringify({ ok: true, ...result }));
  else console.log(`ok: ${result.files} files, ${result.ids} ids`);
  process.exit(0);
} catch (error) {
  const exitCode = error.exitCode ?? (String(error.message).match(/\[(?:CONTENT|LEGACY)_/u) ? 2 : 1);
  if (process.argv.includes("--json")) console.log(JSON.stringify({ ok: false, exitCode, message: error.message }));
  else console.error(error.message);
  process.exit(exitCode);
}
