import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const ledger = readFileSync(join(root, "docs/asset-provenance.md"), "utf8");
const entries = new Map();
const pendingRemoval = new Set([
	"public/gallery/encrypted-test/urls.txt",
	"public/gallery/firefly-2026/1.avif",
	"public/gallery/firefly-2026/cover.avif",
	"public/gallery/firefly-2026/urls.txt",
	"public/assets/images/effects/sakura.png",
]);
const modes = [
	...ledger.matchAll(/^Asset audit mode: (pending-removal|strict)$/gm),
];
const mode = modes[0]?.[1];
const approved = new Set([
	"MIT",
	"BSD-3-Clause",
	"OFL-1.1",
	"CC0-1.0",
	"self-authored",
]);
const placeholderPath =
	/^src\/assets\/images\/(?:DesktopWallpaper\/d[1-6]|MobileWallpaper\/m[1-6]|avatar)\.avif$/;
const errors = [];
if (modes.length !== 1) errors.push("Expected one declared asset audit mode");
if (
	mode !== "strict" &&
	!existsSync(join(root, "public/assets/images/effects/sakura.png"))
) {
	errors.push("Switch the asset ledger to strict mode when Sakura is removed");
}

for (const line of ledger.split(/\r?\n/)) {
	const entry =
		/^\| `((?:public|src\/assets)\/[^\x60]+)` \| `([a-f0-9]{64})` \| ([\w.-]+) \| (.+) \|$/.exec(
			line,
		);
	if (!entry) continue;
	const [, path, digest, status, evidence] = entry;
	if (entries.has(path)) errors.push(`Duplicate provenance entry: ${path}`);
	entries.set(path, { digest, status, evidence });
}

function auditDirectory(directory) {
	for (const entry of readdirSync(join(root, directory), {
		withFileTypes: true,
	})) {
		const path = `${directory}/${entry.name}`;
		if (entry.isDirectory()) {
			auditDirectory(path);
			continue;
		}
		if (!entry.isFile()) {
			errors.push(`Unsupported asset file type: ${path}`);
			continue;
		}
		const record = entries.get(path);
		entries.delete(path);
		if (!record) {
			errors.push(`Missing provenance entry: ${path}`);
			continue;
		}
		const digest = createHash("sha256")
			.update(readFileSync(join(root, path)))
			.digest("hex");
		if (record.digest !== digest)
			errors.push(`Provenance digest mismatch: ${path}`);
		if (
			mode === "pending-removal" &&
			record.status === "pending-removal" &&
			pendingRemoval.has(path)
		) {
			console.log(`Pending removal: ${path}`);
		} else if (
			!(
				approved.has(record.status) ||
				(record.status === "local-solid-color" && placeholderPath.test(path))
			) ||
			!record.evidence.trim()
		) {
			errors.push(`Unverified provenance: ${path} (${record.status})`);
		}
	}
}

for (const directory of ["public", "src/assets"]) auditDirectory(directory);
for (const path of entries.keys())
	errors.push(`Provenance entry has no asset: ${path}`);
if (errors.length) {
	console.error(errors.join("\n"));
	process.exitCode = 1;
} else {
	console.log("Candidate asset provenance verified.");
}
