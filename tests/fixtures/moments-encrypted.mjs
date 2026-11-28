import { rmSync, writeFileSync } from "node:fs";
import { appendFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { registerCrashCleanup } from "./crash-cleanup.mjs";

// Created only by this spec and removed afterwards; never ship demo content.
const file = new URL(
	"../../src/content/moments/zz-encrypted-probe.md",
	import.meta.url,
);
let owned = false;
let unregister;

function removeSync() {
	if (!owned) return;
	unregister?.();
	unregister = undefined;
	owned = false;
	rmSync(fileURLToPath(file), { force: true });
}

export async function createEncryptedMoment() {
	const frontmatter = [
		"---",
		"published: 2026-11-12T10:00:00+08:00",
		"location: Probe location",
		"mood: material-symbols:lock-outline-rounded",
		"tags:",
		"  - probe-public",
		"  - probe-daily",
		"images:",
		"  - src: /images/moments/girls-roll/roll-1.webp",
		"    alt: Probe photo one",
		"  - src: /images/moments/girls-roll/roll-2.webp",
		"    alt: Probe photo two",
		"encrypted: true",
		'password: "shirone-probe"',
		'passwordHint: "Encrypted moment probe"',
		"---",
		"",
		"Encrypted probe body with a **bold** phrase.",
		"",
		"Second protected paragraph.",
		"",
	].join("\n");
	try {
		// `wx` fails instead of overwriting a file the developer put there.
		writeFileSync(fileURLToPath(file), frontmatter, { flag: "wx" });
	} catch (error) {
		if (/** @type {NodeJS.ErrnoException} */ (error).code === "EEXIST") {
			throw new Error(
				`Residual encrypted-moment probe exists; delete it before rerunning: ${fileURLToPath(file)}`,
				{ cause: error },
			);
		}
		throw error;
	}
	owned = true;
	// Crash guard: a mid-run abort must not leave probe content in src/.
	unregister = registerCrashCleanup(removeSync);
}

// Changes the file without changing what it renders, so the dev server syncs
// the entry again.
export async function touchEncryptedMoment() {
	if (owned) await appendFile(file, "\n");
}

export async function removeEncryptedMoment() {
	removeSync();
}
