#!/usr/bin/env node
// Q-SP scanner v4 (offline qualification build), derived from the frozen R11 P11 D2
// scanner v3 in research/r11@abe3409f docs/evidence/2026-11-30-r11/scan-leaks-v2.mjs
// (sha256 77504fba8f01700a4c604d61b7e2f53a5ceceffd705d70aa6a5514f4a60dd983).
// Exit codes: 0 = PASS | 1 = FAIL | 2 = INCOMPLETE | 3 = BASELINE. CLI usage errors = 64.
// Q-SP additions: per-surface public-field allowlists, required-surface positive controls,
// forbidden-path absence controls, archive/tarball scanning, explicit incomplete_reasons,
// unsupported-artifact detection. The v3 contracts (fail-closed spec/path validation,
// symlink/zero-byte/required-scan coverage, baseline expected-hit reporting) are preserved.
// Usage: node scan-leaks-qsp.mjs <distDir> --spec spec.json [--mode acceptance|baseline] [--json out.json]
import {
	readdirSync,
	readFileSync,
	writeFileSync,
	statSync,
	lstatSync,
	realpathSync,
} from "node:fs";
import { join, extname, relative, sep, resolve, isAbsolute, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync, brotliDecompressSync } from "node:zlib";
import * as zlib from "node:zlib";

const MODES = new Set(["acceptance", "baseline"]);

// Ordinary opaque assets: counted and disclosed as NOT_VERIFIED, never claimed CLEAN.
// Archives are intentionally excluded: they must be scanned or reported unsupported.
const BINARY_EXT = new Set([
	".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".ico", ".bmp",
	".woff", ".woff2", ".ttf", ".otf", ".eot", ".mp3", ".mp4", ".webm", ".wav",
	".pdf",
]);
const ARCHIVE_EXT = new Set([".zip", ".tar", ".tgz", ".7z", ".rar", ".zst", ".br"]);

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

const isGzip = (b) => b.length >= 2 && b[0] === 0x1f && b[1] === 0x8b;
const isZip = (b) => b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && (b[2] === 0x03 || b[2] === 0x05);
const isZstd = (b) => b.length >= 4 && b[0] === 0x28 && b[1] === 0xb5 && b[2] === 0x2f && b[3] === 0xfd;
const isTarMagic = (b) => b.length >= 512 && b.subarray(257, 262).toString("latin1") === "ustar";

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const normRel = (p) => posix.normalize(String(p).replace(/\\/g, "/"));
const cstr = (b, off, len) => b.subarray(off, off + len).toString("utf8").replace(/\0.*$/s, "").trim();

function unsafeArchivePath(name) {
	if (!name || name.includes("\0")) return true;
	if (isAbsolute(name) || /^[A-Za-z]:/.test(name)) return true;
	if (name.includes("\\")) return true;
	const n = normRel(name);
	return n === ".." || n.startsWith("../");
}

// Minimal POSIX/ustar reader for the tarball output boundary. It validates the header
// checksum, accepts regular files and GNU/PAX long names; malformed archives throw and
// become INCOMPLETE.
function tarHeaderValid(h) {
	const stored = Number.parseInt(cstr(h, 148, 8), 8);
	if (!Number.isFinite(stored)) return false;
	let sum = 0;
	for (let i = 0; i < 512; i++) sum += i >= 148 && i < 156 ? 32 : h[i];
	return sum === stored;
}

export function parseTar(buf) {
	const entries = [];
	let off = 0;
	let longName = null;
	while (off + 512 <= buf.length) {
		const h = buf.subarray(off, off + 512);
		if (h.every((b) => b === 0)) break;
		if (!tarHeaderValid(h)) throw new Error("invalid tar header checksum");
		const prefix = cstr(h, 345, 155);
		const short = cstr(h, 0, 100);
		const name = longName ?? (prefix ? `${prefix}/${short}` : short);
		longName = null;
		const rawSize = cstr(h, 124, 12);
		const size = rawSize ? Number.parseInt(rawSize, 8) : 0;
		if (!Number.isFinite(size) || size < 0) throw new Error("invalid tar entry size");
		const type = String.fromCharCode(h[156] || 0x30);
		const dataStart = off + 512;
		if (dataStart + size > buf.length) throw new Error("truncated tar entry");
		const padded = Math.ceil(size / 512) * 512;
		if (type === "L") {
			longName = buf.subarray(dataStart, dataStart + size).toString("utf8").replace(/\0+$/s, "");
		} else if (type === "0" || type === "\0" || type === "7" || type === "5") {
			if (type !== "5") entries.push({ name, data: buf.subarray(dataStart, dataStart + size), size });
		}
		off = dataStart + padded;
	}
	return entries;
}

