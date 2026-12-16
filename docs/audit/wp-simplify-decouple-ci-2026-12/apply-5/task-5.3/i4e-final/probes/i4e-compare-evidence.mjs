import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2]);
const evidenceDir = path.join(root, "evidence");
const probeFile = path.join(root, "probes", "i4e-current-probe.mjs");

function sha256File(file) {
	return createHash("sha256").update(readFileSync(file)).digest("hex");
}
function sha256Text(text) {
	return createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex");
}
function readJson(file) {
	return JSON.parse(readFileSync(file, "utf8"));
}
function getScenario(json, name) {
	const scenario = json.scenarios.find((item) => item.name === name);
	if (!scenario) throw new Error(`missing scenario ${name} in ${json.label}`);
	return scenario;
}
function artifactFiles(dir) {
	const out = [];
	if (!existsSync(dir)) return out;
	const walk = (current) => {
		for (const entry of readdirSync(current, { withFileTypes: true })) {
			const abs = path.join(current, entry.name);
			const rel = path.relative(dir, abs).split(path.sep).join("/");
			if (entry.isDirectory()) walk(abs);
			else if (entry.isFile()) out.push(rel);
		}
	};
	walk(dir);
	return out.sort();
}
function publishedDestinations(scenario) {
	return (scenario.result?.published ?? []).map((item) => item.destination).sort();
}
function artifactDigestMap(scenario) {
	return Object.fromEntries(
		scenario.artifacts
			.map((item) => [item.path, item.sha256])
			.sort((a, b) => a[0].localeCompare(b[0])),
	);
}
function observedErrorCode(scenario) {
	return (
		scenario.error?.code ??
		/^\[([A-Z0-9_]+)\]/.exec(scenario.error?.message ?? "")?.[1] ??
		null
	);
}
function expectedDigest(text) {
	return sha256Text(text);
}
function checkDestinationsAndBytes(label, json, scenarioName, expected) {
	const scenario = getScenario(json, scenarioName);
	const destinations = publishedDestinations(scenario);
	if (JSON.stringify(destinations) !== JSON.stringify(Object.keys(expected).sort())) {
		return {
			ok: false,
			label,
			scenario: scenarioName,
			reason: "destination_mismatch",
			actual: destinations,
			expected: Object.keys(expected).sort(),
		};
	}
	const digests = artifactDigestMap(scenario);
	for (const [dest, text] of Object.entries(expected)) {
		if (digests[dest] !== expectedDigest(text)) {
			return {
				ok: false,
				label,
				scenario: scenarioName,
				reason: "byte_digest_mismatch",
				destination: dest,
				actual: digests[dest] ?? null,
				expected: expectedDigest(text),
			};
		}
	}
	return { ok: true, label, scenario: scenarioName, destinations };
}

const candidate = readJson(path.join(evidenceDir, "candidate.json"));
const baseline = readJson(path.join(evidenceDir, "baseline.json"));
const checks = [];
function addCheck(id, ok, detail = null) {
	checks.push({ id, ok: Boolean(ok), detail });
}

const probeHash = sha256File(probeFile);
addCheck(
	"probe_script_identity",
	candidate.probe_script_sha256 === probeHash &&
		baseline.probe_script_sha256 === probeHash,
	{ probe_script_sha256: probeHash },
);

// Independent on-disk artifact digest verification and exact inventory.
const artifactAudit = {};
for (const [label, json] of [
	["candidate", candidate],
	["baseline", baseline],
]) {
	const recorded = new Map();
	for (const scenario of json.scenarios) {
		for (const artifact of scenario.artifacts) {
			recorded.set(artifact.evidence_path, artifact);
		}
	}
	const baseDir = path.join(evidenceDir, "artifacts", label);
	const onDisk = artifactFiles(baseDir).map(
		(rel) => `artifacts/${label}/${rel}`,
	);
	const missing = [];
	const mismatches = [];
	for (const [rel, artifact] of recorded) {
		const abs = path.join(evidenceDir, ...rel.split("/"));
		if (!existsSync(abs)) {
			missing.push(rel);
			continue;
		}
		const actualHash = sha256File(abs);
		const actualSize = readFileSync(abs).length;
		if (actualHash !== artifact.sha256 || actualSize !== artifact.size) {
			mismatches.push({
				path: rel,
				recorded_sha256: artifact.sha256,
				actual_sha256: actualHash,
				recorded_size: artifact.size,
				actual_size: actualSize,
			});
		}
	}
	const unrecorded = onDisk.filter((rel) => !recorded.has(rel));
	artifactAudit[label] = {
		recorded_count: recorded.size,
		on_disk_count: onDisk.length,
		missing,
		mismatches,
		unrecorded,
	};
}
addCheck(
	"artifact_digest_integrity",
	Object.values(artifactAudit).every(
		(a) => a.missing.length === 0 && a.mismatches.length === 0 && a.unrecorded.length === 0,
	),
	artifactAudit,
);

