#!/usr/bin/env node
// R11 acceptance scanner v2 — deterministic leak-scan of a built dist/ against a marker spec.
// Exit codes: 0 = PASS (no violations) | 1 = FAIL | 2 = INCOMPLETE (unreadable/uninflatable
// files, missing/empty dist, zero text scanned, symlinks — reported, never silently skipped)
// | 3 = BASELINE (expected known-defect hits present in baseline mode, nothing unexpected).
// Gates added in P11 (strictly tighter, exit codes unchanged): required_files must exist (else FAIL),
// and a vacuous scan (no files / no text) is INCOMPLETE instead of PASS.
// Usage: node scan-leaks-v2.mjs <distDir> --spec spec.json [--mode acceptance|baseline] [--json out.json]
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, extname, relative, sep, resolve } from "node:path";
import { gunzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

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

export function scan(distDir, spec, mode = "acceptance") {
	const coverage = {
		total_files: 0,
		text_scanned: 0,
		gzip_inflated_ok: 0,
		gzip_failed: [],
		binary_skipped: { count: 0, by_ext: {} },
		symlinks: [],
		read_failed: [],
	};
	const missingRequired = (spec.required_files ?? []).filter((p) => {
		try { return !statSync(join(distDir, p)).isFile(); } catch { return true; }
	});
	let walked = [];
	let dirReadable = true;
	try { walked = [...walk(distDir)]; } catch { dirReadable = false; }
	const hits = [];
	for (const entry of walked) {
		if (entry.symlink) { coverage.symlinks.push(relative(distDir, entry.path).split(sep).join("/")); continue; }
		coverage.total_files++;
		const rel = relative(distDir, entry.path).split(sep).join("/");
		let raw;
		try { raw = readFileSync(entry.path); }
		catch (err) { coverage.read_failed.push({ file: rel, error: String(err?.code ?? err) }); continue; }
		let content = raw;
		let klass = "text";
		if (raw.length >= 2 && raw[0] === 0x1f && raw[1] === 0x8b) {
			try { content = gunzipSync(raw); klass = "gzip"; coverage.gzip_inflated_ok++; }
			catch (err) {
				coverage.gzip_failed.push({ file: rel, error: String(err?.code ?? err) });
				continue; // uninflatable => coverage gap; never claim CLEAN over it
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
		if (klass === "binary") continue; // counted, not scanned, reported as not-verified
		for (const [label, needle] of Object.entries(spec.markers)) {
			if (content.includes(needle)) hits.push({ marker: label, file: rel, class: klass });
		}
	}

	const matchSurface = (h, surfaces) => surfaces.some((s) => globToRe(s).test(h.file));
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
		if (!hits.some((h) => h.marker === m)) absentSanity.push(m);
	}

	const vacuous = coverage.total_files === 0 || coverage.text_scanned + coverage.gzip_inflated_ok === 0;
	const symlinkGap = coverage.symlinks.length > 0 && !spec.allow_symlinks;
	const incomplete =
		!dirReadable || coverage.read_failed.length + coverage.gzip_failed.length > 0 || vacuous || symlinkGap;
	let status;
	let exit;
	if (incomplete) { status = "INCOMPLETE"; exit = 2; }
	else if (unexpected.length || violations.length || absentSanity.length || missingRequired.length) { status = "FAIL"; exit = 1; }
	else if (mode === "baseline" && expected.length) { status = "BASELINE"; exit = 3; }
	else { status = "PASS"; exit = 0; }

	return {
		version: 2,
		mode,
		dist: distDir,
		status,
		exit_code: exit,
		coverage: {
			...coverage,
			accounted_files:
				coverage.text_scanned + coverage.gzip_inflated_ok + coverage.binary_skipped.count +
				coverage.gzip_failed.length + coverage.read_failed.length,
		},
		not_verified: {
			binary_files_not_scanned: coverage.binary_skipped,
			reasons: spec.binary_unverified_reasons ?? {},
			note: "binary artifacts (incl. OG PNGs) are counted, never scanned; visual text in images stays NOT_VERIFIED",
		},
		summary: {
			hits: hits.length,
			expected_known_defect_hits: expected.length,
			unexpected_hits: unexpected.length,
			allowed_violations: violations.length,
			sanity_absent: absentSanity.length,
			missing_required: missingRequired.length,
			vacuous,
		},
		expected,
		unexpected,
		violations,
		absentSanity,
		missing_required: missingRequired,
	};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const a = process.argv.slice(2);
	const dist = a[0];
	const specPath = a.includes("--spec") ? a[a.indexOf("--spec") + 1] : null;
	const mode = a.includes("--mode") ? a[a.indexOf("--mode") + 1] : "acceptance";
	const jsonOut = a.includes("--json") ? a[a.indexOf("--json") + 1] : null;
	if (!dist || !specPath) {
		console.error("usage: node scan-leaks-v2.mjs <dist> --spec <spec.json> [--mode acceptance|baseline] [--json out.json]");
		process.exit(64);
	}
	const spec = JSON.parse(readFileSync(specPath, "utf8"));
	const report = scan(dist, spec, mode);
	const out = JSON.stringify(report, null, 1);
	if (jsonOut) writeFileSync(jsonOut, out);
	console.log(out);
	process.exit(report.exit_code);
}
