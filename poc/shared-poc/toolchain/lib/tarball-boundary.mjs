import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const THEME_WHITELIST = ["index.js", "index.d.ts", "src", "bin", "README.md"];

export function listTarballEntriesFromFile(tgzPath) {
  const listing = execFileSync("tar", ["-tzf", tgzPath], { encoding: "utf8" });
  return listing
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^package\//, ""));
}

export function toolchainOutsideThemeTarball(tgzPath) {
  const entries = listTarballEntriesFromFile(tgzPath);
  const hits = entries.filter((e) => e.includes("shared-poc/toolchain") || e.startsWith("toolchain/"));
  return { ok: hits.length === 0, hits, entryCount: entries.length };
}

export function verifyThemeWhitelist(tgzPath, whitelist = THEME_WHITELIST) {
  const entries = listTarballEntriesFromFile(tgzPath);
  const implicit = new Set(["package.json"]);
  const unexpected = entries.filter((e) => {
    if (implicit.has(e)) return false;
    return !whitelist.some((d) => e === d || e.startsWith(`${d}/`));
  });
  return { ok: unexpected.length === 0, unexpected, entries };
}

export function assertTarballPath(tgzPath) {
  if (!fs.existsSync(tgzPath)) return { ok: false, code: "MISSING_TGZ" };
  return { ok: true, path: path.resolve(tgzPath) };
}