const surfaceAllowed = (rel, glob) => globToRe(glob).test(rel);
const pathMatches = (rel, globs) => (globs ?? []).some((g) => surfaceAllowed(rel, g));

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
	if (spec.marker_fields !== undefined) {
		if (!isObj(spec.marker_fields)) errors.push("marker_fields: must be an object");
		else for (const [k, v] of Object.entries(spec.marker_fields)) {
			ref("marker_fields", k);
			if (typeof v !== "string" || v.length === 0) errors.push(`marker_fields.${k}: must be a non-empty string`);
		}
	}
	if (spec.forbidden_fields !== undefined && !Array.isArray(spec.forbidden_fields)) {
		errors.push("forbidden_fields: must be an array");
	} else for (const f of spec.forbidden_fields ?? []) {
		if (typeof f !== "string" || f.length === 0) errors.push("forbidden_fields: invalid field");
	}
	if (spec.field_allowlist !== undefined) {
		if (!Array.isArray(spec.field_allowlist)) errors.push("field_allowlist: must be an array");
		else for (const [i, rule] of spec.field_allowlist.entries()) {
			if (!isObj(rule)) { errors.push(`field_allowlist[${i}]: must be an object`); continue; }
			if (typeof rule.surface !== "string" || rule.surface.length === 0) errors.push(`field_allowlist[${i}].surface: invalid`);
			if (!Array.isArray(rule.fields)) errors.push(`field_allowlist[${i}].fields: must be an array`);
			else for (const f of rule.fields) if (typeof f !== "string" || f.length === 0) errors.push(`field_allowlist[${i}].fields: invalid`);
		}
	}
	for (const key of ["required_surfaces", "forbidden_paths", "binary_assets"]) {
		if (spec[key] === undefined) continue;
		if (!Array.isArray(spec[key])) { errors.push(`${key}: must be an array`); continue; }
		for (const p of spec[key]) {
			if (typeof p !== "string" || p.length === 0) { errors.push(`${key}: invalid entry`); continue; }
			if (p.includes("\0")) { errors.push(`${key}: NUL byte`); continue; }
			if (isAbsolute(p) || /^[A-Za-z]:/.test(p)) { errors.push(`${key}: absolute path "${p}"`); continue; }
			const n = normRel(p);
			if (n === ".." || n.startsWith("../")) errors.push(`${key}: path escape "${p}"`);
			if (p.includes("\\")) errors.push(`${key}: backslash separator "${p}"`);
		}
	}
	if (spec.allow_symlinks !== undefined && typeof spec.allow_symlinks !== "boolean") errors.push("allow_symlinks: must be boolean");
	return errors;
}

function baseReport(distDir, mode) {
	return {
		version: 4,
		mode,
		dist: distDir,
		status: "INCOMPLETE",
		exit_code: 2,
		spec_errors: [],
		coverage: {
			total_files: 0, text_scanned: 0, gzip_inflated_ok: 0, gzip_text_scanned: 0,
			gzip_failed: [], binary_skipped: { count: 0, by_ext: {} },
			archives_scanned: [], archive_entries_scanned: 0, archive_binary_entries: 0,
			unsupported_artifacts: [], archive_escape: [],
			symlinks: [], symlink_escape: [], read_failed: [], zero_byte_files: [],
			scanned: [], root_symlink: false, root_readable: true,
			forbidden_paths_checked: 0, absence_controls: 0,
			accounted_files: 0,
		},
		surface_coverage: [],
		not_verified: {
			binary_files_not_scanned: { count: 0, by_ext: {} },
			reasons: {},
			note: "binary artifacts (incl. OG PNGs) are counted, never scanned; visual text in images stays NOT_VERIFIED",
		},
		summary: {
			hits: 0, expected_known_defect_hits: 0, unexpected_hits: 0, allowed_violations: 0,
			sanity_absent: 0, missing_required: 0, required_not_scanned: 0,
			missing_surfaces: 0, forbidden_present: 0, field_violations: 0,
			unsupported_artifacts: 0, vacuous: true, spec_errors: 0,
		},
		incomplete_reasons: [],
		expected: [], unexpected: [], violations: [], absentSanity: [],
		missing_required: [], required_not_scanned: [], expected_missing: [],
		missing_surfaces: [], forbidden_present: [],
	};
}

