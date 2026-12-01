// Direct negative mutation tests for the pinned evidence inventory. They operate on
// disposable copies and never modify committed evidence.
import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { validateEvidenceInventory } from "./inventory.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const EVIDENCE = dirname(HERE);

function copyEvidence() {
	const dir = mkdtempSync(join(tmpdir(), "qsp-inventory-"));
	cpSync(EVIDENCE, dir, { recursive: true });
	rmSync(join(dir, "verification"), { recursive: true, force: true });
	return dir;
}

function mutateSums(dir, fn) {
	const path = join(dir, "SHA256SUMS");
	writeFileSync(path, fn(readFileSync(path, "utf8")));
}

test("mutation: empty checksum manifest cannot qualify", () => {
	const dir = copyEvidence();
	try {
		writeFileSync(join(dir, "SHA256SUMS"), "");
		const r = validateEvidenceInventory(dir);
		assert.equal(r.checksums.ok, false);
		assert.equal(r.inventory.ok, false);
		assert.ok(r.checksums.requiredMissing.length > 0);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("mutation: omitted required checksum entry cannot qualify", () => {
	const dir = copyEvidence();
	try {
		mutateSums(dir, (s) => s.split("\n").filter((line) => !line.endsWith("scanner/scan-leaks-qsp.mjs")).join("\n"));
		const r = validateEvidenceInventory(dir);
		assert.equal(r.checksums.ok, false);
		assert.equal(r.inventory.ok, false);
		assert.ok(r.checksums.requiredMissing.includes("scanner/scan-leaks-qsp.mjs"));
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("mutation: missing scenario report cannot qualify", () => {
	const dir = copyEvidence();
	try {
		rmSync(join(dir, "results", "reports", "pass-clean-current-policy.json"));
		const r = validateEvidenceInventory(dir);
		assert.equal(r.checksums.ok, false);
		assert.equal(r.inventory.ok, false);
		assert.ok(r.checksums.reportMissing.includes("results/reports/pass-clean-current-policy.json"));
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("mutation: missing test inventory cannot qualify", () => {
	const dir = copyEvidence();
	try {
		rmSync(join(dir, "scanner", "scan-gates-qsp.test.mjs"));
		const r = validateEvidenceInventory(dir);
		assert.equal(r.checksums.ok, false);
		assert.equal(r.inventory.ok, false);
		assert.ok(r.checksums.testMissing.includes("scanner/scan-gates-qsp.test.mjs"));
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
