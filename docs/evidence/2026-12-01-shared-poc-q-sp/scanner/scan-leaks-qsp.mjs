#!/usr/bin/env node
// Q-SP scanner v7 (strict mandatory-coverage successor to v6), derived from the frozen R11
// P11 D2 scanner v3 in research/r11@abe3409f docs/evidence/2026-11-30-r11/scan-leaks-v2.mjs
// (sha256 77504fba8f01700a4c604d61b7e2f53a5ceceffd705d70aa6a5514f4a60dd983).
// Exit codes: 0 = PASS | 1 = FAIL | 2 = INCOMPLETE | 3 = BASELINE. CLI usage errors = 64.
// v6: archive/compressed containers count as scanned only with nonempty text payload;
// empty/directory-only/binary-only archives stay empty/binary; tar records, metadata and
// directories are accounted; termination/padding/directory/long-name validation is strict.
// v5/v6 retained as scan-leaks-qsp-v5.mjs and scan-leaks-qsp-v6.mjs. Archives precede
// required surfaces require actual scan coverage; controls use ALL/ANY; spec/CLI strict.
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
const SPEC_KEYS = new Set([
	"markers", "forbidden", "must_appear", "allowed_public", "expected_failures",
	"required_files", "allow_symlinks", "marker_fields", "forbidden_fields",
	"field_allowlist", "required_surfaces", "forbidden_paths", "binary_assets",
	"binary_unverified_reasons",
]);
const LIMITS = {
	maxArchiveBytes: 128 * 1024 * 1024,
	maxArchiveEntries: 10000,
	maxEntryBytes: 64 * 1024 * 1024,
	maxInflatedBytes: 64 * 1024 * 1024,
};
// Ordinary opaque assets: counted and disclosed as NOT_VERIFIED. Archives are never here.
const BINARY_EXT = new Set([
	".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".ico", ".bmp",
	".woff", ".woff2", ".ttf", ".otf", ".eot", ".mp3", ".mp4", ".webm", ".wav",
	".pdf",
]);
const ARCHIVE_EXT = new Set([
	".zip", ".rar", ".7z", ".tar", ".tgz", ".gz", ".zst", ".br",
	".bz2", ".xz", ".lz4", ".lzma", ".cab", ".iso",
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

const pathMatches = (rel, globs) => (globs ?? []).some((g) => globToRe(g).test(rel));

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
const is7z = (b) => b.length >= 6 && b[0] === 0x37 && b[1] === 0x7a && b[2] === 0xbc && b[3] === 0xaf && b[4] === 0x27 && b[5] === 0x1c;
const isRar = (b) => b.length >= 4 && b.subarray(0, 4).toString("latin1") === "Rar!";
const isBzip2 = (b) => b.length >= 3 && b[0] === 0x42 && b[1] === 0x5a && b[2] === 0x68;
const isXz = (b) => b.length >= 6 && b[0] === 0xfd && b[1] === 0x37 && b[2] === 0x7a && b[3] === 0x58 && b[4] === 0x5a && b[5] === 0x00;
const isCab = (b) => b.length >= 4 && b.subarray(0, 4).toString("latin1") === "MSCF";
const isLz4 = (b) => b.length >= 4 && b[0] === 0x04 && b[1] === 0x22 && b[2] === 0x4d && b[3] === 0x18;
const isTarMagic = (b) => b.length >= 512 && b.subarray(257, 262).toString("latin1") === "ustar";
const looksLikeTar = (b) => isTarMagic(b) || (b.length >= 1024 && b.subarray(0, 1024).every((x) => x === 0));

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const normRel = (p) => posix.normalize(String(p).replace(/\\/g, "/"));
const cstr = (b, off, len) => b.subarray(off, off + len).toString("utf8").replace(/\0.*$/s, "").trim();
const isOctal = (s) => /^[0-7]+$/.test(s);

function unsafePath(name) {
	if (!name || name.includes("\0")) return true;
	if (isAbsolute(name) || /^[A-Za-z]:/.test(name)) return true;
	if (name.includes("\\")) return true;
	const n = normRel(name);
	return n === ".." || n.startsWith("../");
}

function tarHeaderValid(h) {
	const raw = cstr(h, 148, 8);
	if (!isOctal(raw)) return false;
	const stored = Number.parseInt(raw, 8);
	let sum = 0;
	for (let i = 0; i < 512; i++) sum += i >= 148 && i < 156 ? 32 : h[i];
	return sum === stored;
}

function tarSize(h) {
	const raw = cstr(h, 124, 12);
	if (raw === "") throw new Error("empty tar entry size field");
	if (!isOctal(raw)) throw new Error("invalid tar entry size field");
	const size = Number.parseInt(raw, 8);
	if (!Number.isSafeInteger(size) || size > LIMITS.maxEntryBytes) {
		throw new Error("tar entry exceeds the configured size limit");
	}
	return size;
}

// Narrow ustar/GNU-longname reader. It rejects PAX, hardlink, symlink, sparse,
// unknown/duplicate records, nonzero directory payloads, unsafe directory names,
// incomplete termination and non-zero padding. All headers, including metadata and
// directory records, count against the resource bound.
export function parseTar(buf) {
	if (buf.length > LIMITS.maxArchiveBytes) throw new Error("archive exceeds the configured size limit");
	const entries = [];
	const records = [];
	const names = new Set();
	let directories = 0;
	let metadata = 0;
	let longName = null;
	let longNamePending = false;
	let terminated = false;
	let off = 0;
	while (off + 512 <= buf.length) {
		const h = buf.subarray(off, off + 512);
		if (h.every((b) => b === 0)) {
			terminated = true;
			if (off + 1024 > buf.length) throw new Error("incomplete tar terminator");
			if (!buf.subarray(off + 512, off + 1024).every((b) => b === 0)) {
				throw new Error("incomplete tar terminator");
			}
			for (let i = off + 1024; i < buf.length; i += 512) {
				if (!buf.subarray(i, Math.min(i + 512, buf.length)).every((b) => b === 0)) {
					throw new Error("non-zero data after tar terminator");
				}
			}
			break;
		}
		if (!tarHeaderValid(h)) throw new Error("invalid tar header checksum");
		const prefix = cstr(h, 345, 155);
		const short = cstr(h, 0, 100);
		const rawName = prefix ? `${prefix}/${short}` : short;
		if (!rawName) throw new Error("empty tar record name");
		const size = tarSize(h);
		const type = String.fromCharCode(h[156] || 0x30);
		const dataStart = off + 512;
		if (dataStart + size > buf.length) throw new Error("truncated tar entry payload");
		const padded = Math.ceil(size / 512) * 512;
		if (dataStart + padded > buf.length) throw new Error("truncated tar entry padding");
		if (!buf.subarray(dataStart + size, dataStart + padded).every((b) => b === 0)) {
			throw new Error("non-zero tar entry padding");
		}
		records.push({ name: rawName, type, size });
		if (records.length > LIMITS.maxArchiveEntries) throw new Error("archive exceeds the record limit");

		if (type === "L") {
			if (longNamePending) throw new Error("orphan or repeated GNU long-name record");
			if (size === 0) throw new Error("empty GNU long-name record");
			longName = buf.subarray(dataStart, dataStart + size).toString("utf8").replace(/\0+$/s, "");
			if (!longName) throw new Error("empty GNU long-name record");
			longNamePending = true;
			metadata++;
		} else if (type === "0" || type === "\0" || type === "7") {
			const name = longNamePending ? longName : rawName;
			longName = null;
			longNamePending = false;
			if (names.has(name)) throw new Error(`duplicate tar entry name: ${name}`);
			names.add(name);
			entries.push({ name, data: buf.subarray(dataStart, dataStart + size), size });
		} else if (type === "5") {
			if (longNamePending) throw new Error("orphan GNU long-name record before directory");
			if (size !== 0) throw new Error("non-zero directory payload");
			if (unsafePath(rawName)) throw new Error("unsafe directory name");
			if (names.has(rawName)) throw new Error(`duplicate tar directory name: ${rawName}`);
			names.add(rawName);
			directories++;
		} else if (type === "x" || type === "g") {
			throw new Error("PAX extended headers are unsupported");
		} else if (type === "K") {
			throw new Error("GNU long-link records are unsupported");
		} else if (type === "1") {
			throw new Error("tar hardlinks are unsupported");
		} else if (type === "2") {
			throw new Error("tar symlinks are unsupported");
		} else if (type === "S") {
			throw new Error("tar sparse entries are unsupported");
		} else {
			throw new Error(`unsupported tar entry type '${type}'`);
		}
		off = dataStart + padded;
	}
	if (!terminated) throw new Error("missing tar terminator");
	if (longNamePending) throw new Error("orphan GNU long-name record");
	return { entries, records, directories, metadata };
}

function classifyArchive(buf, name) {
	const ext = extname(name).toLowerCase();
	if (isGzip(buf)) return "gzip";
	if (isZip(buf)) return "zip";
	if (is7z(buf)) return "7z";
	if (isRar(buf)) return "rar";
	if (isZstd(buf)) return "zstd";
	if (isBzip2(buf)) return "bzip2";
	if (isXz(buf)) return "xz";
	if (isCab(buf)) return "cab";
	if (isLz4(buf)) return "lz4";
	if (looksLikeTar(buf) || ext === ".tar") return "tar";
	if (ext === ".br") return "brotli";
	if (ARCHIVE_EXT.has(ext)) return ext;
	return null;
}

function validateGlob(where, value, errors) {
	if (typeof value !== "string" || value.length === 0) return errors.push(`${where}: must be a non-empty string`);
	if (value.includes("\0")) return errors.push(`${where}: NUL byte`);
	if (value.includes("\\")) return errors.push(`${where}: backslash separator`);
	if (isAbsolute(value) || /^[A-Za-z]:/.test(value)) return errors.push(`${where}: absolute path`);
	const n = normRel(value);
	if (n === ".." || n.startsWith("../") || value.includes("/../") || value.startsWith("../")) {
		errors.push(`${where}: path escape`);
	}
}

// Fail-closed spec validation: any error means the scan cannot be trusted (INCOMPLETE).
export function validateSpec(spec) {
	const errors = [];
	if (!isObj(spec)) return ["spec: not an object"];
	for (const key of Object.keys(spec)) if (!SPEC_KEYS.has(key)) errors.push(`spec: unknown field "${key}"`);
	const markers = spec.markers;
	if (!isObj(markers) || Object.keys(markers).length === 0) {
		errors.push("markers: must be a non-empty object");
	} else {
		const values = new Set();
		for (const [k, v] of Object.entries(markers)) {
			if (typeof v !== "string" || v.length === 0) errors.push(`markers.${k}: must be a non-empty string`);
			else if (values.has(v)) errors.push(`markers.${k}: duplicate marker value`);
			else values.add(v);
		}
	}
	const names = new Set(isObj(markers) ? Object.keys(markers) : []);
	const ref = (where, name) => {
		if (typeof name !== "string" || !names.has(name)) errors.push(`${where}: unknown marker "${name}"`);
	};
	const markerFields = isObj(spec.marker_fields) ? spec.marker_fields : {};
	const forbiddenFields = new Set(Array.isArray(spec.forbidden_fields) ? spec.forbidden_fields : []);
	const fieldVocabulary = new Set([...Object.values(markerFields), ...forbiddenFields]);
	if (spec.marker_fields !== undefined) {
		if (!isObj(spec.marker_fields)) errors.push("marker_fields: must be an object");
		else for (const [k, v] of Object.entries(spec.marker_fields)) {
			ref("marker_fields", k);
			if (typeof v !== "string" || v.length === 0) errors.push(`marker_fields.${k}: must be a non-empty string`);
		}
	}
	if (spec.forbidden_fields !== undefined) {
		if (!Array.isArray(spec.forbidden_fields)) errors.push("forbidden_fields: must be an array");
		else for (const f of spec.forbidden_fields) {
			if (typeof f !== "string" || f.length === 0) errors.push("forbidden_fields: invalid field");
		}
	}
	const forbidden = new Set(Array.isArray(spec.forbidden) ? spec.forbidden : []);
	if (spec.forbidden !== undefined && !Array.isArray(spec.forbidden)) errors.push("forbidden: must be an array");
	else for (const f of spec.forbidden ?? []) ref("forbidden", f);
	const isForbidden = (marker) => forbidden.has(marker) ||
		(markerFields[marker] !== undefined && forbiddenFields.has(markerFields[marker]));
	const surfaces = (where, arr, allowEmpty = false) => {
		if (!Array.isArray(arr) || (!allowEmpty && arr.length === 0)) {
			return errors.push(`${where}: surfaces must be ${allowEmpty ? "an array" : "a non-empty array"}`);
		}
		for (const [i, s] of arr.entries()) validateGlob(`${where}[${i}]`, s, errors);
	};
	if (spec.must_appear !== undefined && !Array.isArray(spec.must_appear)) errors.push("must_appear: must be an array");
	else for (const [i, m] of (spec.must_appear ?? []).entries()) {
		if (typeof m === "string") { ref(`must_appear[${i}]`, m); if (isForbidden(m)) errors.push(`must_appear[${i}]: marker is forbidden`); continue; }
		if (!isObj(m)) { errors.push(`must_appear[${i}]: entry must be a marker name or object`); continue; }
		for (const k of Object.keys(m)) if (!["marker", "surfaces", "match", "justification"].includes(k)) errors.push(`must_appear[${i}]: unknown field "${k}"`);
		ref(`must_appear[${i}].marker`, m.marker);
		surfaces(`must_appear[${i}]`, m.surfaces);
		if (m.match !== undefined && !["all", "any"].includes(m.match)) errors.push(`must_appear[${i}].match: must be all or any`);
		if (m.match === "any" && (typeof m.justification !== "string" || m.justification.length === 0)) {
			errors.push(`must_appear[${i}]: match=any requires justification`);
		}
		if (isForbidden(m.marker)) errors.push(`must_appear[${i}]: marker is forbidden`);
	}
	if (spec.allowed_public !== undefined && !Array.isArray(spec.allowed_public)) errors.push("allowed_public: must be an array");
	else for (const [i, a] of (spec.allowed_public ?? []).entries()) {
		if (!isObj(a)) { errors.push(`allowed_public[${i}]: entry must be an object`); continue; }
		for (const k of Object.keys(a)) if (!["marker", "surfaces"].includes(k)) errors.push(`allowed_public[${i}]: unknown field "${k}"`);
		ref(`allowed_public[${i}].marker`, a.marker);
		surfaces(`allowed_public[${i}]`, a.surfaces);
		if (isForbidden(a.marker)) errors.push(`allowed_public[${i}]: marker is forbidden`);
	}
	if (spec.expected_failures !== undefined && !Array.isArray(spec.expected_failures)) errors.push("expected_failures: must be an array");
	else for (const [i, e] of (spec.expected_failures ?? []).entries()) {
		if (!isObj(e)) { errors.push(`expected_failures[${i}]: entry must be an object`); continue; }
		for (const k of Object.keys(e)) if (!["marker", "surfaces", "match", "justification", "defect", "note"].includes(k)) errors.push(`expected_failures[${i}]: unknown field "${k}"`);
		ref(`expected_failures[${i}].marker`, e.marker);
		surfaces(`expected_failures[${i}]`, e.surfaces);
		if (e.match !== undefined && !["all", "any"].includes(e.match)) errors.push(`expected_failures[${i}].match: must be all or any`);
		if (e.match === "any" && (typeof e.justification !== "string" || e.justification.length === 0)) {
			errors.push(`expected_failures[${i}]: match=any requires justification`);
		}
		if (!isForbidden(e.marker)) errors.push(`expected_failures[${i}]: marker is not forbidden`);
	}
	if (spec.required_files !== undefined && !Array.isArray(spec.required_files)) errors.push("required_files: must be an array");
	else for (const [i, p] of (spec.required_files ?? []).entries()) {
		if (typeof p !== "string" || p.length === 0) { errors.push(`required_files[${i}]: invalid entry`); continue; }
		if (p.includes("\0")) { errors.push(`required_files[${i}]: NUL byte`); continue; }
		if (isAbsolute(p) || /^[A-Za-z]:/.test(p)) { errors.push(`required_files[${i}]: absolute path`); continue; }
		const n = normRel(p);
		if (n === ".." || n.startsWith("../")) errors.push(`required_files[${i}]: path escape`);
		if (p.includes("\\")) errors.push(`required_files[${i}]: backslash separator`);
	}
	if (spec.field_allowlist !== undefined) {
		if (!Array.isArray(spec.field_allowlist)) errors.push("field_allowlist: must be an array");
		else for (const [i, rule] of spec.field_allowlist.entries()) {
			if (!isObj(rule)) { errors.push(`field_allowlist[${i}]: must be an object`); continue; }
			for (const k of Object.keys(rule)) if (!["surface", "fields"].includes(k)) errors.push(`field_allowlist[${i}]: unknown field "${k}"`);
			validateGlob(`field_allowlist[${i}].surface`, rule.surface, errors);
			if (!Array.isArray(rule.fields)) errors.push(`field_allowlist[${i}].fields: must be an array`);
			else for (const f of rule.fields) {
				if (typeof f !== "string" || f.length === 0) errors.push(`field_allowlist[${i}].fields: invalid field`);
				else if (!fieldVocabulary.has(f)) errors.push(`field_allowlist[${i}].fields: unknown field "${f}"`);
				else if (forbiddenFields.has(f)) errors.push(`field_allowlist[${i}].fields: forbidden field "${f}"`);
			}
		}
	}
	for (const key of ["required_surfaces", "forbidden_paths", "binary_assets"]) {
		if (spec[key] === undefined) continue;
		if (!Array.isArray(spec[key])) { errors.push(`${key}: must be an array`); continue; }
		for (const [i, p] of spec[key].entries()) {
			validateGlob(`${key}[${i}]`, p, errors);
			if (key === "binary_assets" && typeof p === "string" &&
				/\.(zip|rar|7z|tar|tgz|gz|zst|br|bz2|xz|lz4|lzma|cab|iso)(\*|$)/i.test(p)) {
				errors.push(`${key}[${i}]: archive/compression paths cannot be binary assets`);
			}
		}
	}
	if (spec.binary_unverified_reasons !== undefined && !isObj(spec.binary_unverified_reasons)) {
		errors.push("binary_unverified_reasons: must be an object");
	} else for (const [k, v] of Object.entries(spec.binary_unverified_reasons ?? {})) {
		if (typeof v !== "string" || v.length === 0) errors.push(`binary_unverified_reasons.${k}: must be a non-empty string`);
	}
	if (spec.allow_symlinks !== undefined && typeof spec.allow_symlinks !== "boolean") errors.push("allow_symlinks: must be boolean");
	return errors;
}

function baseReport(distDir, mode) {
	return {
		version: 7,
		mode,
		dist: distDir,
		status: "INCOMPLETE",
		exit_code: 2,
		spec_errors: [],
		coverage: {
			total_files: 0, text_scanned: 0, compressed_text_scanned: 0, gzip_inflated_ok: 0,
			gzip_failed: [], binary_skipped: { count: 0, by_ext: {} },
			archives_scanned: [], archive_entries_total: 0, archive_records_total: 0,
			archive_entries: { text: 0, binary: 0, unsupported: 0, empty: 0, rejected: 0 },
			archive_records: { regular: 0, directory: 0, metadata: 0 },
			empty_archives: [], directory_only_archives: [], empty_compressed_payloads: [],
			archive_binary: { count: 0, by_ext: {} },
			unsupported_artifacts: [], archive_escape: [],
			symlinks: [], symlinks_scanned: 0, symlink_escape: [], read_failed: [], zero_byte_files: [],
			scanned: [], root_symlink: false, root_readable: true,
			forbidden_paths_checked: 0, absence_controls: 0,
			dispositions: {
				text: 0, compressed_text: 0, archive: 0, binary: 0, unsupported: 0,
				unreadable: 0, empty: 0, rejected: 0, compressed_failed: 0,
			},
			accounted_files: 0, accounting_ok: false,
		},
		surface_coverage: [],
		not_verified: {
			binary_files_not_scanned: { count: 0, by_ext: {} },
			archive_binary_entries: { count: 0, by_ext: {} },
			reasons: {},
			note: "binary artifacts (incl. OG PNGs and archive-contained binaries) are counted, never scanned; visual text in images stays NOT_VERIFIED",
		},
		summary: {
			hits: 0, expected_known_defect_hits: 0, unexpected_hits: 0, allowed_violations: 0,
			sanity_absent: 0, missing_required: 0, required_not_scanned: 0,
			missing_surfaces: 0, unsatisfied_surfaces: 0, forbidden_present: 0,
			field_violations: 0, unsupported_artifacts: 0, vacuous: true, spec_errors: 0,
			accounting_ok: false,
		},
		incomplete_reasons: [],
		expected: [], unexpected: [], violations: [], absentSanity: [],
		missing_required: [], required_not_scanned: [], expected_missing: [],
		missing_surfaces: [], unsatisfied_surfaces: [], forbidden_present: [],
	};
}

function finish(report) {
	const c = report.coverage;
	c.accounted_files = Object.values(c.dispositions).reduce((a, b) => a + b, 0);
	const entrySum = Object.values(c.archive_entries).reduce((a, b) => a + b, 0);
	const recordSum = c.archive_records.regular + c.archive_records.directory + c.archive_records.metadata;
	c.accounting_ok = c.accounted_files === c.total_files &&
		entrySum === c.archive_entries_total && recordSum === c.archive_records_total;
	report.not_verified.binary_files_not_scanned = c.binary_skipped;
	report.not_verified.archive_binary_entries = c.archive_binary;
	report.summary.unsupported_artifacts = c.unsupported_artifacts.length;
	report.summary.accounting_ok = c.accounting_ok;
	return report;
}

export function incompleteReport(distDir, mode, reason, detail) {
	const report = baseReport(distDir, mode);
	report.incomplete_reasons = [reason];
	report.spec_errors = [detail];
	report.summary.spec_errors = 1;
	return finish(report);
}

export function scan(distDir, spec, mode = "acceptance", options = {}) {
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
	const topDisposition = new Map();
	const entryDisposition = new Map();
	const archiveEntries = new Map();
	const relOf = (p) => relative(rootReal, p).split(sep).join("/");
	const specFields = spec.marker_fields ?? {};
	const forbiddenFields = new Set(spec.forbidden_fields ?? []);
	const fieldAllow = spec.field_allowlist;
	const dispos = coverage.dispositions;

	const bump = (name) => { dispos[name]++; };
	const recordBinary = (ext, declared = false) => {
		coverage.binary_skipped.count++;
		const k = ext || "(none)";
		coverage.binary_skipped.by_ext[k] = (coverage.binary_skipped.by_ext[k] ?? 0) + 1;
		if (declared) {
			coverage.binary_skipped.by_ext[`${k}:declared`] =
				(coverage.binary_skipped.by_ext[`${k}:declared`] ?? 0) + 1;
		}
	};
	const recordArchiveBinary = (ext) => {
		coverage.archive_binary.count++;
		const k = ext || "(none)";
		coverage.archive_binary.by_ext[k] = (coverage.archive_binary.by_ext[k] ?? 0) + 1;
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
		if (buf.length > LIMITS.maxArchiveBytes) {
			unsupported(rel, "archive exceeds the configured size limit");
			return "unsupported";
		}
		let parsed;
		try { parsed = parseTar(buf); } catch (err) {
			unsupported(rel, `unreadable ${kind} archive: ${String(err?.message ?? err)}`);
			return "unsupported";
		}
		const { entries, records, directories, metadata } = parsed;
		coverage.archives_scanned.push({
			file: rel, kind, entries: entries.length, records: records.length, directories, metadata,
		});
		coverage.archive_entries_total += entries.length;
		coverage.archive_records_total += records.length;
		coverage.archive_records.regular += entries.length;
		coverage.archive_records.directory += directories;
		coverage.archive_records.metadata += metadata;
		archiveEntries.set(rel, []);
		let textEntries = 0;
		let binaryEntries = 0;
		let emptyEntries = 0;
		let unsupportedEntries = 0;
		let rejectedEntries = 0;
		for (const entry of entries) {
			const id = `${rel}!${entry.name}`;
			archiveEntries.get(rel).push(id);
			if (unsafePath(entry.name)) {
				coverage.archive_escape.push({ file: rel, entry: entry.name });
				entryDisposition.set(id, "rejected");
				coverage.archive_entries.rejected++;
				rejectedEntries++;
				continue;
			}
			if (entry.data.length === 0) {
				entryDisposition.set(id, "empty");
				coverage.archive_entries.empty++;
				emptyEntries++;
				continue;
			}
			const nested = classifyArchive(entry.data, entry.name);
			if (nested) {
				unsupported(id, `nested ${nested} archive requires explicit extraction`);
				entryDisposition.set(id, "unsupported");
				coverage.archive_entries.unsupported++;
				unsupportedEntries++;
				continue;
			}
			const eext = extname(entry.name).toLowerCase();
			if (BINARY_EXT.has(eext) || looksBinary(entry.data)) {
				recordArchiveBinary(eext);
				entryDisposition.set(id, "binary");
				coverage.archive_entries.binary++;
				binaryEntries++;
				continue;
			}
			recordText(id, entry.data, `${kind}-entry`);
			entryDisposition.set(id, "text");
			coverage.archive_entries.text++;
			textEntries++;
		}
		const complete = textEntries > 0 && binaryEntries === 0 &&
			emptyEntries === 0 && unsupportedEntries === 0 && rejectedEntries === 0;
		if (complete) scannedSet.add(rel);
		if (textEntries > 0) return "archive";
		if (binaryEntries > 0) return "binary";
		coverage.empty_archives.push({ file: rel, kind, records: records.length });
		if (directories > 0 && entries.length === 0) {
			coverage.directory_only_archives.push({ file: rel, kind, directories });
		}
		return "empty";
	};

	const processArtifact = (rel, raw) => {
		const ext = extname(rel).toLowerCase();
		const kind = classifyArchive(raw, rel);
		if (kind === "gzip") {
			let inflated;
			try {
				inflated = gunzipSync(raw, { maxOutputLength: LIMITS.maxInflatedBytes });
				coverage.gzip_inflated_ok++;
			} catch (err) {
				coverage.gzip_failed.push({ file: rel, error: String(err?.code ?? err) });
				return "compressed_failed";
			}
			if (inflated.length === 0) {
				coverage.empty_compressed_payloads.push(rel);
				return "empty";
			}
			const nested = classifyArchive(inflated, "");
			if (nested === "tar") return scanArchive(rel, inflated, "tar.gz");
			if (nested) {
				unsupported(rel, `nested ${nested} archive after gzip`);
				return "unsupported";
			}
			if (looksBinary(inflated)) {
				unsupported(rel, "gzip payload is binary and cannot be text-verified");
				return "unsupported";
			}
			recordText(rel, inflated, "gzip");
			return "compressed_text";
		}
		if (kind === "tar") return scanArchive(rel, raw, "tar");
		if (kind === "zstd") {
			if (options.decompressors?.zstd === false || typeof zlib.zstdDecompressSync !== "function") {
				unsupported(rel, "zstd decompressor unavailable");
				return "unsupported";
			}
			let inflated;
			try { inflated = zlib.zstdDecompressSync(raw, { maxOutputLength: LIMITS.maxInflatedBytes }); }
			catch (err) {
				unsupported(rel, `corrupt zstd: ${String(err?.code ?? err)}`);
				return "unsupported";
			}
			if (inflated.length === 0) {
				coverage.empty_compressed_payloads.push(rel);
				return "empty";
			}
			const nested = classifyArchive(inflated, "");
			if (nested === "tar") return scanArchive(rel, inflated, "tar.zst");
			if (nested) {
				unsupported(rel, `nested ${nested} archive after zstd`);
				return "unsupported";
			}
			if (looksBinary(inflated)) {
				unsupported(rel, "zstd payload is binary and cannot be text-verified");
				return "unsupported";
			}
			recordText(rel, inflated, "zstd");
			return "compressed_text";
		}
		if (kind === "brotli") {
			if (options.decompressors?.brotli === false) {
				unsupported(rel, "brotli decompressor unavailable");
				return "unsupported";
			}
			let inflated;
			try { inflated = brotliDecompressSync(raw, { maxOutputLength: LIMITS.maxInflatedBytes }); }
			catch (err) {
				unsupported(rel, `corrupt brotli: ${String(err?.code ?? err)}`);
				return "unsupported";
			}
			if (inflated.length === 0) {
				coverage.empty_compressed_payloads.push(rel);
				return "empty";
			}
			const nested = classifyArchive(inflated, "");
			if (nested === "tar") return scanArchive(rel, inflated, "tar.br");
			if (nested) {
				unsupported(rel, `nested ${nested} archive after brotli`);
				return "unsupported";
			}
			if (looksBinary(inflated)) {
				unsupported(rel, "brotli payload is binary and cannot be text-verified");
				return "unsupported";
			}
			recordText(rel, inflated, "brotli");
			return "compressed_text";
		}
		if (kind) {
			unsupported(rel, `unsupported archive/compression format: ${kind}`);
			return "unsupported";
		}
		if (BINARY_EXT.has(ext) || looksBinary(raw)) {
			recordBinary(ext, pathMatches(rel, spec.binary_assets));
			return "binary";
		}
		recordText(rel, raw, "text");
		return "text";
	};

	for (const entry of walked) {
		const rel = relOf(entry.path);
		allRels.push(rel);
		coverage.total_files++;
		let readPath = entry.path;
		if (entry.symlink) {
			coverage.symlinks.push(rel);
			if (!spec.allow_symlinks) {
				topDisposition.set(rel, "rejected");
				bump("rejected");
				continue;
			}
			try { readPath = realpathSync(entry.path); } catch (err) {
				coverage.read_failed.push({ file: rel, error: String(err?.code ?? err) });
				topDisposition.set(rel, "unreadable");
				bump("unreadable");
				continue;
			}
			const rr = relative(rootReal, readPath).split(sep).join("/");
			if (rr === "" || rr === ".." || rr.startsWith("../") || isAbsolute(rr)) {
				coverage.symlink_escape.push(rel);
				topDisposition.set(rel, "rejected");
				bump("rejected");
				continue;
			}
			coverage.symlinks_scanned++;
		}

		let raw;
		try { raw = readFileSync(readPath); } catch (err) {
			coverage.read_failed.push({ file: rel, error: String(err?.code ?? err) });
			topDisposition.set(rel, "unreadable");
			bump("unreadable");
			continue;
		}
		if (raw.length === 0) {
			coverage.zero_byte_files.push(rel);
			topDisposition.set(rel, "empty");
			bump("empty");
			continue;
		}
		const disposition = processArtifact(rel, raw);
		topDisposition.set(rel, disposition);
		bump(disposition);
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

	const controlMatches = (m) => {
		if (typeof m === "string") return hits.some((h) => h.marker === m);
		const mode = m.match ?? "all";
		const matched = m.surfaces.map((s) => hits.some((h) => h.marker === m.marker && globToRe(s).test(h.file)));
		return mode === "any" ? matched.some(Boolean) : matched.every(Boolean);
	};
	for (const m of spec.must_appear ?? []) {
		if (!controlMatches(m)) {
			const name = typeof m === "string" ? m : `${m.marker}@[${m.surfaces.join(",")}]`;
			absentSanity.push(name);
		}
	}

	const artifactIds = [...allRels];
	for (const ids of archiveEntries.values()) artifactIds.push(...ids);
	const dispositionOf = (id) => entryDisposition.get(id) ?? topDisposition.get(id) ?? "other";
	const surfaceArtifacts = (glob) => {
		const matched = artifactIds.filter((id) => globToRe(glob).test(id));
		const expanded = new Set(matched);
		for (const id of matched) for (const child of archiveEntries.get(id) ?? []) expanded.add(child);
		return [...expanded];
	};
	const missingSurfaces = [];
	const unsatisfiedSurfaces = [];
	for (const s of spec.required_surfaces ?? []) {
		const ids = surfaceArtifacts(s);
		const counts = { scanned: 0, binary: 0, unsupported: 0, unreadable: 0, empty: 0, rejected: 0, other: 0 };
		for (const id of ids) {
			const d = dispositionOf(id);
			if (d === "text" || d === "compressed_text" || d === "archive") counts.scanned++;
			else if (d === "binary") counts.binary++;
			else if (d === "unsupported" || d === "compressed_failed") counts.unsupported++;
			else if (d === "unreadable") counts.unreadable++;
			else if (d === "empty") counts.empty++;
			else if (d === "rejected") counts.rejected++;
			else counts.other++;
		}
		let status;
		const unresolved = counts.binary + counts.unsupported + counts.unreadable + counts.empty + counts.rejected + counts.other;
		if (ids.length === 0) status = "MISSING";
		else if (counts.scanned === 0 && counts.empty === ids.length) status = "EMPTY";
		else if (counts.scanned === 0) status = "UNSCANNED";
		else if (unresolved > 0) status = "PARTIAL";
		else status = "SCANNED";
		report.surface_coverage.push({ surface: s, matched: ids.length, ...counts, status });
		if (status === "MISSING") missingSurfaces.push(s);
		if (status !== "SCANNED") unsatisfiedSurfaces.push(`${s}=${status}`);
	}

	const forbiddenPresent = [];
	for (const rel of artifactIds) if (pathMatches(rel, spec.forbidden_paths)) forbiddenPresent.push(rel);
	coverage.forbidden_paths_checked = (spec.forbidden_paths ?? []).length;
	coverage.absence_controls = coverage.forbidden_paths_checked;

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

	const expectedMissing = [];
	if (mode === "baseline") {
		for (const e of spec.expected_failures ?? []) {
			const matched = e.surfaces.map((s) => hits.some((h) => h.marker === e.marker && globToRe(s).test(h.file)));
			const ok = (e.match ?? "all") === "any" ? matched.some(Boolean) : matched.every(Boolean);
			if (!ok) expectedMissing.push(`${e.marker}@[${e.surfaces.join(",")}]`);
		}
	}

	coverage.text_scanned = dispos.text;
	coverage.compressed_text_scanned = dispos.compressed_text;
	coverage.accounted_files = Object.values(dispos).reduce((a, b) => a + b, 0);
	coverage.accounting_ok = coverage.accounted_files === coverage.total_files &&
		Object.values(coverage.archive_entries).reduce((a, b) => a + b, 0) === coverage.archive_entries_total &&
		coverage.archive_records.regular + coverage.archive_records.directory + coverage.archive_records.metadata ===
			coverage.archive_records_total;

	const vacuous = dispos.text + dispos.compressed_text + coverage.archive_entries.text === 0;
	const symlinkGap = coverage.symlinks.length > 0 && !spec.allow_symlinks;
	const reasons = report.incomplete_reasons;
	if (vacuous) reasons.push("vacuous_text_coverage");
	if (symlinkGap) reasons.push("symlink_not_allowed");
	if (coverage.symlink_escape.length > 0) reasons.push("symlink_escape");
	if (coverage.read_failed.length > 0) reasons.push("unreadable_files");
	if (coverage.gzip_failed.length > 0) reasons.push("corrupt_gzip");
	if (coverage.unsupported_artifacts.length > 0) reasons.push("unsupported_artifacts");
	if (coverage.archive_escape.length > 0) reasons.push("archive_path_escape");
	if (mode === "baseline" && (spec.expected_failures ?? []).length === 0) reasons.push("baseline_without_expectations");
	if (mode === "baseline" && expectedMissing.length > 0) reasons.push("baseline_expected_missing");
	const accountingOk = coverage.accounting_ok;
	if (!accountingOk) reasons.push("accounting_mismatch");

	const failed =
		unexpected.length + violations.length + absentSanity.length +
		missingRequired.length + requiredNotScanned.length +
		unsatisfiedSurfaces.length + forbiddenPresent.length > 0;

	let status;
	let exit;
	if (reasons.length > 0) { status = "INCOMPLETE"; exit = 2; }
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
		unsatisfied_surfaces: unsatisfiedSurfaces.length,
		forbidden_present: forbiddenPresent.length,
		field_violations: violations.length,
		unsupported_artifacts: coverage.unsupported_artifacts.length,
		vacuous,
		spec_errors: 0,
		accounting_ok: accountingOk,
	};
	report.expected = expected;
	report.unexpected = unexpected;
	report.violations = violations;
	report.absentSanity = absentSanity;
	report.missing_required = missingRequired;
	report.required_not_scanned = requiredNotScanned;
	report.expected_missing = expectedMissing;
	report.missing_surfaces = missingSurfaces;
	report.unsatisfied_surfaces = unsatisfiedSurfaces;
	report.forbidden_present = forbiddenPresent;
	return finish(report);
}

const realOrSelf = (p) => { try { return realpathSync(p); } catch { return resolve(p); } };

function parseCli(argv) {
	const known = new Set(["--spec", "--mode", "--json"]);
	const opts = {};
	const positionals = [];
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (a.startsWith("--")) {
			if (!known.has(a)) return { error: `unknown option ${a}` };
			if (opts[a] !== undefined) return { error: `duplicate option ${a}` };
			if (i + 1 >= argv.length || argv[i + 1].startsWith("--")) return { error: `missing value for ${a}` };
			opts[a] = argv[++i];
		} else positionals.push(a);
	}
	if (positionals.length !== 1) return { error: "expected exactly one dist directory" };
	if (opts["--spec"] === undefined) return { error: "missing --spec" };
	const mode = opts["--mode"] ?? "acceptance";
	if (!MODES.has(mode)) return { error: `invalid mode ${mode}` };
	return { dist: positionals[0], specPath: opts["--spec"], mode, jsonOut: opts["--json"] ?? null };
}

function emit(report, jsonOut) {
	let out;
	try { out = JSON.stringify(report, null, 1); }
	catch (err) { out = JSON.stringify(incompleteReport(report.dist, report.mode, "report_encode_failed", String(err))); }
	if (jsonOut) {
		try { writeFileSync(jsonOut, out); }
		catch {
			report.status = "INCOMPLETE";
			report.exit_code = 2;
			if (!report.incomplete_reasons.includes("report_write_failed")) report.incomplete_reasons.push("report_write_failed");
			report.summary.accounting_ok = false;
			out = JSON.stringify(report, null, 1);
		}
	}
	console.log(out);
	return report.exit_code;
}

if (process.argv[1] && realOrSelf(process.argv[1]) === realOrSelf(fileURLToPath(import.meta.url))) {
	const parsed = parseCli(process.argv.slice(2));
	const usage = "usage: node scan-leaks-qsp.mjs <dist> --spec <spec.json> [--mode acceptance|baseline] [--json out.json]";
	if (parsed.error) {
		console.error(`${usage}\n${parsed.error}`);
		process.exit(64);
	}
	let text;
	try { text = readFileSync(parsed.specPath, "utf8"); } catch (err) {
		const report = incompleteReport(parsed.dist, parsed.mode, "spec_unreadable", `cannot read ${parsed.specPath}: ${String(err?.message ?? err)}`);
		process.exit(emit(report, parsed.jsonOut));
	}
	let spec;
	try { spec = JSON.parse(text); } catch (err) {
		const report = incompleteReport(parsed.dist, parsed.mode, "spec_parse_error", `cannot parse ${parsed.specPath}: ${String(err?.message ?? err)}`);
		process.exit(emit(report, parsed.jsonOut));
	}
	const report = scan(parsed.dist, spec, parsed.mode);
	process.exit(emit(report, parsed.jsonOut));
}