// Verify git archive and extracted source hashes recorded in the scratch.
const archiveLines = readFileSync(path.join(evidenceDir, "archive-hashes.txt"), "utf8")
	.trim()
	.split(/\r?\n/);
const archiveAudit = archiveLines.map((line) => {
	const match = /^([0-9a-f]{64})\s+(.+)$/.exec(line);
	if (!match) return { ok: false, line };
	const recordedHash = match[1];
	const basename = path.basename(match[2]);
	const actualPath = path.join(root, "archives", basename);
	const actualHash = existsSync(actualPath) ? sha256File(actualPath) : null;
	return {
		archive: basename,
		recorded_sha256: recordedHash,
		actual_sha256: actualHash,
		ok: actualHash === recordedHash,
	};
});
addCheck(
	"archive_hashes",
	archiveAudit.length === 2 && archiveAudit.every((item) => item.ok),
	archiveAudit,
);

const sourceLines = readFileSync(path.join(evidenceDir, "source-hashes.txt"), "utf8")
	.split(/\r?\n/)
	.filter((line) => /^[0-9a-f]{64}\s+/.test(line));
const sourceAudit = sourceLines.map((line) => {
	const match = /^([0-9a-f]{64})\s+<ROOT>\/(.+)$/.exec(line);
	if (!match) return { ok: false, line };
	const recordedHash = match[1];
	const rel = match[2];
	const actualPath = path.join(root, ...rel.split("/"));
	const actualHash = existsSync(actualPath) ? sha256File(actualPath) : null;
	return { file: rel, recorded_sha256: recordedHash, actual_sha256: actualHash, ok: actualHash === recordedHash };
});
addCheck(
	"extracted_source_hashes",
	sourceAudit.length === 14 && sourceAudit.every((item) => item.ok),
	{
		verified_count: sourceAudit.filter((item) => item.ok).length,
		total: sourceAudit.length,
		failures: sourceAudit.filter((item) => !item.ok),
	},
);

// A1: real publisher enumeration and production-shaped fixture counts.
const expectedBundles = {
	candidate: {
		S1_nondefault_zh_cn: 1,
		S2_default_en: 1,
		S2_nested_default_en: 1,
		S3_same_slug_two_locales: 2,
		S4_nested_nondefault_zh_cn: 1,
		S5_configurable_default_zh_cn: 2,
		containment_eligibility_exclusions: 1,
		containment_contained_symlink: 1,
		containment_nested_markdown_excluded: 1,
		containment_unloaded_boundary_excluded: 1,
	},
	baseline: {
		S1_nondefault_zh_cn: 1,
		S2_default_en: 1,
		S2_nested_default_en: 1,
		S4_nested_nondefault_zh_cn: 1,
		containment_eligibility_exclusions: 1,
		containment_contained_symlink: 1,
		containment_nested_markdown_excluded: 1,
		containment_unloaded_boundary_excluded: 1,
	},
};
const bundleAudit = [];
for (const [label, json] of [
	["candidate", candidate],
	["baseline", baseline],
]) {
	for (const [scenarioName, expected] of Object.entries(expectedBundles[label])) {
		const scenario = getScenario(json, scenarioName);
		bundleAudit.push({
			label,
			scenario: scenarioName,
			expected,
			actual: scenario.result?.bundles ?? null,
			ok: scenario.result?.bundles === expected,
		});
	}
}
addCheck(
	"real_publisher_enumeration",
	candidate.real_publisher === "publishBundleAttachments" &&
		baseline.real_publisher === "publishBundleAttachments" &&
		bundleAudit.every((item) => item.ok),
	{
		real_publisher: candidate.real_publisher,
		bundle_checks: bundleAudit,
	},
);

