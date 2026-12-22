#!/usr/bin/env node
import { createHash } from "node:crypto";
// Copy canonical safe-path into starter distribution (Issue #8 Option A).
import { copyFileSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const canonical = join(root, "src/lib/safe-path.canonical.mjs");
const targets = [join(root, "starter/scripts/lib/safe-path.mjs")];

const source = readFileSync(canonical);
for (const target of targets) {
	copyFileSync(canonical, target);
}
const digest = createHash("sha256").update(source).digest("hex");
console.log(
	`SYNC_OK:safe-path canonical_sha256=${digest} targets=${targets.length}`,
);
