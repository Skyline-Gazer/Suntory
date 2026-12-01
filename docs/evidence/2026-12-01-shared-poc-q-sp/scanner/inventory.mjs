// Exact, pinned evidence inventory for Q-SP verification. This module is shared by the
// independent verifier and by direct negative mutation tests; it performs no writes.
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { scenarios } from "./scenarios.mjs";

export const REQUIRED_TEST_FILES = [
	"scanner/scan-leaks-qsp-v3-self.test.mjs",
	"scanner/scan-gates-qsp.test.mjs",
	"scanner/qsp-qualification.test.mjs",
	"scanner/verification-mutation.test.mjs",
];

export const REQUIRED_EVIDENCE = [
	"README.md",
	"REMOTE_SHA.txt",
	"coverage-matrix.tsv",
	"residual-applicability.tsv",
	"provenance.json",
	"source-manifest.tsv",
	"fixtures/fixture-spec.json",
	"results/qualification.json",
	"results/coverage.json",
	"results/cli-exit-codes.json",
	"logs/self-tests.log",
	"logs/qualification.log",
	"authority/issue15-comment-7298788701.json",
	"authority/issue15-comment-7298974845.json",
	"scanner/scan-leaks-qsp.mjs",
	"scanner/scan-leaks-qsp-v5.mjs",
	"scanner/scan-leaks-qsp-v6.mjs",
	"scanner/scenarios.mjs",
	"scanner/obligations.mjs",
	"scanner/run-qualification.mjs",
	"scanner/verify-qualification.mjs",
	"scanner/inventory.mjs",
	...REQUIRED_TEST_FILES,
];

const digest = (buf) => createHash("sha256").update(buf).digest("hex");

export function validateEvidenceInventory(evidenceDir) {
	const sumsPath = join(evidenceDir, "SHA256SUMS");
	const raw = existsSync(sumsPath) ? readFileSync(sumsPath, "utf8").trim() : "";
	const lines = raw ? raw.split("\n").filter(Boolean) : [];
	const bad = [];
	const missing = [];
	const duplicate = [];
	const unsafe = [];
	const seen = new Set();
	for (const line of lines) {
		const m = line.match(/^([0-9a-f]{64})\s{2}(.+)$/);
		if (!m) { bad.push(`malformed line: ${line}`); continue; }
		const [, expected, rel] = m;
		if (!rel || rel.startsWith("/") || rel.includes("\\") || rel.split("/").includes("..") || rel.startsWith("./")) {
			unsafe.push(rel);
			continue;
		}
		if (seen.has(rel)) duplicate.push(rel);
		seen.add(rel);
		const p = join(evidenceDir, rel);
		if (!existsSync(p)) { missing.push(rel); continue; }
		try { if (lstatSync(p).isSymbolicLink()) unsafe.push(`${rel} (symlink)`); } catch { unsafe.push(`${rel} (lstat failed)`); }
		const actual = digest(readFileSync(p));
		if (actual !== expected) bad.push(`${rel}: expected ${expected} actual ${actual}`);
	}
	const requiredMissing = REQUIRED_EVIDENCE.filter((rel) => !seen.has(rel));
	const scenarioReports = scenarios.map((s) => `results/reports/${s.id}.json`);
	const expectedSet = new Set([...REQUIRED_EVIDENCE, ...scenarioReports]);
	const extra = [...seen].filter((rel) => !expectedSet.has(rel));
	const reportMissing = scenarioReports.filter((rel) => !seen.has(rel) || !existsSync(join(evidenceDir, rel)));
	const reportExtra = [];
	try {
		const known = new Set(scenarioReports.map((p) => p.split("/").pop()));
		for (const f of readdirSync(join(evidenceDir, "results", "reports"))) {
			if (f.endsWith(".json") && !known.has(f)) reportExtra.push(f);
		}
	} catch { reportExtra.push("results/reports unavailable"); }
	const testMissing = REQUIRED_TEST_FILES.filter((rel) => !seen.has(rel) || !existsSync(join(evidenceDir, rel)));
	const inventoryOk = lines.length === expectedSet.size && requiredMissing.length === 0 &&
		extra.length === 0 && reportMissing.length === 0 && reportExtra.length === 0 && testMissing.length === 0 &&
		duplicate.length === 0 && unsafe.length === 0;
	return {
		checksums: {
			ok: lines.length > 0 && bad.length === 0 && missing.length === 0 && inventoryOk,
			entries: lines.length, expectedEntries: expectedSet.size, bad, missing, duplicate, unsafe, requiredMissing, extra, reportMissing, reportExtra, testMissing,
		},
		inventory: {
			ok: inventoryOk,
			required: REQUIRED_EVIDENCE.length,
			expected: expectedSet.size,
			tests: REQUIRED_TEST_FILES.length,
		},
	};
}
