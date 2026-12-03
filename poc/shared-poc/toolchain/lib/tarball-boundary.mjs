import fs from "node:fs";
import path from "node:path";

/** Toolchain must stay outside suntory-theme npm `files` whitelist (negative control). */
export function toolchainOutsideThemeWhitelist(themePackageJson, toolchainRelPaths) {
  const declared = Array.isArray(themePackageJson.files) ? themePackageJson.files : [];
  const hits = [];
  for (const rel of toolchainRelPaths) {
    const covered = declared.some((d) => rel === d || rel.startsWith(`${d}/`) || rel.startsWith(d));
    if (covered) hits.push(rel);
  }
  return { ok: hits.length === 0, hits, declared };
}

export function listTarballEntries(listingText) {
  return listingText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => line.replace(/^package\//, ""));
}