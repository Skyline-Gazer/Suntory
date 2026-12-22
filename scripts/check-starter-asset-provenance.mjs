// Issue #8 — starter distribution ships no unledgered binary assets.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const starterRoot = join(root, "starter");
const ledgerPath = join(root, "docs/asset-provenance.md");
const starterSection =
	/### Starter distribution\n\n([\s\S]*?)(?=\n### |\n## |$)/m.exec(
		readFileSync(ledgerPath, "utf8"),
	);
const allowedText = starterSection?.[1] ?? "";
const allowedDigests = new Map();
for (const line of allowedText.split(/\r?\n/)) {
	const match =
		/^\| `starter\/([^`]+)` \| `([a-f0-9]{64})` \| ([\w.-]+) \|/.exec(line);
	if (match)
		allowedDigests.set(match[1], { digest: match[2], status: match[3] });
}

const errors = [];
const binaryExtensions = new Set([
	".avif",
	".gif",
	".ico",
	".jpeg",
	".jpg",
	".mp3",
	".mp4",
	".png",
	".svg",
	".webp",
	".woff",
	".woff2",
]);

function walk(dir) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const full = join(dir, entry.name);
		if (entry.isDirectory()) {
			walk(full);
			continue;
		}
		if (!entry.isFile()) continue;
		const rel = relative(starterRoot, full).replace(/\\/g, "/");
		const ext = rel.includes(".") ? rel.slice(rel.lastIndexOf(".")) : "";
		if (!binaryExtensions.has(ext.toLowerCase())) continue;
		const record = allowedDigests.get(rel);
		if (!record) {
			errors.push(`starter asset without provenance: starter/${rel}`);
			continue;
		}
		const digest = createHash("sha256")
			.update(readFileSync(full))
			.digest("hex");
		if (digest !== record.digest) {
			errors.push(`starter provenance digest mismatch: starter/${rel}`);
		}
		if (record.status !== "placeholder" && record.status !== "CC0-1.0") {
			errors.push(`unverified starter asset status: starter/${rel}`);
		}
	}
}

if (!existsSync(starterRoot)) {
	console.error("missing starter/");
	process.exit(1);
}
walk(starterRoot);
for (const path of allowedDigests.keys()) {
	if (!existsSync(join(starterRoot, path))) {
		errors.push(`provenance entry has no starter asset: starter/${path}`);
	}
}
if (errors.length) {
	console.error(errors.join("\n"));
	process.exit(1);
}
console.log("CHECK_OK:starter_asset_provenance");