// Predicate 1: default-locale byte-for-byte equality.
const defaultComparison = [];
for (const scenarioName of ["S2_default_en", "S2_nested_default_en"]) {
	const c = getScenario(candidate, scenarioName);
	const b = getScenario(baseline, scenarioName);
	const cMap = artifactDigestMap(c);
	const bMap = artifactDigestMap(b);
	const cDest = publishedDestinations(c);
	const bDest = publishedDestinations(b);
	const sameDest = JSON.stringify(cDest) === JSON.stringify(bDest);
	const sameDigests = JSON.stringify(cMap) === JSON.stringify(bMap);
	const sameBytes = Object.keys(cMap).every((key) => {
		const cFile = path.join(evidenceDir, "artifacts", "candidate", scenarioName, ...key.split("/"));
		const bFile = path.join(evidenceDir, "artifacts", "baseline", scenarioName, ...key.split("/"));
		return existsSync(cFile) && existsSync(bFile) && readFileSync(cFile).equals(readFileSync(bFile));
	});
	defaultComparison.push({
		scenario: scenarioName,
		candidate_destinations: cDest,
		baseline_destinations: bDest,
		candidate_artifact_sha256: cMap,
		baseline_artifact_sha256: bMap,
		same_destinations: sameDest,
		same_digests: sameDigests,
		same_bytes: sameBytes,
		deduplicated_empty:
			c.result?.deduplicated.length === 0 && b.result?.deduplicated.length === 0,
		ok: sameDest && sameDigests && sameBytes && c.result?.deduplicated.length === 0 && b.result?.deduplicated.length === 0,
	});
}
addCheck(
	"predicate_1_default_bytes_equal",
	defaultComparison.every((item) => item.ok),
	defaultComparison,
);

// Predicate 4: same slug/name across locales, distinct bytes and destinations.
const cS3 = getScenario(candidate, "S3_same_slug_two_locales");
const bS3 = getScenario(baseline, "S3_same_slug_two_locales");
const s3Candidate = checkDestinationsAndBytes("candidate", candidate, "S3_same_slug_two_locales", {
	"posts/hello/photo.png": "EN",
	"zh-cn/posts/hello/photo.png": "ZH",
});
const s3Baseline = {
	ok: observedErrorCode(bS3) === "ATTACHMENT_COLLISION" && bS3.dist_files.length === 0,
	label: "baseline",
	actual_error: observedErrorCode(bS3),
	dist_file_count: bS3.dist_files.length,
};
addCheck("predicate_4_locale_separation", s3Candidate.ok && s3Baseline.ok, {
	candidate: s3Candidate,
	baseline: s3Baseline,
});

// Baseline defect / candidate corrections for S1, S4, S5.
const s1Candidate = checkDestinationsAndBytes("candidate", candidate, "S1_nondefault_zh_cn", {
	"zh-cn/posts/hello/photo.png": "PNG-ZH",
});
const s1Baseline = checkDestinationsAndBytes("baseline", baseline, "S1_nondefault_zh_cn", {
	"posts/hello/photo.png": "PNG-ZH",
});
addCheck("S1_nondefault_locale_path", s1Candidate.ok && s1Baseline.ok, {
	candidate: s1Candidate,
	baseline: s1Baseline,
});

const s4Candidate = checkDestinationsAndBytes("candidate", candidate, "S4_nested_nondefault_zh_cn", {
	"zh-cn/posts/hello/img/deep/photo.png": "PNG-NESTED",
});
const s4Baseline = checkDestinationsAndBytes("baseline", baseline, "S4_nested_nondefault_zh_cn", {
	"posts/hello/img/deep/photo.png": "PNG-NESTED",
});
addCheck("predicate_9_nested_nondefault_path", s4Candidate.ok && s4Baseline.ok, {
	candidate: s4Candidate,
	baseline: s4Baseline,
});

const s5Candidate = checkDestinationsAndBytes("candidate", candidate, "S5_configurable_default_zh_cn", {
	"en/posts/hello/photo.png": "EN-PREFIXED",
	"posts/hello/photo.png": "ZH-DEFAULT",
});
const bS5 = getScenario(baseline, "S5_configurable_default_zh_cn");
const s5Baseline = {
	ok: observedErrorCode(bS5) === "ATTACHMENT_COLLISION" && bS5.dist_files.length === 0,
	label: "baseline",
	actual_error: observedErrorCode(bS5),
	dist_file_count: bS5.dist_files.length,
};
addCheck("predicate_7_configurable_default_locale", s5Candidate.ok && s5Baseline.ok, {
	candidate: s5Candidate,
	baseline: s5Baseline,
});