function finish(report) {
	const c = report.coverage;
	c.accounted_files =
		c.text_scanned + c.gzip_text_scanned + c.archives_scanned.length +
		c.binary_skipped.count + c.unsupported_artifacts.length +
		c.gzip_failed.length + c.read_failed.length +
		c.zero_byte_files.length + c.symlinks.length;
	report.not_verified.binary_files_not_scanned = c.binary_skipped;
	report.summary.unsupported_artifacts = c.unsupported_artifacts.length;
	return report;
}

export function scan(distDir, spec, mode = "acceptance") {
	const report = baseReport(distDir, mode);
	const coverage = report.coverage;
	const specErrors = validateSpec(spec);
	if (!MODES.has(mode)) specErrors.push(`mode: unsupported "${mode}" (acceptance|baseline)`);
	if (specErrors.length > 0) {
		report.spec_errors = specErrors;
		report.incomplete_reasons.push("spec_invalid");
		report.summary.spec_errors = specErrors.length;
		return finish(report);
	}

	let rootReal;
	try {
		const st = lstatSync(distDir);
		coverage.root_symlink = st.isSymbolicLink();
		if (coverage.root_symlink) {
			report.incomplete_reasons.push("root_symlink");
			return finish(report);
		}
		rootReal = realpathSync(distDir);
		if (!statSync(rootReal).isDirectory()) {
			coverage.root_readable = false;
			report.incomplete_reasons.push("root_unreadable");
			return finish(report);
		}
	} catch {
		coverage.root_readable = false;
		report.incomplete_reasons.push("root_unreadable");
		return finish(report);
	}

	let walked = [];
	try { walked = [...walk(rootReal)]; } catch {
		coverage.root_readable = false;
		report.incomplete_reasons.push("root_unreadable");
		return finish(report);
	}

	const hits = [];
	const scannedSet = new Set();
	const allRels = [];
	const relOf = (p) => relative(rootReal, p).split(sep).join("/");
	const specFields = spec.marker_fields ?? {};
	const forbiddenFields = new Set(spec.forbidden_fields ?? []);
	const fieldAllow = spec.field_allowlist;

	const recordBinary = (ext, declared = false) => {
		coverage.binary_skipped.count++;
		const k = ext || "(none)";
		coverage.binary_skipped.by_ext[k] = (coverage.binary_skipped.by_ext[k] ?? 0) + 1;
		if (declared) {
			coverage.binary_skipped.by_ext[`${k}:declared`] =
				(coverage.binary_skipped.by_ext[`${k}:declared`] ?? 0) + 1;
		}
	};
	const recordText = (rel, content, klass) => {
		scannedSet.add(rel);
		coverage.scanned.push(rel);
		for (const [label, needle] of Object.entries(spec.markers)) {
			if (content.includes(needle)) hits.push({ marker: label, file: rel, class: klass });
		}
	};
	const unsupported = (file, reason) => coverage.unsupported_artifacts.push({ file, reason });

	const scanArchive = (rel, buf, kind) => {
		let entries;
		try { entries = parseTar(buf); } catch (err) {
			unsupported(rel, `unreadable ${kind} archive: ${String(err?.message ?? err)}`);
			return;
		}
		scannedSet.add(rel);
		coverage.archives_scanned.push({ file: rel, kind, entries: entries.length });
		for (const entry of entries) {
			const name = entry.name;
			if (unsafeArchivePath(name)) {
				coverage.archive_escape.push({ file: rel, entry: name });
				continue;
			}
			const id = `${rel}!${name}`;
			if (entry.data.length === 0) continue;
			const eext = extname(name).toLowerCase();
			if (isGzip(entry.data) || isZip(entry.data) || isZstd(entry.data) || isTarMagic(entry.data) ||
				ARCHIVE_EXT.has(eext)) {
				unsupported(id, "nested archive requires explicit extraction");
				continue;
			}
			if (BINARY_EXT.has(eext) || looksBinary(entry.data)) {
				coverage.archive_binary_entries++;
				continue;
			}
			coverage.archive_entries_scanned++;
			recordText(id, entry.data, `${kind}-entry`);
		}
	};

	for (const entry of walked) {
		const rel = relOf(entry.path);
		allRels.push(rel);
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

		const ext = extname(rel).toLowerCase();
		const declaredBinary = pathMatches(rel, spec.binary_assets);
		if (isGzip(raw)) {
			let inflated;
			try { inflated = gunzipSync(raw); coverage.gzip_inflated_ok++; } catch (err) {
				coverage.gzip_failed.push({ file: rel, error: String(err?.code ?? err) });
				continue;
			}
			if (isTarMagic(inflated)) scanArchive(rel, inflated, "tar.gz");
			else if (isZip(inflated) || isZstd(inflated)) unsupported(rel, "nested archive after gzip");
			else if (looksBinary(inflated)) {
				if (declaredBinary) recordBinary(ext, true);
				else unsupported(rel, "gzip payload is binary and cannot be text-verified");
			} else {
				coverage.gzip_text_scanned++;
				recordText(rel, inflated, "gzip");
			}
			continue;
		}
		if (isTarMagic(raw) || ext === ".tar") {
			scanArchive(rel, raw, "tar");
			continue;
		}
		if (isZip(raw) || ext === ".zip" || ext === ".7z" || ext === ".rar") {
			if (declaredBinary) recordBinary(ext, true);
			else unsupported(rel, "archive format has no offline text verifier");
			continue;
		}
		if (isZstd(raw) || ext === ".zst") {
			const zstd = zlib.zstdDecompressSync;
			if (typeof zstd !== "function") {
				if (declaredBinary) recordBinary(ext, true);
				else unsupported(rel, "zstd decompressor unavailable");
				continue;
			}
			try {
				const inflated = zstd(raw);
				if (isTarMagic(inflated)) scanArchive(rel, inflated, "tar.zst");
				else if (looksBinary(inflated)) unsupported(rel, "zstd payload is binary");
				else {
					coverage.gzip_text_scanned++;
					recordText(rel, inflated, "zstd");
				}
			} catch (err) {
				if (declaredBinary) recordBinary(ext, true);
				else unsupported(rel, `corrupt zstd: ${String(err?.code ?? err)}`);
			}
			continue;
		}
		if (ext === ".br") {
			if (declaredBinary) { recordBinary(ext, true); continue; }
			try {
				const inflated = brotliDecompressSync(raw);
				if (isTarMagic(inflated)) scanArchive(rel, inflated, "tar.br");
				else if (looksBinary(inflated)) unsupported(rel, "brotli payload is binary");
				else {
					coverage.gzip_text_scanned++;
					recordText(rel, inflated, "brotli");
				}
			} catch (err) {
				unsupported(rel, `corrupt brotli: ${String(err?.code ?? err)}`);
			}
			continue;
		}
		if (BINARY_EXT.has(ext) || looksBinary(raw)) {
			recordBinary(ext, declaredBinary);
			continue;
		}
		coverage.text_scanned++;
		recordText(rel, raw, "text");
	}

	const matchSurface = (h, list) => list.some((s) => globToRe(s).test(h.file));
	const unexpected = [];
	const expected = [];
	const violations = [];
	const absentSanity = [];
	const forbidden = new Set(spec.forbidden ?? []);
	for (const h of hits) {
		const field = specFields[h.marker];
		const fieldForbidden = field !== undefined && forbiddenFields.has(field);
		if (forbidden.has(h.marker) || fieldForbidden) {
			const ef = (spec.expected_failures ?? []).find((x) => x.marker === h.marker && matchSurface(h, x.surfaces));
			if (ef && mode === "baseline") expected.push(h);
			else unexpected.push(h);
			continue;
		}
		if (field !== undefined && fieldAllow) {
			const allowed = fieldAllow.some((r) => globToRe(r.surface).test(h.file) && r.fields.includes(field));
			if (!allowed) violations.push({ ...h, why: `field "${field}" outside declared surface allowlist` });
			continue;
		}
		const ap = (spec.allowed_public ?? []).find((x) => x.marker === h.marker);
		if (!ap || !matchSurface(h, ap.surfaces)) violations.push({ ...h, why: "outside declared public surfaces" });
	}
	for (const m of spec.must_appear ?? []) {
		const name = typeof m === "string" ? m : m.marker;
		const ok = typeof m === "string"
			? hits.some((h) => h.marker === name)
			: hits.some((h) => h.marker === name && matchSurface(h, m.surfaces));
		if (!ok) absentSanity.push(typeof m === "string" ? name : `${name}@[${m.surfaces.join(",")}]`);
	}

	// Required surfaces must actually be present, so a missing output family cannot pass by omission.
	const missingSurfaces = [];
	for (const s of spec.required_surfaces ?? []) {
		const matched = allRels.some((rel) => surfaceAllowed(rel, s));
		report.surface_coverage.push({ surface: s, matched });
		if (!matched) missingSurfaces.push(s);
	}

	// Removed/legacy surfaces must be absent; checking them is an explicit control, not a skip.
	const forbiddenPresent = [];
	for (const rel of allRels) {
		if (pathMatches(rel, spec.forbidden_paths)) forbiddenPresent.push(rel);
	}
	coverage.forbidden_paths_checked = (spec.forbidden_paths ?? []).length;
	coverage.absence_controls = coverage.forbidden_paths_checked;

	// Required artifacts: exist, stay inside root, and were actually text/archive-scanned.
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

	const vacuous = coverage.text_scanned + coverage.gzip_text_scanned + coverage.archive_entries_scanned === 0;
	const symlinkGap = coverage.symlinks.length > 0 && !spec.allow_symlinks;
	const reasons = report.incomplete_reasons;
	if (vacuous) reasons.push("vacuous_text_coverage");
	if (symlinkGap) reasons.push("symlink_not_allowed");
	if (coverage.symlink_escape.length > 0) reasons.push("symlink_escape");
	if (coverage.read_failed.length > 0) reasons.push("unreadable_files");
	if (coverage.gzip_failed.length > 0) reasons.push("corrupt_gzip");
	if (coverage.unsupported_artifacts.length > 0) reasons.push("unsupported_artifacts");
	if (coverage.archive_escape.length > 0) reasons.push("archive_path_escape");
	if (mode === "baseline" && expectedMissing.length > 0) reasons.push("baseline_expected_missing");
	const incomplete = reasons.length > 0;

	const fieldViolations = violations.length;
	const failed =
		unexpected.length + violations.length + absentSanity.length +
		missingRequired.length + requiredNotScanned.length +
		missingSurfaces.length + forbiddenPresent.length > 0;

	let status;
	let exit;
	if (incomplete) { status = "INCOMPLETE"; exit = 2; }
	else if (failed) { status = "FAIL"; exit = 1; }
	else if (mode === "baseline" && expected.length > 0) { status = "BASELINE"; exit = 3; }
	else { status = "PASS"; exit = 0; }

	report.status = status;
	report.exit_code = exit;
	report.not_verified.reasons = spec.binary_unverified_reasons ?? {};
	report.summary = {
		hits: hits.length,
		expected_known_defect_hits: expected.length,
		unexpected_hits: unexpected.length,
		allowed_violations: violations.length,
		sanity_absent: absentSanity.length,
		missing_required: missingRequired.length,
		required_not_scanned: requiredNotScanned.length,
		missing_surfaces: missingSurfaces.length,
		forbidden_present: forbiddenPresent.length,
		field_violations: fieldViolations,
		unsupported_artifacts: coverage.unsupported_artifacts.length,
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
	report.missing_surfaces = missingSurfaces;
	report.forbidden_present = forbiddenPresent;
	return finish(report);
}

const realOrSelf = (p) => { try { return realpathSync(p); } catch { return resolve(p); } };

if (process.argv[1] && realOrSelf(process.argv[1]) === realOrSelf(fileURLToPath(import.meta.url))) {
	const a = process.argv.slice(2);
	const usage = "usage: node scan-leaks-qsp.mjs <dist> --spec <spec.json> [--mode acceptance|baseline] [--json out.json]";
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
