// Direct negative mutation tests for the pinned evidence inventory. They operate on
// disposable copies and never modify committed evidence.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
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

test("mutation: omitted non-core evidence cannot qualify", () => {
	const dir = copyEvidence();
	try {
		mutateSums(dir, (s) => s.split("\n").filter((line) => !line.endsWith("REMOTE_SHA.txt")).join("\n"));
		const r = validateEvidenceInventory(dir);
		assert.equal(r.checksums.ok, false);
		assert.equal(r.inventory.ok, false);
		assert.ok(r.checksums.requiredMissing.includes("REMOTE_SHA.txt"));
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("mutation: extra manifest entry cannot qualify", () => {
	const dir = copyEvidence();
	try {
		writeFileSync(join(dir, "extra.txt"), "extra");
		const hash = createHash("sha256").update("extra").digest("hex");
		mutateSums(dir, (s) => `${s}\n${hash}  extra.txt`);
		const r = validateEvidenceInventory(dir);
		assert.equal(r.checksums.ok, false);
		assert.equal(r.inventory.ok, false);
		assert.ok(r.checksums.extra.includes("extra.txt"));
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("mutation: malformed mandatory control produces structured non-PASS", () => {
	const dir = copyEvidence();
	const out = join(dir, "verification-out");
	const repo = resolve(EVIDENCE, "../../..");
	try {
		writeFileSync(join(dir, "results", "qualification.json"), "{");
		const r = spawnSync(process.execPath, [join(dir, "scanner", "verify-qualification.mjs"),
			"--repo", repo, "--out", out], {
			encoding: "utf8",
			env: { ...process.env, QSP_VERIFY_CHECKS_ONLY: "1", TMPDIR: dir },
			timeout: 30000,
		});
		assert.notEqual(r.status, 0);
		const report = JSON.parse(readFileSync(join(out, "qualification-verification.json"), "utf8"));
		assert.notEqual(report.status, "PASS");
		assert.equal(report.checks.identity.ok, false);
		assert.ok(report.failures.includes("identity"));
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