// Predicate 5 and collision negative controls.
const collisionScenarios = [
	"S3_negative_same_locale_collision",
	"containment_case_collision",
	"containment_nfc_collision",
	"containment_file_dir_collision",
];
const collisionAudit = [];
for (const scenarioName of collisionScenarios) {
	for (const [label, json] of [
		["candidate", candidate],
		["baseline", baseline],
	]) {
		const scenario = getScenario(json, scenarioName);
		collisionAudit.push({
			label,
			scenario: scenarioName,
			expected: "ATTACHMENT_COLLISION",
			actual: observedErrorCode(scenario),
			dist_file_count: scenario.dist_files.length,
			ok:
				observedErrorCode(scenario) === "ATTACHMENT_COLLISION" &&
				scenario.dist_files.length === 0,
		});
	}
}
addCheck(
	"predicate_5_collision_fail_closed",
	collisionAudit.every((item) => item.ok),
	collisionAudit,
);

// Predicate 8 targeted containment / eligibility controls.
const eligibilityAudit = ["candidate", "baseline"].map((label) => {
	const json = label === "candidate" ? candidate : baseline;
	const scenario = getScenario(json, "containment_eligibility_exclusions");
	return {
		label,
		bundles: scenario.result?.bundles ?? null,
		destinations: publishedDestinations(scenario),
		ok:
			scenario.result?.bundles === 1 &&
			JSON.stringify(publishedDestinations(scenario)) === JSON.stringify(["posts/public/ok.png"]) &&
			artifactDigestMap(scenario)["posts/public/ok.png"] === expectedDigest("OK") &&
			scenario.dist_files.length === 1,
	};
});
addCheck("eligibility_exclusions", eligibilityAudit.every((item) => item.ok), eligibilityAudit);

const containedSymlinkAudit = ["candidate", "baseline"].map((label) => {
	const json = label === "candidate" ? candidate : baseline;
	const scenario = getScenario(json, "containment_contained_symlink");
	return {
		label,
		ok:
			JSON.stringify(publishedDestinations(scenario)) === JSON.stringify(["posts/linked/link.png"]) &&
			artifactDigestMap(scenario)["posts/linked/link.png"] === expectedDigest("REAL"),
		destinations: publishedDestinations(scenario),
	};
});
addCheck(
	"contained_symlink_allowed",
	containedSymlinkAudit.every((item) => item.ok),
	containedSymlinkAudit,
);

const symlinkEscapeAudit = ["candidate", "baseline"].map((label) => {
	const json = label === "candidate" ? candidate : baseline;
	const scenario = getScenario(json, "containment_symlink_escape");
	return {
		label,
		ok:
			observedErrorCode(scenario) === "ATTACHMENT_SYMLINK_ESCAPE" &&
			scenario.dist_files.length === 0 &&
			scenario.after?.external_untouched === true &&
			scenario.after?.external_sha256 === expectedDigest("EXTERNAL"),
		actual_error: observedErrorCode(scenario),
		external_untouched: scenario.after?.external_untouched ?? null,
	};
});
addCheck("symlink_escape_fail_closed", symlinkEscapeAudit.every((item) => item.ok), symlinkEscapeAudit);

const protectedReferenceAudit = ["candidate", "baseline"].map((label) => {
	const json = label === "candidate" ? candidate : baseline;
	const scenario = getScenario(json, "containment_protected_reference");
	return {
		label,
		ok:
			observedErrorCode(scenario) === "ATTACHMENT_PROTECTED_SOURCE" &&
			scenario.dist_files.length === 0,
		actual_error: observedErrorCode(scenario),
	};
});
addCheck(
	"protected_source_reference_fail_closed",
	protectedReferenceAudit.every((item) => item.ok),
	protectedReferenceAudit,
);

const missingAudit = ["candidate", "baseline"].map((label) => {
	const json = label === "candidate" ? candidate : baseline;
	const scenario = getScenario(json, "containment_missing_dangling_symlink");
	return {
		label,
		ok:
			observedErrorCode(scenario) === "ATTACHMENT_MISSING" &&
			scenario.dist_files.length === 0,
		actual_error: observedErrorCode(scenario),
	};
});
addCheck("missing_dangling_fail_closed", missingAudit.every((item) => item.ok), missingAudit);

