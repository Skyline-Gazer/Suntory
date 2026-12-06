#!/usr/bin/env node
// Installed-package diagnostics CLI. Exit codes: 0 clean, 2 validation error, 64 bad args, 1 unexpected.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { ConfigError, loadSiteConfig } from "../src/config.js";
import { assertContentTree } from "../src/content-tree.js";

// OUT-0439: the validator needs the Astro-derived content schema. `astro sync` writes it;
// validating without it would silently accept untyped content, so fail with an actionable hint.
const GENERATED_SCHEMA = ".astro/content.d.ts";

const USAGE = `Usage: suntory-theme validate [--root DIR] [--config FILE] [--json]
       suntory-theme --version`;

function version() {
  return JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
}

function parse(argv) {
  const options = { root: process.cwd(), configFile: "suntory.config.yaml", json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") options.json = true;
    else if (arg === "--root") options.root = argv[++index];
    else if (arg === "--config") options.configFile = argv[++index];
    else if (arg === "--help" || arg === "-h") options.help = true;
    else {
      const error = new Error(`[CLI_UNKNOWN_ARG] arg=${arg} expected=--root|--config|--json fix=see --help`);
      error.exitCode = 64;
      throw error;
    }
  }
  if (!options.root || !options.configFile) {
    const error = new Error("[CLI_MISSING_VALUE] arg=--root|--config fix=pass a value");
    error.exitCode = 64;
    throw error;
  }
  return options;
}

const argv = process.argv.slice(2);
if (argv[0] === "--version" || argv[0] === "-v") {
  console.log(version());
  process.exit(0);
}
if (argv[0] === "--help" || argv[0] === "-h") {
  console.log(USAGE);
  process.exit(0);
}
if (argv[0] !== "validate" && argv[0] !== "check") {
  console.error(`[CLI_UNKNOWN_COMMAND] command=${argv[0] ?? "(none)"} expected=validate|check fix=run suntory-theme --help`);
  process.exit(64);
}

try {
  const options = parse(argv.slice(1));
  if (options.help) {
    console.log(USAGE);
    process.exit(0);
  }
  if (!existsSync(path.resolve(options.root, GENERATED_SCHEMA))) {
    throw new ConfigError("CONFIG_SCHEMA_MISSING", {
      file: GENERATED_SCHEMA,
      path: "(generated schema)",
      expected: "generated content schema",
      receivedType: "absent",
      fix: "run astro sync",
    });
  }
  const config = loadSiteConfig({ root: options.root, configFile: options.configFile, env: process.env });
  const result = assertContentTree({ root: options.root, config });
  const warnings = [...(config.deprecations ?? []), ...result.warnings];
  for (const deprecation of config.deprecations ?? []) console.error(deprecation);
  if (options.json) console.log(JSON.stringify({ ok: true, files: result.files, ids: result.ids, warnings }));
  else console.log(`ok: ${result.files} files, ${result.ids} ids${warnings.length ? `, ${warnings.length} warnings` : ""}`);
  process.exit(0);
} catch (error) {
  const exitCode = error.exitCode ?? (error instanceof ConfigError || error.diagnostics ? 2 : 1);
  if (process.argv.includes("--json")) console.log(JSON.stringify({ ok: false, exitCode, message: error.message }));
  else console.error(error.message);
  process.exit(exitCode);
}
