#!/usr/bin/env node
// R11 acceptance scanner v3 (P11 D2 fail-closed closeout).
// Exit codes: 0 = PASS | 1 = FAIL | 2 = INCOMPLETE (unreadable/uninflatable/vacuous/symlink/
// invalid spec/missing evidence) | 3 = BASELINE (expected known-defect hits present in baseline
// mode, nothing unexpected). CLI usage errors exit 64.
// Gates (strictly tighter than v2, codes unchanged): spec validation, path containment,
// per-surface positive controls, required-file scan coverage, zero-byte text detection,
// root/symlink handling, baseline expected-hit reporting. Binary files are counted, never
// scanned; visual text in images stays NOT_VERIFIED.
// Usage: node scan-leaks-v2.mjs <distDir> --spec spec.json [--mode acceptance|baseline] [--json out.json]
import { readdirSync, readFileSync, writeFileSync, statSync, lstatSync, realpathSync } from "node:fs";
import { join, extname, relative, sep, resolve, isAbsolute, posix } from "node:path";
import { gunzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const MODES = new Set(["acceptance", "baseline"]);

const BINARY_EXT = new Set([
	".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".ico", ".bmp",
	".woff", ".woff2", ".ttf", ".otf", ".eot", ".mp3", ".mp4", ".webm", ".wav", ".zip", ".pdf",
]);

export function globToRe(pattern) {
	const parts = pattern.split(/(\*\*|\*)/);
	let re = "^";
	for (const p of parts) {
		if (p === "**") re += ".*";
		else if (p === "*") re += "[^/]*";
		else re += p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	}
	return new RegExp(`${re}$`);
}

function* walk(dir) {
	for (const e of readdirSync(dir, { withFileTypes: true })) {
		const p = join(dir, e.name);
		if (e.isDirectory()) yield* walk(p);
		else if (e.isFile()) yield { path: p };
		else yield { symlink: true, path: p };
	}
}

function looksBinary(buf) {
	const n = Math.min(buf.length, 8192);
	for (let i = 0; i < n; i++) if (buf[i] === 0) return true;
	return false;
}

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const normRel = (p) => posix.normalize(String(p).replace(/\\/g, "/"));

// Fail-closed spec validation: any error means the scan cannot be trusted (INCOMPLETE).
export function validateSpec(spec) {
	const errors = [];
	if (!isObj(spec)) return ["spec: not an object"];
	const markers = spec.markers;
	if (!isObj(markers) || Object.keys(markers).length === 0) {
		errors.push("markers: must be a non-empty object");
	} else {
		for (const [k, v] of Object.entries(markers)) {
			if (typeof v !== "string" || v.length === 0) errors.push(`markers.${k}: must be a non-empty string`);
		}
	}
	const names = new Set(isObj(markers) ? Object.keys(markers) : []);
	const ref = (where, name) => {
		if (typeof name !== "string" || !names.has(name)) errors.push(`${where}: unknown marker "${name}"`);
	};
	const surfaces = (where, arr) => {
		if (!Array.isArray(arr) || arr.length === 0) return errors.push(`${where}: surfaces must be a non-empty array`);
		for (const s of arr) if (typeof s !== "string" || s.length === 0) errors.push(`${where}: invalid surface`);
	};
	if (spec.forbidden !== undefined && !Array.isArray(spec.forbidden)) errors.push("forbidden: must be an array");
	else for (const f of spec.forbidden ?? []) ref("forbidden", f);
	if (spec.must_appear !== undefined && !Array.isArray(spec.must_appear)) errors.push("must_appear: must be an array");
	else for (const m of spec.must_appear ?? []) {
		if (typeof m === "string") { ref("must_appear", m); continue; }
		if (!isObj(m)) { errors.push("must_appear: entry must be a marker name or {marker,surfaces}"); continue; }
		ref("must_appear.marker", m.marker);
		surfaces(`must_appear.${m.marker}`, m.surfaces);
	}
	if (spec.allowed_public !== undefined && !Array.isArray(spec.allowed_public)) errors.push("allowed_public: must be an array");
	else for (const a of spec.allowed_public ?? []) {
		if (!isObj(a)) { errors.push("allowed_public: entry must be an object"); continue; }
		ref("allowed_public.marker", a.marker);
		surfaces(`allowed_public.${a.marker}`, a.surfaces);
	}
	if (spec.expected_failures !== undefined && !Array.isArray(spec.expected_failures)) errors.push("expected_failures: must be an array");
	else for (const e of spec.expected_failures ?? []) {
		if (!isObj(e)) { errors.push("expected_failures: entry must be an object"); continue; }
		ref("expected_failures.marker", e.marker);
		surfaces(`expected_failures.${e.marker}`, e.surfaces);
	}
	if (spec.required_files !== undefined && !Array.isArray(spec.required_files)) errors.push("required_files: must be an array");
	else for (const p of spec.required_files ?? []) {
		if (typeof p !== "string" || p.length === 0) { errors.push("required_files: invalid entry"); continue; }
		if (p.includes("\0")) { errors.push(`required_files: NUL byte in "${p}"`); continue; }
		if (isAbsolute(p) || /^[A-Za-z]:/.test(p)) { errors.push(`required_files: absolute path "${p}"`); continue; }
		const n = normRel(p);
		if (n === ".." || n.startsWith("../")) errors.push(`required_files: path escape "${p}"`);
		if (p.includes("\\")) errors.push(`required_files: backslash separator "${p}"`);
	}
	if (spec.allow_symlinks !== undefined && typeof spec.allow_symlinks !== "boolean") errors.push("allow_symlinks: must be boolean");
	return errors;
}

function baseReport(distDir, mode) {
	return {
		version: 3,
		mode,
		dist: distDir,
		status: "INCOMPLETE",
		exit_code: 2,
		spec_errors: [],
		coverage: {
			total_files: 0, text_scanned: 0, gzip_inflated_ok: 0,
			gzip_failed: [], binary_skipped: { count: 0, by_ext: {} },
			symlinks: [], symlink_escape: [], read_failed: [], zero_byte_files: [],
			scanned: [], root_symlink: false, root_readable: true,
			accounted_files: 0,
		},
		not_verified: {
			binary_files_not_scanned: { count: 0, by_ext: {} },
			reasons: {},
			note: "binary artifacts (incl. OG PNGs) are counted, never scanned; visual text in images stays NOT_VERIFIED",
		},
		summary: {
			hits: 0, expected_known_defect_hits: 0, unexpected_hits: 0, allowed_violations: 0,
			sanity_absent: 0, missing_required: 0, required_not_scanned: 0, vacuous: true, spec_errors: 0,
		},
		expected: [], unexpected: [], violations: [], absentSanity: [],
		missing_required: [], required_not_scanned: [], expected_missing: [],
	};
}

export function scan(distDir, spec, mode = "acceptance") {
	const report = baseReport(distDir, mode);
	const coverage = report.coverage;
	const specErrors = validateSpec(spec);
	if (!MODES.has(mode)) specErrors.push(`mode: unsupported "${mode}" (acceptance|baseline)`);
	if (specErrors.length > 0) {
		report.spec_errors = specErrors;
		report.summary.spec_errors = specErrors.length;
		return report;
	}

	let rootReal;
	try {
		const st = lstatSync(distDir);
		coverage.root_symlink = st.isSymbolicLink();
		if (coverage.root_symlink) return report; // symlinked root is not a trustworthy scan root
		rootReal = realpathSync(distDir);
		if (!statSync(rootReal).isDirectory()) { coverage.root_readable = false; return report; }
	} catch {
		coverage.root_readable = false;
		return report;
	}

	let walked = [];
	try { walked = [...walk(rootReal)]; } catch { coverage.root_readable = false; return report; }

	const hits = [];
	const scannedSet = new Set();
	const relOf = (p) => relative(rootReal, p).split(sep).join("/");

	for (const entry of walked) {
		const rel = relOf(entry.path);
		let readPath = entry.path;
		if (entry.symlink) {
			coverage.symlinks.push(rel);
			coverage.total_files++;
			if (!spec.allow_symlinks) continue; // gap => INCOMPLETE, never silently skipped
			try { readPath = realpathSync(entry.path); } catch (err) {
				coverage.read_failed.push({ file: rel, error: String(err?.code ?? err) });
				continue;
			}
			const rr = relative(rootReal, readPath).split(sep).join("/");
			if (rr === "" || rr === ".." || rr.startsWith("../") || isAbsolute(rr)) {
				coverage.symlink_escape.push(rel);
				continue;
			}
		} else {
			coverage.total_files++;
		}

		let raw;
		try { raw = readFileSync(readPath); } catch (err) {
			coverage.read_failed.push({ file: rel, error: String(err?.code ?? err) });
			continue;
		}
		if (raw.length === 0) { coverage.zero_byte_files.push(rel); continue; }

		let content = raw;
		let klass = "text";
		if (raw.length >= 2 && raw[0] === 0x1f && raw[1] === 0x8b) {
			try { content = gunzipSync(raw); klass = "gzip"; coverage.gzip_inflated_ok++; } catch (err) {
				coverage.gzip_failed.push({ file: rel, error: String(err?.code ?? err) });
				continue;
			}
		} else {
			const ext = extname(rel).toLowerCase();
			if (BINARY_EXT.has(ext) || looksBinary(raw)) {
				klass = "binary";
				coverage.binary_skipped.count++;
				const k = ext || "(none)";
				coverage.binary_skipped.by_ext[k] = (coverage.binary_skipped.by_ext[k] ?? 0) + 1;
			} else coverage.text_scanned++;
		}
		if (klass === "binary") continue;
		scannedSet.add(rel);
		coverage.scanned.push(rel);
		for (const [label, needle] of Object.entries(spec.markers)) {
			if (content.includes(needle)) hits.push({ marker: label, file: rel, class: klass });
		}
	}

	const matchSurface = (h, list) => list.some((s) => globToRe(s).test(h.file));
	const unexpected = [];
	const expected = [];
	const violations = [];
	const absentSanity = [];
	const forbidden = new Set(spec.forbidden ?? []);
	for (const h of hits) {
		if (forbidden.has(h.marker)) {
			const ef = (spec.expected_failures ?? []).find((x) => x.marker === h.marker && matchSurface(h, x.surfaces));
			if (ef && mode === "baseline") expected.push(h);
			else unexpected.push(h);
		} else {
			const ap = (spec.allowed_public ?? []).find((x) => x.marker === h.marker);
			if (!ap || !matchSurface(h, ap.surfaces)) violations.push({ ...h, why: "outside declared public surfaces" });
		}
	}
	for (const m of spec.must_appear ?? []) {
		const name = typeof m === "string" ? m : m.marker;
		const ok = typeof m === "string"
			? hits.some((h) => h.marker === name)
			: hits.some((h) => h.marker === name && matchSurface(h, m.surfaces));
		if (!ok) absentSanity.push(typeof m === "string" ? name : `${name}@[${m.surfaces.join(",")}]`);
	}

	// Required artifacts: exist, stay inside root, and were actually text-scanned.
	const missingRequired = [];
	const requiredNotScanned = [];
	for (const p of spec.required_files ?? []) {
		const target = resolve(rootReal, p);
		const relTarget = relative(rootReal, target).split(sep).join("/");
		if (relTarget === "" || relTarget === ".." || relTarget.startsWith("../") || isAbsolute(relTarget)) {
			missingRequired.push(`${p} (escape)`);
			continue;
		}
		let st;
		try { st = statSync(target); } catch { missingRequired.push(p); continue; }
		if (!st.isFile()) { missingRequired.push(p); continue; }
		if (st.size === 0) { missingRequired.push(`${p} (zero-byte)`); continue; }
		if (!scannedSet.has(p)) requiredNotScanned.push(p);
	}

	// Baseline expectations must actually reproduce; a silent miss invalidates the baseline claim.
	const expectedMissing = [];
	for (const e of spec.expected_failures ?? []) {
		if (!hits.some((h) => h.marker === e.marker && matchSurface(h, e.surfaces))) {
			expectedMissing.push(`${e.marker}@[${e.surfaces.join(",")}]`);
		}
	}

	const vacuous = coverage.text_scanned + coverage.gzip_inflated_ok === 0;
	const symlinkGap = coverage.symlinks.length > 0 && !spec.allow_symlinks;
	const incomplete =
		!coverage.root_readable || coverage.root_symlink || vacuous || symlinkGap ||
		coverage.symlink_escape.length > 0 ||
		coverage.read_failed.length + coverage.gzip_failed.length > 0 ||
		(mode === "baseline" && expectedMissing.length > 0);
	const failed =
		unexpected.length + violations.length + absentSanity.length +
		missingRequired.length + requiredNotScanned.length > 0;

	let status;
	let exit;
	if (incomplete) { status = "INCOMPLETE"; exit = 2; }
	else if (failed) { status = "FAIL"; exit = 1; }
	else if (mode === "baseline" && expected.length > 0) { status = "BASELINE"; exit = 3; }
	else { status = "PASS"; exit = 0; }

	report.status = status;
	report.exit_code = exit;
	coverage.accounted_files =
		coverage.text_scanned + coverage.gzip_inflated_ok + coverage.binary_skipped.count +
		coverage.gzip_failed.length + coverage.read_failed.length +
		coverage.zero_byte_files.length + coverage.symlinks.length;
	report.not_verified.binary_files_not_scanned = coverage.binary_skipped;
	report.not_verified.reasons = spec.binary_unverified_reasons ?? {};
	report.summary = {
		hits: hits.length,
		expected_known_defect_hits: expected.length,
		unexpected_hits: unexpected.length,
		allowed_violations: violations.length,
		sanity_absent: absentSanity.length,
		missing_required: missingRequired.length,
		required_not_scanned: requiredNotScanned.length,
		vacuous,
		spec_errors: 0,
	};
	report.expected = expected;
	report.unexpected = unexpected;
	report.violations = violations;
	report.absentSanity = absentSanity;
	report.missing_required = missingRequired;
	report.required_not_scanned = requiredNotScanned;
	report.expected_missing = expectedMissing;
	return report;
}

const realOrSelf = (p) => { try { return realpathSync(p); } catch { return resolve(p); } };

if (process.argv[1] && realOrSelf(process.argv[1]) === realOrSelf(fileURLToPath(import.meta.url))) {
	const a = process.argv.slice(2);
	const usage = "usage: node scan-leaks-v2.mjs <dist> --spec <spec.json> [--mode acceptance|baseline] [--json out.json]";
	const known = new Set(["--spec", "--mode", "--json"]);
	let badArgs = false;
	for (let i = 0; i < a.length; i++) {
		if (a[i].startsWith("--")) {
			if (!known.has(a[i])) badArgs = true;
			else if (i + 1 >= a.length || a[i + 1].startsWith("--")) badArgs = true;
		}
	}
	const dist = a[0];
	const specPath = a.includes("--spec") ? a[a.indexOf("--spec") + 1] : null;
	const mode = a.includes("--mode") ? a[a.indexOf("--mode") + 1] : "acceptance";
	const jsonOut = a.includes("--json") ? a[a.indexOf("--json") + 1] : null;
	if (!dist || !specPath || badArgs || !MODES.has(mode)) {
		console.error(usage);
		process.exit(64);
	}
	let spec;
	try { spec = JSON.parse(readFileSync(specPath, "utf8")); } catch (err) {
		console.error(`spec: cannot read/parse ${specPath}: ${String(err?.message ?? err)}`);
		process.exit(2);
	}
	const report = scan(dist, spec, mode);
	const out = JSON.stringify(report, null, 1);
	if (jsonOut) writeFileSync(jsonOut, out);
	console.log(out);
	process.exit(report.exit_code);
}