const outputCollisionAudit = ["candidate", "baseline"].map((label) => {
	const json = label === "candidate" ? candidate : baseline;
	const scenario = getScenario(json, "containment_output_collision_zero_partial");
	return {
		label,
		ok:
			observedErrorCode(scenario) === "ATTACHMENT_OUTPUT_COLLISION" &&
			scenario.after?.a_removed === true &&
			scenario.after?.b_preexisting_intact === true &&
			scenario.dist_files.length === 1 &&
			scenario.dist_files[0].path === "posts/hello/b.png" &&
			scenario.dist_files[0].sha256 === expectedDigest("EXISTING"),
		actual_error: observedErrorCode(scenario),
		after: scenario.after,
		dist_files: scenario.dist_files,
	};
});
addCheck(
	"output_collision_zero_partial_output",
	outputCollisionAudit.every((item) => item.ok),
	outputCollisionAudit,
);

const nestedMarkdownAudit = ["candidate", "baseline"].map((label) => {
	const json = label === "candidate" ? candidate : baseline;
	const scenario = getScenario(json, "containment_nested_markdown_excluded");
	return {
		label,
		ok:
			JSON.stringify(publishedDestinations(scenario)) === JSON.stringify(["posts/hello/photo.png"]) &&
			artifactDigestMap(scenario)["posts/hello/photo.png"] === expectedDigest("PHOTO") &&
			!scenario.dist_files.some((file) => file.path.endsWith(".md")),
		destinations: publishedDestinations(scenario),
	};
});
addCheck(
	"nested_markdown_excluded",
	nestedMarkdownAudit.every((item) => item.ok),
	nestedMarkdownAudit,
);

const unloadedBoundaryAudit = ["candidate", "baseline"].map((label) => {
	const json = label === "candidate" ? candidate : baseline;
	const scenario = getScenario(json, "containment_unloaded_boundary_excluded");
	return {
		label,
		ok:
			JSON.stringify(publishedDestinations(scenario)) === JSON.stringify(["posts/hello/ok.png"]) &&
			artifactDigestMap(scenario)["posts/hello/ok.png"] === expectedDigest("OK") &&
			!scenario.dist_files.some((file) => file.path.includes("sub/")),
		destinations: publishedDestinations(scenario),
	};
});
addCheck(
	"unloaded_boundary_excluded",
	unloadedBoundaryAudit.every((item) => item.ok),
	unloadedBoundaryAudit,
);

const lexicalAudit = ["candidate", "baseline"].map((label) => {
	const json = label === "candidate" ? candidate : baseline;
	return {
		label,
		ok: json.lexical_checks.every((item) => item.ok),
		cases: json.lexical_checks.map((item) => ({
			name: item.name,
			actual_code: item.actual_code,
			expected_code: item.expected_code,
			ok: item.ok,
		})),
	};
});
addCheck(
	"lexical_reference_controls",
	lexicalAudit.every((item) => item.ok) &&
		JSON.stringify(lexicalAudit[0].cases) === JSON.stringify(lexicalAudit[1].cases),
	lexicalAudit,
);

const verification = {
	schema: "suntory-i4e-current-verification-v1",
	candidate_commit: candidate.candidate_commit,
	candidate_tree: candidate.candidate_tree,
	baseline_commit: baseline.candidate_commit,
	baseline_tree: baseline.candidate_tree,
	node_version: candidate.node_version,
	all_checks_ok: checks.every((check) => check.ok),
	failed_checks: checks.filter((check) => !check.ok).map((check) => check.id),
	checks,
};
writeFileSync(
	path.join(evidenceDir, "verification.json"),
	`${JSON.stringify(verification, null, 2)}\n`,
	"utf8",
);
console.log(
	JSON.stringify(
		{
			all_checks_ok: verification.all_checks_ok,
			failed_checks: verification.failed_checks,
			check_count: checks.length,
			artifact_counts: Object.fromEntries(
				Object.entries(artifactAudit).map(([k, v]) => [k, v.on_disk_count]),
			),
		},
		null,
		2,
	),
);
if (!verification.all_checks_ok) process.exitCode = 1;
