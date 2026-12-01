// Scanner v2 self-tests: positive (planted forbidden marker detected), negative (clean tree
// passes), coverage integrity (gzip inflate failure / unreadable file => INCOMPLETE, never silent),
// baseline vs acceptance semantics, allowed-public violation, binary accounting.
import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdirSync, writeFileSync, mkdtempSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { scan } from "./scan-leaks-qsp.mjs";

function tree(files) {
	const d = mkdtempSync(join(tmpdir(), "r11scan-"));
	for (const [rel, data] of Object.entries(files)) {
		mkdirSync(join(d, rel, ".."), { recursive: true });
		writeFileSync(join(d, rel), data);
	}
	return d;
}

const SPEC = {
	markers: { BAD: "LEAK-XYZ", OKD: "PUBLIC-ABC" },
	forbidden: ["BAD"],
	allowed_public: [{ marker: "OKD", surfaces: ["index.html"] }],
	must_appear: ["OKD"],
};

test("negative: clean tree passes acceptance", () => {
	const r = scan(tree({ "index.html": "<p>PUBLIC-ABC</p>", "a/b.txt": "quiet" }), SPEC, "acceptance");
	assert.equal(r.status, "PASS");
	assert.equal(r.exit_code, 0);
});

test("positive: planted forbidden marker fails with exact file", () => {
	const r = scan(tree({ "index.html": "PUBLIC-ABC", "posts/x/index.html": "LEAK-XYZ" }), SPEC, "acceptance");
	assert.equal(r.status, "FAIL");
	assert.equal(r.exit_code, 1);
	assert.deepEqual(r.unexpected, [{ marker: "BAD", file: "posts/x/index.html", class: "text" }]);
});

test("sanity: must_appear marker missing => FAIL (scanner self-check for dead markers)", () => {
	const r = scan(tree({ "index.html": "nothing here" }), SPEC, "acceptance");
	assert.equal(r.status, "FAIL");
	assert.deepEqual(r.absentSanity, ["OKD"]);
});

test("allowed-public violation outside declared surfaces", () => {
	const r = scan(tree({ "index.html": "PUBLIC-ABC", "other.html": "PUBLIC-ABC" }), SPEC, "acceptance");
	assert.equal(r.status, "FAIL");
	assert.equal(r.violations.length, 1);
});

test("gzip: marker inside inflated payload is found", () => {
	const r = scan(
		tree({ "index.html": "PUBLIC-ABC", "pf/frag.gz": gzipSync(Buffer.from("LEAK-XYZ gzip")) }),
		SPEC,
		"acceptance",
	);
	assert.equal(r.status, "FAIL");
	assert.equal(r.coverage.gzip_inflated_ok, 1);
});

test("coverage integrity: corrupt gzip => INCOMPLETE exit 2, never silent", () => {
	const r = scan(
		tree({ "index.html": "PUBLIC-ABC", "pf/broken.gz": Buffer.from([0x1f, 0x8b, 0xde, 0xad, 0xbe, 0xef]) }),
		SPEC,
		"acceptance",
	);
	assert.equal(r.status, "INCOMPLETE");
	assert.equal(r.exit_code, 2);
	assert.equal(r.coverage.gzip_failed.length, 1);
});

test("coverage integrity: unreadable file => INCOMPLETE exit 2", () => {
	const d = tree({ "index.html": "PUBLIC-ABC", "locked.txt": "LEAK-XYZ" });
	chmodSync(join(d, "locked.txt"), 0o000);
	const r = scan(d, SPEC, "acceptance");
	if (process.getuid?.() !== 0) {
		assert.equal(r.status, "INCOMPLETE");
		assert.equal(r.coverage.read_failed.length, 1);
	}
	chmodSync(join(d, "locked.txt"), 0o644);
});

test("binary: counted in coverage, not scanned; accounted_files matches total", () => {
	const png = Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.alloc(32), Buffer.from("LEAK-XYZ")]);
	const r = scan(tree({ "index.html": "PUBLIC-ABC", "og/x.png": png }), SPEC, "acceptance");
	assert.equal(r.status, "PASS"); // binary not scanned => not a hit; coverage must disclose it
	assert.equal(r.coverage.binary_skipped.count, 1);
	assert.equal(r.coverage.accounted_files, r.coverage.total_files);
	assert.ok(r.not_verified.binary_files_not_scanned.by_ext[".png"] === 1);
});

test("baseline mode: expected failure => BASELINE exit 3; same tree acceptance => FAIL", () => {
	const spec = { ...SPEC, expected_failures: [{ marker: "BAD", surfaces: ["posts/*/index.html"], defect: "SEC-R11-01" }] };
	const d = tree({ "index.html": "PUBLIC-ABC", "posts/x/index.html": "LEAK-XYZ" });
	assert.deepEqual([scan(d, spec, "baseline").status, scan(d, spec, "baseline").exit_code], ["BASELINE", 3]);
	assert.equal(scan(d, spec, "acceptance").exit_code, 1);
});
