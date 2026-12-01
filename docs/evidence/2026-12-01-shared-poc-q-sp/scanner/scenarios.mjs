// Q-SP synthetic qualification fixtures. These are deliberately NOT the canonical
// Q-FIXTURE suite: every marker and path is QSP-prefixed and self-contained, built in a
// throwaway temp directory, and never used as a product fixture.
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, writeFileSync, chmodSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { brotliCompressSync, gzipSync, zstdCompressSync } from "node:zlib";

export const MARKERS = {
	TITLE: "QSP-PUBLIC-TITLE-4D2A",
	DESC: "QSP-PUBLIC-DESC-9F1C",
	TAGS: "QSP-PUBLIC-TAG-7B3E",
	COVER: "QSP-PUBLIC-COVER-1A6D",
	BODY: "QSP-SECRET-BODY-8C4F",
	ATTACH: "QSP-SECRET-ATTACH-2E7B",
	LEGACY_BODY: "QSP-LEGACY-BODY-5D9A",
	LEGACY_PW: "QSP-LEGACY-PW-3F8C",
	LEGACY_ALBUM: "QSP-LEGACY-ALBUM-6E2B",
	LEGACY_COVER: "QSP-LEGACY-COVER-0C7D",
	LEGACY_TITLE: "QSP-LEGACY-TITLE-1A2B",
	LEGACY_URL: "QSP-LEGACY-URL-3C4D",
	LEGACY_DESC: "QSP-LEGACY-DESC-5E6F",
	LEGACY_TAGS: "QSP-LEGACY-TAGS-7A8B",
	LEGACY_FILENAME: "QSP-LEGACY-FILENAME-2B4D",
	LEGACY_MANIFEST: "QSP-LEGACY-MANIFEST-6F8A",
	LEGACY_ASSET: "QSP-LEGACY-ASSET-0D2E",
};

const clone = (v) => JSON.parse(JSON.stringify(v));

export const BASE_SPEC = {
	markers: MARKERS,
	forbidden: ["BODY", "ATTACH", "LEGACY_BODY", "LEGACY_PW", "LEGACY_ALBUM", "LEGACY_COVER",
		"LEGACY_TITLE", "LEGACY_URL", "LEGACY_DESC", "LEGACY_TAGS", "LEGACY_FILENAME", "LEGACY_MANIFEST", "LEGACY_ASSET"],
	forbidden_fields: ["body", "attachment", "legacy_body", "legacy_password", "legacy_asset",
		"legacy_title", "legacy_url", "legacy_description", "legacy_tags", "legacy_cover",
		"legacy_filename", "legacy_manifest"],
	marker_fields: {
		TITLE: "title",
		DESC: "description",
		TAGS: "tags",
		COVER: "cover",
		BODY: "body",
		ATTACH: "attachment",
		LEGACY_BODY: "legacy_body",
		LEGACY_PW: "legacy_password",
		LEGACY_ALBUM: "legacy_asset",
		LEGACY_COVER: "legacy_cover",
		LEGACY_TITLE: "legacy_title",
		LEGACY_URL: "legacy_url",
		LEGACY_DESC: "legacy_description",
		LEGACY_TAGS: "legacy_tags",
		LEGACY_FILENAME: "legacy_filename",
		LEGACY_MANIFEST: "legacy_manifest",
		LEGACY_ASSET: "legacy_asset",
	},
	field_allowlist: [
		{ surface: "index.html", fields: ["title", "description", "tags", "cover"] },
		{ surface: "posts/*/index.html", fields: ["title", "description", "tags", "cover"] },
		{ surface: "rss.xml", fields: ["title", "description"] },
		{ surface: "atom.xml", fields: ["title", "description"] },
		{ surface: "rss/index.html", fields: ["title", "description"] },
		{ surface: "atom/index.html", fields: ["title", "description"] },
		{ surface: "llms.txt", fields: ["title"] },
		{ surface: "llms-full.txt", fields: ["title", "description"] },
		{ surface: "pagefind/**", fields: ["title", "description"] },
		{ surface: "data/*.json", fields: ["title", "description"] },
		{ surface: "sitemap-0.xml", fields: [] },
		{ surface: "package*.tgz!**", fields: ["title", "description"] },
		{ surface: "bundle*.tar.gz!**", fields: ["title", "description"] },
	],
	required_surfaces: [
		"index.html",
		"rss.xml",
		"atom.xml",
		"llms.txt",
		"llms-full.txt",
		"pagefind/**",
		"sitemap-0.xml",
		"data/allPostMeta.json",
	],
	forbidden_paths: [
		"gallery/**",
		"albums/**",
		"memos/**",
		"legacy/**",
		"api/memos.json",
		"llms-encrypted/**",
		`**/*${MARKERS.LEGACY_FILENAME}**`,
		`**/*${MARKERS.LEGACY_MANIFEST}**`,
		`**/*${MARKERS.LEGACY_ASSET}**`,
	],
	required_files: [
		"index.html",
		"rss.xml",
		"atom.xml",
		"llms.txt",
		"pagefind/pagefind-entry.json",
		"sitemap-0.xml",
		"data/allPostMeta.json",
	],
	binary_assets: ["assets/**", "og/**"],
	binary_unverified_reasons: {
		"*.png": "Raster bytes counted; visual text and embedded URLs are NOT_VERIFIED without OCR",
		"*.woff2": "Font bytes counted; no text surface",
	},
	must_appear: [
		{ marker: "TITLE", surfaces: ["index.html", "rss.xml", "llms.txt", "pagefind/**"] },
		{ marker: "DESC", surfaces: ["index.html", "rss.xml"] },
	],
};

export const spec = (overrides = {}) => ({ ...clone(BASE_SPEC), ...clone(overrides) });

// ---- tar writer (synthetic, POSIX ustar, no dependency) --------------------
export function tarHeader(name, size, type = "0") {
	const h = Buffer.alloc(512);
	h.write(name, 0, 100, "utf8");
	h.write("0000644\0", 100, "latin1");
	h.write("0000000\0", 108, "latin1");
	h.write("0000000\0", 116, "latin1");
	h.write(`${size.toString(8).padStart(11, "0")}\0`, 124, "latin1");
	h.write("00000000000\0", 136, "latin1");
	h.write("        ", 148, "latin1");
	h[156] = type.charCodeAt(0);
	h.write("ustar\0", 257, "latin1");
	h.write("00", 263, "latin1");
	let sum = 0;
	for (const b of h) sum += b;
	h.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148, "latin1");
	return h;
}

export function makeTarEntries(entries) {
	const chunks = [];
	for (const entry of entries) {
		const body = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data ?? "");
		const size = entry.size ?? body.length;
		chunks.push(tarHeader(entry.name, size, entry.type ?? "0"), body, Buffer.alloc((512 - (body.length % 512)) % 512));
	}
	chunks.push(Buffer.alloc(1024));
	return Buffer.concat(chunks);
}

export function makeTar(files) {
	return makeTarEntries(Object.entries(files).map(([name, data]) => ({ name, data })));
}

export function corruptTarChecksum(buf) {
	const out = Buffer.from(buf);
	out.write("000000\0 ", 148, "latin1");
	return out;
}

export function tarWithLongName(longName, data) {
	return makeTarEntries([
		{ name: "short", type: "L", data: longName },
		{ name: "short", data },
	]);
}

export function tarWithEmptySize(name) {
	const h = tarHeader(name, 0);
	h.write("            ", 124, 12, "latin1");
	h.write("        ", 148, 8, "latin1");
	let sum = 0;
	for (const b of h) sum += b;
	h.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148, "latin1");
	return Buffer.concat([h, Buffer.alloc(1024)]);
}

export const makeTgz = (files) => gzipSync(makeTar(files));

// ---- tree helpers ---------------------------------------------------------
export function writeFiles(root, files) {
	for (const [rel, data] of Object.entries(files)) {
		const target = join(root, rel);
		mkdirSync(dirname(target), { recursive: true });
		writeFileSync(target, data);
	}
}

export function cleanFiles() {
	const m = MARKERS;
	return {
		"index.html": `<main><h1>${m.TITLE}</h1><p>${m.DESC}</p><span>${m.TAGS}</span><img src="${m.COVER}"></main>`,
		"404.html": "<h1>Not found</h1>",
		"robots.txt": "User-agent: *\nAllow: /\n",
		"rss.xml": `<rss><channel><title>${m.TITLE}</title><description>${m.DESC}</description></channel></rss>`,
		"atom.xml": `<feed><title>${m.TITLE}</title><subtitle>${m.DESC}</subtitle></feed>`,
		"rss/index.html": `<h1>${m.TITLE}</h1><p>${m.DESC}</p>`,
		"atom/index.html": `<h1>${m.TITLE}</h1><p>${m.DESC}</p>`,
		"llms.txt": `# ${m.TITLE}\n`,
		"llms-full.txt": `# ${m.TITLE}\n${m.DESC}\n`,
		"sitemap-0.xml": "<urlset><url><loc>https://example.test/posts/public/</loc></url></urlset>",
		"data/allPostMeta.json": JSON.stringify({ title: m.TITLE, description: m.DESC }),
		"posts/public/index.html": `<h1>${m.TITLE}</h1><p>${m.DESC}</p>`,
		"pagefind/pagefind-entry.json": JSON.stringify({ title: m.TITLE, description: m.DESC }),
		"pagefind/fragment/entry.pf_fragment": gzipSync(Buffer.from(`${m.TITLE} ${m.DESC}`)),
		"_astro/app.js": "console.log('qsp');",
		"assets/cover.png": Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.alloc(32)]),
		"og/og.png": Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.alloc(32)]),
	};
}

function fixture(files = cleanFiles()) {
	const base = mkdtempSync(join(tmpdir(), "qsp-fixture-"));
	const root = join(base, "dist");
	mkdirSync(root, { recursive: true });
	writeFiles(root, files);
	return { root, cleanup: () => rmSync(base, { recursive: true, force: true }) };
}

function extra(files) {
	const tree = fixture();
	writeFiles(tree.root, files);
	return tree;
}

const sha = (s) => createHash("sha256").update(s).digest("hex");

export const scenarios = [
	{
		id: "pass-clean-surface-allowlists",
		obligations: ["QSP-OB-02", "QSP-OB-03", "QSP-OB-17", "QSP-OB-23", "QSP-OB-27"],
		description: "Clean retained HTML/JSON/feed/search/LLM/asset tree; public metadata only on allowlisted surfaces.",
		build: fixture,
		mode: "acceptance",
		expected: { status: "PASS", exit: 0 },
		verify: (r) => r.summary.hits >= 4 && r.coverage.absence_controls > 0 &&
			r.coverage.binary_skipped.count >= 2 && r.violations.length === 0,
	},
	{
		id: "pass-removed-surface-absence",
		obligations: ["QSP-OB-19", "QSP-OB-21"],
		description: "Removed gallery/album/Memos/legacy paths are absent and the absence controls are recorded.",
		build: fixture,
		mode: "acceptance",
		expected: { status: "PASS", exit: 0 },
		verify: (r) => r.coverage.forbidden_paths_checked >= 6 &&
			r.coverage.absence_controls === r.coverage.forbidden_paths_checked &&
			r.forbidden_present.length === 0,
	},
	{
		id: "pass-binary-assets-disclosed",
		obligations: ["QSP-OB-08", "QSP-OB-14", "QSP-OB-21"],
		description: "Opaque binary asset containing marker bytes is not claimed scanned; PASS discloses NOT_VERIFIED count.",
		build: () => extra({ "assets/secret.png": Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.from(MARKERS.BODY)]) }),
		mode: "acceptance",
		expected: { status: "PASS", exit: 0 },
		verify: (r) => r.unexpected.length === 0 && r.not_verified.binary_files_not_scanned.count >= 1 &&
			r.not_verified.binary_files_not_scanned.by_ext[".png"] >= 1,
	},
	{
		id: "pass-tarball-public-only",
		obligations: ["QSP-OB-16", "QSP-OB-27"],
		description: "A tarball containing only allowlisted public metadata is traversed and passes.",
		build: () => extra({ "package.tgz": makeTgz({ "dist/index.html": `${MARKERS.TITLE} ${MARKERS.DESC}` }) }),
		mode: "acceptance",
		expected: { status: "PASS", exit: 0 },
		verify: (r) => r.coverage.archives_scanned.length === 1 && r.coverage.archive_entries_total === 1 &&
			r.coverage.archive_entries.text === 1,
	},
	{
		id: "fail-body-html",
		obligations: ["QSP-OB-02", "QSP-OB-09"],
		description: "Protected body marker on the HTML home surface fails.",
		build: () => extra({ "index.html": `${MARKERS.TITLE} ${MARKERS.BODY}` }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "BODY" && h.file === "index.html"),
	},
	{
		id: "fail-body-json",
		obligations: ["QSP-OB-02", "QSP-OB-10"],
		description: "Protected body marker in allPostMeta JSON fails.",
		build: () => extra({ "data/allPostMeta.json": JSON.stringify({ body: MARKERS.BODY }) }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "BODY" && h.file === "data/allPostMeta.json"),
	},
	{
		id: "fail-body-feed",
		obligations: ["QSP-OB-02", "QSP-OB-11"],
		description: "Protected body marker in the RSS feed fails.",
		build: () => extra({ "rss.xml": `${MARKERS.TITLE} ${MARKERS.BODY}` }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "BODY" && h.file === "rss.xml"),
	},
	{
		id: "fail-body-search-gzip",
		obligations: ["QSP-OB-02", "QSP-OB-07", "QSP-OB-12"],
		description: "Protected body marker inside a gzip pagefind fragment is inflated and fails.",
		build: () => extra({ "pagefind/fragment/leak.pf_fragment": gzipSync(Buffer.from(MARKERS.BODY)) }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "BODY" && h.class === "gzip") &&
			r.coverage.gzip_inflated_ok >= 2,
	},
	{
		id: "fail-body-brotli",
		obligations: ["QSP-OB-02", "QSP-OB-06", "QSP-OB-07"],
		description: "Protected body marker inside a brotli-compressed artifact is inflated and fails.",
		build: () => extra({ "bundle.br": brotliCompressSync(Buffer.from(MARKERS.BODY)) }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "BODY" && h.class === "brotli"),
	},
	{
		id: "fail-body-zstd",
		obligations: ["QSP-OB-02", "QSP-OB-06", "QSP-OB-07"],
		description: "Protected body marker inside a zstd-compressed artifact is inflated and fails.",
		build: () => extra({ "bundle.zst": zstdCompressSync(Buffer.from(MARKERS.BODY)) }),
		skip: () => typeof zstdCompressSync !== "function",
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "BODY" && h.class === "zstd"),
	},

	{
		id: "fail-body-llm",
		obligations: ["QSP-OB-02", "QSP-OB-13"],
		description: "Protected body marker in llms-full fails.",
		build: () => extra({ "llms-full.txt": `${MARKERS.TITLE} ${MARKERS.BODY}` }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "BODY" && h.file === "llms-full.txt"),
	},
	{
		id: "fail-body-cache",
		obligations: ["QSP-OB-02", "QSP-OB-15"],
		description: "Protected body marker in a build-cache artifact inside the scan root fails.",
		build: () => extra({ ".cache/build/content.json": JSON.stringify({ body: MARKERS.BODY }) }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "BODY" && h.file === ".cache/build/content.json"),
	},
	{
		id: "fail-text-asset-leak",
		obligations: ["QSP-OB-02", "QSP-OB-14"],
		description: "Attachment marker in a text asset fails (assets are scanned when text).",
		build: () => extra({ "assets/manifest.json": JSON.stringify({ attachment: MARKERS.ATTACH }) }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "ATTACH" && h.file === "assets/manifest.json"),
	},
	{
		id: "fail-tarball-leak",
		obligations: ["QSP-OB-02", "QSP-OB-16"],
		description: "Tarball entry containing protected body fails and names the archive entry.",
		build: () => extra({ "package.tgz": makeTgz({ "dist/index.html": `${MARKERS.TITLE}`, "protected/body.txt": MARKERS.BODY }) }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "BODY" && h.file.startsWith("package.tgz!")),
	},
	{
		id: "fail-legacy-plaintext",
		obligations: ["QSP-OB-18", "QSP-OB-19"],
		description: "Legacy protected plaintext under a removed/legacy path fails on both marker and absence control.",
		build: () => extra({ "legacy/encrypted-post/index.html": `${MARKERS.TITLE} ${MARKERS.LEGACY_BODY}` }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "LEGACY_BODY") &&
			r.forbidden_present.includes("legacy/encrypted-post/index.html"),
	},
	{
		id: "fail-legacy-album-manifest",
		obligations: ["QSP-OB-18", "QSP-OB-19"],
		description: "Legacy album manifest under gallery/ fails and is named as a forbidden path.",
		build: () => extra({ "gallery/album/urls.txt": `${MARKERS.LEGACY_ALBUM}\n` }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "LEGACY_ALBUM") &&
			r.forbidden_present.includes("gallery/album/urls.txt"),
	},
	{
		id: "fail-legacy-password",
		obligations: ["QSP-OB-18"],
		description: "Legacy frontmatter password marker in public output fails.",
		build: () => extra({ "legacy/frontmatter.json": JSON.stringify({ password: MARKERS.LEGACY_PW }) }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "LEGACY_PW"),
	},
	{
		id: "fail-field-outside-allowlist",
		obligations: ["QSP-OB-17"],
		description: "Title metadata on the sitemap surface violates the surface-specific public-field allowlist.",
		build: () => extra({ "sitemap-0.xml": `<urlset><url><loc>${MARKERS.TITLE}</loc></url></urlset>` }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.violations.some((v) => v.marker === "TITLE" && /surface allowlist/.test(v.why)),
	},
	{
		id: "fail-must-appear-wrong-surface",
		obligations: ["QSP-OB-03", "QSP-OB-23", "QSP-OB-27"],
		description: "A positive control present only on an unrelated surface fails.",
		build: fixture,
		spec: () => spec({ must_appear: [{ marker: "TITLE", surfaces: ["sitemap-0.xml"] }] }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.absentSanity.some((s) => s.startsWith("TITLE@")),
	},
	{
		id: "fail-required-surface-missing",
		obligations: ["QSP-OB-04", "QSP-OB-23"],
		description: "A whole required output family (allPostMeta JSON) is missing and named.",
		build: () => {
			const tree = fixture();
			rmSync(join(tree.root, "data/allPostMeta.json"));
			return tree;
		},
		spec: () => spec({ required_files: BASE_SPEC.required_files.filter((p) => p !== "data/allPostMeta.json") }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.missing_surfaces.includes("data/allPostMeta.json"),
	},
	{
		id: "fail-required-file-missing",
		obligations: ["QSP-OB-04"],
		description: "A required file is missing and named.",
		build: () => {
			const tree = fixture();
			rmSync(join(tree.root, "rss.xml"));
			return tree;
		},
		spec: () => spec({ required_surfaces: BASE_SPEC.required_surfaces.filter((p) => p !== "rss.xml") }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.missing_required.includes("rss.xml"),
	},
	{
		id: "fail-zero-byte-required",
		obligations: ["QSP-OB-04", "QSP-OB-21"],
		description: "Zero-byte required text is a failure, not a clean scan.",
		build: () => extra({ "index.html": "" }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.missing_required.some((p) => p.includes("zero-byte")),
	},
	{
		id: "fail-required-binary",
		obligations: ["QSP-OB-04", "QSP-OB-21"],
		description: "Required file present but binary is reported as required_not_scanned.",
		build: () => extra({ "index.html": Buffer.from([0, 1, 2, 3]), "other.txt": "text" }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.required_not_scanned.includes("index.html"),
	},
	{
		id: "incomplete-empty",
		obligations: ["QSP-OB-04", "QSP-OB-20", "QSP-OB-21"],
		description: "Empty dist is INCOMPLETE (vacuous), never PASS.",
		build: () => {
			const base = mkdtempSync(join(tmpdir(), "qsp-empty-"));
			mkdirSync(join(base, "dist"), { recursive: true });
			return { root: join(base, "dist"), cleanup: () => rmSync(base, { recursive: true, force: true }) };
		},
		mode: "acceptance",
		expected: { status: "INCOMPLETE", exit: 2, reason: "vacuous_text_coverage" },
	},
	{
		id: "incomplete-missing-dist",
		obligations: ["QSP-OB-04", "QSP-OB-20"],
		description: "Missing dist directory is INCOMPLETE.",
		build: () => {
			const base = mkdtempSync(join(tmpdir(), "qsp-missing-"));
			return { root: join(base, "dist"), cleanup: () => rmSync(base, { recursive: true, force: true }) };
		},
		mode: "acceptance",
		expected: { status: "INCOMPLETE", exit: 2, reason: "root_unreadable" },
	},
	{
		id: "incomplete-all-binary",
		obligations: ["QSP-OB-20", "QSP-OB-21"],
		description: "All-binary tree has no text coverage and is INCOMPLETE.",
		build: () => {
			const base = mkdtempSync(join(tmpdir(), "qsp-bin-"));
			const root = join(base, "dist");
			mkdirSync(root, { recursive: true });
			writeFiles(root, { "index.html": Buffer.from([0, 1, 2, 3]), "font.woff2": Buffer.from([0, 1, 2]) });
			return { root, cleanup: () => rmSync(base, { recursive: true, force: true }) };
		},
		mode: "acceptance",
		expected: { status: "INCOMPLETE", exit: 2, reason: "vacuous_text_coverage" },
	},
	{
		id: "incomplete-corrupt-gzip",
		obligations: ["QSP-OB-05", "QSP-OB-07", "QSP-OB-20"],
		description: "Corrupt gzip payload is INCOMPLETE with corrupt_gzip reason.",
		build: () => extra({ "pagefind/fragment/broken.pf_fragment": Buffer.from([0x1f, 0x8b, 0xde, 0xad, 0xbe, 0xef]) }),
		mode: "acceptance",
		expected: { status: "INCOMPLETE", exit: 2, reason: "corrupt_gzip" },
	},
	{
		id: "incomplete-unreadable",
		obligations: ["QSP-OB-05", "QSP-OB-20"],
		description: "Unreadable file is INCOMPLETE when the process is not root.",
		build: () => {
			const tree = extra({ "locked.txt": "text" });
			chmodSync(join(tree.root, "locked.txt"), 0o000);
			return tree;
		},
		skip: () => process.getuid?.() === 0,
		mode: "acceptance",
		expected: { status: "INCOMPLETE", exit: 2, reason: "unreadable_files" },
	},
	{
		id: "incomplete-symlink",
		obligations: ["QSP-OB-20", "QSP-OB-25"],
		description: "Nested symlink is INCOMPLETE unless explicitly allowed.",
		build: () => {
			const tree = fixture();
			symlinkSync(join(tree.root, "index.html"), join(tree.root, "link.html"));
			return tree;
		},
		mode: "acceptance",
		expected: { status: "INCOMPLETE", exit: 2, reason: "symlink_not_allowed" },
	},
	{
		id: "incomplete-root-symlink",
		obligations: ["QSP-OB-20", "QSP-OB-25"],
		description: "Symlinked dist root is INCOMPLETE.",
		build: () => {
			const base = mkdtempSync(join(tmpdir(), "qsp-rootlink-"));
			const real = join(base, "real");
			mkdirSync(real, { recursive: true });
			writeFiles(real, cleanFiles());
			symlinkSync(real, join(base, "dist"));
			return { root: join(base, "dist"), cleanup: () => rmSync(base, { recursive: true, force: true }) };
		},
		mode: "acceptance",
		expected: { status: "INCOMPLETE", exit: 2, reason: "root_symlink" },
	},
	{
		id: "incomplete-zip-unsupported",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Zip archive with no offline text verifier is INCOMPLETE, never clean.",
		build: () => extra({ "bundle.zip": Buffer.concat([Buffer.from("PK\x03\x04", "latin1"), Buffer.from(MARKERS.BODY)]) }),
		mode: "acceptance",
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
	},
	{
		id: "incomplete-zstd-corrupt",
		obligations: ["QSP-OB-05", "QSP-OB-06", "QSP-OB-20"],
		description: "Zstd magic with corrupt payload is INCOMPLETE.",
		build: () => extra({ "blob.zst": Buffer.from([0x28, 0xb5, 0x2f, 0xfd, 0, 1, 2, 3]) }),
		mode: "acceptance",
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
	},
	{
		id: "incomplete-brotli-corrupt",
		obligations: ["QSP-OB-05", "QSP-OB-06", "QSP-OB-20"],
		description: "Corrupt brotli artifact is INCOMPLETE.",
		build: () => extra({ "blob.br": Buffer.from("not-brotli") }),
		mode: "acceptance",
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
	},
	{
		id: "incomplete-tar-path-escape",
		obligations: ["QSP-OB-16", "QSP-OB-20", "QSP-OB-25"],
		description: "Tarball entry escaping the extraction root is INCOMPLETE.",
		build: () => extra({ "bundle.tar.gz": makeTgz({ "safe.txt": "ok", "../escape.txt": "escape" }) }),
		mode: "acceptance",
		expected: { status: "INCOMPLETE", exit: 2, reason: "archive_path_escape" },
	},
	{
		id: "incomplete-tar-nested-archive",
		obligations: ["QSP-OB-06", "QSP-OB-16", "QSP-OB-20"],
		description: "Nested archive inside a tarball is INCOMPLETE, never silently skipped.",
		build: () => extra({ "bundle.tar.gz": makeTgz({ "inner.zip": Buffer.from("PK\x03\x04", "latin1") }) }),
		mode: "acceptance",
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
	},
	{
		id: "incomplete-invalid-spec",
		obligations: ["QSP-OB-20", "QSP-OB-24"],
		description: "Invalid spec is INCOMPLETE before any scan.",
		build: fixture,
		spec: () => ({ markers: {}, forbidden: [] }),
		mode: "acceptance",
		expected: { status: "INCOMPLETE", exit: 2, reason: "spec_invalid" },
	},
	{
		id: "incomplete-baseline-expected-missing",
		obligations: ["QSP-OB-20", "QSP-OB-22"],
		description: "Baseline expected known-defect hit missing is INCOMPLETE and named.",
		build: fixture,
		spec: () => spec({ expected_failures: [{ marker: "BODY", surfaces: ["index.html"] }] }),
		mode: "baseline",
		expected: { status: "INCOMPLETE", exit: 2, reason: "baseline_expected_missing" },
		verify: (r) => r.expected_missing.length === 1,
	},
	{
		id: "baseline-known-defect",
		obligations: ["QSP-OB-01", "QSP-OB-22"],
		description: "Baseline mode reports the known defect as BASELINE/3.",
		build: () => extra({ "index.html": `${MARKERS.TITLE} ${MARKERS.DESC} ${MARKERS.BODY}` }),
		spec: () => spec({ expected_failures: [{ marker: "BODY", surfaces: ["index.html"], defect: "SEC-R11-01" }] }),
		mode: "baseline",
		expected: { status: "BASELINE", exit: 3 },
		verify: (r) => r.expected.length === 1 && r.expected[0].marker === "BODY",
	},
	{
		id: "acceptance-known-defect",
		obligations: ["QSP-OB-01", "QSP-OB-22"],
		description: "Acceptance mode fails the same known defect as unexpected.",
		build: () => extra({ "index.html": `${MARKERS.TITLE} ${MARKERS.DESC} ${MARKERS.BODY}` }),
		spec: () => spec({ expected_failures: [{ marker: "BODY", surfaces: ["index.html"], defect: "SEC-R11-01" }] }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.length === 1 && r.expected.length === 0,
	},
	{
		id: "acceptance-symlink-allowed-scan",
		obligations: ["QSP-OB-07", "QSP-OB-25"],
		description: "allow_symlinks scans the target, so a leak behind a symlink still fails.",
		build: () => {
			const tree = fixture();
			writeFiles(tree.root, { "real.txt": MARKERS.BODY });
			symlinkSync(join(tree.root, "real.txt"), join(tree.root, "link.txt"));
			return tree;
		},
		spec: () => spec({ allow_symlinks: true }),
		mode: "acceptance",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "BODY" && h.file === "link.txt"),
	},
	{
		id: "incomplete-zip-in-binary-dir",
		obligations: ["QSP-OB-06", "QSP-OB-08", "QSP-OB-20"],
		description: "ZIP under a binary_assets directory is still classified as an archive and is INCOMPLETE.",
		build: () => extra({ "assets/bundle.zip": Buffer.concat([Buffer.from("PK\x03\x04", "latin1"), Buffer.from(MARKERS.BODY)]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => u.file === "assets/bundle.zip"),
	},
	{
		id: "incomplete-zip-explicit-binary-glob",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "A binary_assets glob that matches a ZIP cannot exempt it; archive classification wins.",
		build: () => extra({ "bundle.zip": Buffer.concat([Buffer.from("PK\x03\x04", "latin1"), Buffer.from(MARKERS.BODY)]) }),
		spec: () => spec({ binary_assets: ["bundle.*"] }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => u.file === "bundle.zip"),
	},
	{
		id: "incomplete-zip-explicit-binary-name",
		obligations: ["QSP-OB-06", "QSP-OB-24"],
		description: "Spec validation rejects a binary_assets declaration that names an archive extension.",
		build: fixture,
		spec: () => spec({ binary_assets: ["bundle.zip"] }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "spec_invalid" },
		verify: (r) => r.spec_errors.some((e) => /archive\/compression paths cannot be binary assets/.test(e)),
	},
	{
		id: "incomplete-corrupt-zstd-binary-asset",
		obligations: ["QSP-OB-05", "QSP-OB-06", "QSP-OB-20"],
		description: "Corrupt zstd matched by a broad binary_assets glob remains unsupported, not binary.",
		build: () => extra({ "blob.zst": Buffer.from([0x28, 0xb5, 0x2f, 0xfd, 0, 1, 2, 3]) }),
		spec: () => spec({ binary_assets: ["blob.*"] }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => u.file === "blob.zst"),
	},
	{
		id: "incomplete-corrupt-brotli-binary-asset",
		obligations: ["QSP-OB-05", "QSP-OB-06", "QSP-OB-20"],
		description: "Corrupt brotli matched by a broad binary_assets glob remains unsupported, not binary.",
		build: () => extra({ "blob.br": Buffer.from("not-brotli") }),
		spec: () => spec({ binary_assets: ["blob.*"] }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => u.file === "blob.br"),
	},
	{
		id: "incomplete-unavailable-zstd",
		obligations: ["QSP-OB-05", "QSP-OB-06", "QSP-OB-20"],
		description: "Unavailable zstd decompressor is INCOMPLETE, never binary or PASS.",
		build: () => extra({ "blob.zst": zstdCompressSync(Buffer.from(MARKERS.BODY)) }),
		options: { decompressors: { zstd: false } },
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /unavailable/.test(u.reason)),
	},
	{
		id: "incomplete-misleading-png-zip",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Archive magic wins over a misleading .png extension and binary_assets directory.",
		build: () => extra({ "assets/cover.png": Buffer.concat([Buffer.from("PK\x03\x04", "latin1"), Buffer.from(MARKERS.BODY)]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => u.file === "assets/cover.png"),
	},
	{
		id: "incomplete-misleading-zip-text",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "A .zip extension with text content is unsupported, not silently text-scanned.",
		build: () => extra({ "bundle.zip": Buffer.from(MARKERS.TITLE) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => u.file === "bundle.zip"),
	},
	{
		id: "incomplete-misleading-tgz-text",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "A .tgz extension with non-gzip content is unsupported, not silently text-scanned.",
		build: () => extra({ "bundle.tgz": Buffer.from(MARKERS.TITLE) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => u.file === "bundle.tgz"),
	},
	{
		id: "incomplete-nested-gzip-zip",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "A gzip payload that is a ZIP is a nested archive and remains INCOMPLETE.",
		build: () => extra({ "bundle.gz": gzipSync(Buffer.concat([Buffer.from("PK\x03\x04", "latin1"), Buffer.from(MARKERS.BODY)])) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => u.file === "bundle.gz"),
	},
	{
		id: "incomplete-tar-entry-nested",
		obligations: ["QSP-OB-06", "QSP-OB-16", "QSP-OB-20"],
		description: "A brotli archive inside a tarball is nested and unsupported.",
		build: () => extra({ "bundle.tar.gz": makeTgz({ "inner.br": brotliCompressSync(Buffer.from(MARKERS.BODY)) }) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => u.file.includes("inner.br")),
	},
	{
		id: "fail-tar-longname-leak",
		obligations: ["QSP-OB-02", "QSP-OB-16"],
		description: "Supported GNU long-name entries are scanned and a protected body inside fails.",
		build: () => extra({ "bundle.tar": tarWithLongName("very/long/protected/body.txt", MARKERS.BODY) }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "BODY" && h.file.includes("very/long/protected/body.txt")),
	},
	{
		id: "incomplete-tar-pax",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "PAX extended headers are explicitly unsupported and INCOMPLETE.",
		build: () => extra({ "bundle.tar": makeTarEntries([{ name: "pax", type: "x", data: "path=foo\n" }]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /PAX/.test(u.reason)),
	},
	{
		id: "incomplete-tar-symlink",
		obligations: ["QSP-OB-06", "QSP-OB-20", "QSP-OB-25"],
		description: "Tar symlink entries are explicitly unsupported and INCOMPLETE.",
		build: () => extra({ "bundle.tar": makeTarEntries([{ name: "link", type: "2", data: "target" }]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /symlink/.test(u.reason)),
	},
	{
		id: "incomplete-tar-hardlink",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Tar hardlink entries are explicitly unsupported and INCOMPLETE.",
		build: () => extra({ "bundle.tar": makeTarEntries([{ name: "link", type: "1", data: "" }]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /hardlink/.test(u.reason)),
	},
	{
		id: "incomplete-tar-sparse",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Tar sparse entries are explicitly unsupported and INCOMPLETE.",
		build: () => extra({ "bundle.tar": makeTarEntries([{ name: "sparse", type: "S", data: "x" }]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /sparse/.test(u.reason)),
	},
	{
		id: "incomplete-tar-unknown-type",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Unknown tar entry types are explicitly unsupported and INCOMPLETE.",
		build: () => extra({ "bundle.tar": makeTarEntries([{ name: "unknown", type: "9", data: "x" }]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /unsupported tar entry type/.test(u.reason)),
	},
	{
		id: "incomplete-tar-bad-checksum",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Invalid tar header checksum is INCOMPLETE.",
		build: () => extra({ "bundle.tar": corruptTarChecksum(makeTar({ "x.txt": "ok" })) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /checksum/.test(u.reason)),
	},
	{
		id: "incomplete-tar-truncated",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Truncated tar payload/padding is INCOMPLETE.",
		build: () => extra({ "bundle.tar": makeTar({ "x.txt": MARKERS.BODY }).subarray(0, 600) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /truncated/.test(u.reason)),
	},
	{
		id: "incomplete-tar-trailing-data",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Non-zero data after the tar terminator is INCOMPLETE.",
		build: () => extra({ "bundle.tar": Buffer.concat([makeTar({ "x.txt": "ok" }), Buffer.from("junk")]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /terminator/.test(u.reason)),
	},
	{
		id: "incomplete-tar-duplicate",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Duplicate tar entry names are ambiguous and INCOMPLETE.",
		build: () => extra({ "bundle.tar": makeTarEntries([{ name: "dup.txt", data: "a" }, { name: "dup.txt", data: "b" }]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /duplicate/.test(u.reason)),
	},
	{
		id: "incomplete-tar-size-limit",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Tar entry size above the configured bound is INCOMPLETE.",
		build: () => extra({ "bundle.tar": makeTarEntries([{ name: "huge.txt", size: 70 * 1024 * 1024, data: Buffer.alloc(0) }]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /size limit/.test(u.reason)),
	},
	{
		id: "fail-required-surface-binary-only",
		obligations: ["QSP-OB-04", "QSP-OB-23"],
		description: "A required surface with only a binary artifact is UNSCANNED, not PASS.",
		build: () => extra({ "data/allPostMeta.json": Buffer.from([0, 1, 2, 3]) }),
		spec: () => spec({ required_files: BASE_SPEC.required_files.filter((p) => p !== "data/allPostMeta.json") }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.surface_coverage.some((s) => s.surface === "data/allPostMeta.json" && s.status === "UNSCANNED"),
	},
	{
		id: "fail-required-surface-empty",
		obligations: ["QSP-OB-04", "QSP-OB-23"],
		description: "A required surface with only a zero-byte artifact is EMPTY, not PASS.",
		build: () => extra({ "data/allPostMeta.json": "" }),
		spec: () => spec({ required_files: BASE_SPEC.required_files.filter((p) => p !== "data/allPostMeta.json") }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.surface_coverage.some((s) => s.surface === "data/allPostMeta.json" && s.status === "EMPTY"),
	},
	{
		id: "fail-required-surface-unsupported",
		obligations: ["QSP-OB-04", "QSP-OB-23", "QSP-OB-20"],
		description: "A required surface with only an unsupported archive is UNSCANNED and INCOMPLETE.",
		build: () => extra({ "data/allPostMeta.json": Buffer.concat([Buffer.from("PK\x03\x04", "latin1"), Buffer.from(MARKERS.BODY)]) }),
		spec: () => spec({ required_files: BASE_SPEC.required_files.filter((p) => p !== "data/allPostMeta.json") }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.surface_coverage.some((s) => s.surface === "data/allPostMeta.json" && s.status === "UNSCANNED"),
	},
	{
		id: "fail-required-surface-partial",
		obligations: ["QSP-OB-04", "QSP-OB-08", "QSP-OB-23"],
		description: "A required surface with scanned text plus an unverified binary is PARTIAL and fails.",
		build: () => extra({ "data/extra.png": Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.alloc(8)]) }),
		spec: () => spec({ required_surfaces: [...BASE_SPEC.required_surfaces, "data/**"] }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.surface_coverage.some((s) => s.surface === "data/**" && s.status === "PARTIAL" && s.binary === 1),
	},
	{
		id: "fail-required-archive-binary-only",
		obligations: ["QSP-OB-04", "QSP-OB-08", "QSP-OB-16", "QSP-OB-23"],
		description: "A required archive with only an unverified binary entry is UNSCANNED and fails.",
		build: () => extra({ "package.tgz": makeTgz({ "protected/cover.png": Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.alloc(8)]) }) }),
		spec: () => spec({ required_surfaces: [...BASE_SPEC.required_surfaces, "package*.tgz"] }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.surface_coverage.some((s) => s.surface === "package*.tgz" && s.status === "UNSCANNED"),
	},
	{
		id: "pass-required-archive-text",
		obligations: ["QSP-OB-16", "QSP-OB-23", "QSP-OB-27"],
		description: "A required archive whose contents are all scanned text is SCANNED.",
		build: () => extra({ "package.tgz": makeTgz({ "dist/index.html": MARKERS.TITLE }) }),
		spec: () => spec({ required_surfaces: [...BASE_SPEC.required_surfaces, "package*.tgz"] }),
		expected: { status: "PASS", exit: 0 },
		verify: (r) => r.surface_coverage.some((s) => s.surface === "package*.tgz" && s.status === "SCANNED"),
	},
	{
		id: "fail-required-empty-member-archive",
		obligations: ["QSP-OB-04", "QSP-OB-16", "QSP-OB-20", "QSP-OB-23"],
		description: "A required archive with an empty text member has no nonempty scanned content and fails.",
		build: () => extra({ "package.tgz": makeTgz({ "dist/empty.txt": "" }) }),
		spec: () => spec({
			required_files: [...BASE_SPEC.required_files, "package.tgz"],
			required_surfaces: [...BASE_SPEC.required_surfaces, "package*.tgz"],
		}),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.required_not_scanned.includes("package.tgz") &&
			r.surface_coverage.some((s) => s.surface === "package*.tgz" && s.status === "EMPTY"),
	},
	{
		id: "fail-must-appear-all-one-missing",
		obligations: ["QSP-OB-03", "QSP-OB-27"],
		description: "Default ALL positive control fails when one declared surface lacks the marker.",
		build: () => extra({ "rss.xml": `<rss><description>${MARKERS.DESC}</description></rss>` }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.absentSanity.some((s) => s.startsWith("TITLE@")),
	},
	{
		id: "pass-must-appear-any-justified",
		obligations: ["QSP-OB-03", "QSP-OB-27"],
		description: "Explicit ANY positive control with justification passes when one surface matches.",
		build: () => extra({ "rss.xml": `<rss><description>${MARKERS.DESC}</description></rss>` }),
		spec: () => spec({ must_appear: [{ marker: "TITLE", surfaces: ["index.html", "rss.xml"], match: "any", justification: "title is optional on the secondary feed fixture" }] }),
		expected: { status: "PASS", exit: 0 },
		verify: (r) => r.absentSanity.length === 0,
	},
	{
		id: "incomplete-baseline-no-expectations",
		obligations: ["QSP-OB-20", "QSP-OB-22"],
		description: "Baseline mode without expected-defect assertions is INCOMPLETE, not PASS.",
		build: fixture,
		spec: () => spec({ expected_failures: [] }),
		mode: "baseline",
		expected: { status: "INCOMPLETE", exit: 2, reason: "baseline_without_expectations" },
	},
	{
		id: "fail-baseline-additional-leak",
		obligations: ["QSP-OB-01", "QSP-OB-22"],
		description: "An unexpected additional leak in baseline mode is FAIL, never BASELINE.",
		build: () => extra({
			"index.html": `${MARKERS.TITLE} ${MARKERS.DESC} ${MARKERS.BODY}`,
			"data/allPostMeta.json": JSON.stringify({ attachment: MARKERS.ATTACH }),
		}),
		spec: () => spec({ expected_failures: [{ marker: "BODY", surfaces: ["index.html"] }] }),
		mode: "baseline",
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.expected.length === 1 && r.unexpected.length === 1,
	},
	{
		id: "incomplete-baseline-all-surfaces",
		obligations: ["QSP-OB-20", "QSP-OB-22"],
		description: "Baseline expected failure must reproduce on every declared surface.",
		build: () => extra({ "index.html": `${MARKERS.TITLE} ${MARKERS.DESC} ${MARKERS.BODY}` }),
		spec: () => spec({ expected_failures: [{ marker: "BODY", surfaces: ["index.html", "rss.xml"] }] }),
		mode: "baseline",
		expected: { status: "INCOMPLETE", exit: 2, reason: "baseline_expected_missing" },
		verify: (r) => r.expected_missing.length === 1,
	},
	{
		id: "incomplete-spec-unknown-field",
		obligations: ["QSP-OB-20", "QSP-OB-24"],
		description: "Unknown spec fields are rejected fail-closed.",
		build: fixture,
		spec: () => spec({ unknown_rule: true }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "spec_invalid" },
	},
	{
		id: "incomplete-spec-contradiction",
		obligations: ["QSP-OB-20", "QSP-OB-24"],
		description: "A marker cannot be both forbidden and allowed_public.",
		build: fixture,
		spec: () => spec({
			forbidden: [...BASE_SPEC.forbidden, "TITLE"],
			allowed_public: [{ marker: "TITLE", surfaces: ["index.html"] }],
		}),
		expected: { status: "INCOMPLETE", exit: 2, reason: "spec_invalid" },
	},
	{
		id: "incomplete-spec-field-vocabulary",
		obligations: ["QSP-OB-20", "QSP-OB-24"],
		description: "field_allowlist cannot reference an undeclared field.",
		build: fixture,
		spec: () => spec({ field_allowlist: [{ surface: "index.html", fields: ["bogus"] }] }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "spec_invalid" },
	},
	{
		id: "pass-clean-current-policy",
		obligations: ["QSP-OB-03", "QSP-OB-19", "QSP-OB-21"],
		description: "Current-policy clean tree has no legacy protected route, title, URL or ciphertext container.",
		build: fixture,
		expected: { status: "PASS", exit: 0 },
		verify: (r) => !r.coverage.scanned.some((p) => p.includes("protected") || p.includes("ciphertext")),
	},
	{
		id: "fail-legacy-title",
		obligations: ["QSP-OB-18", "QSP-OB-19"],
		description: "Legacy protected title marker in public output fails.",
		build: () => extra({ "posts/legacy/index.html": `${MARKERS.LEGACY_TITLE}` }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "LEGACY_TITLE"),
	},
	{
		id: "fail-legacy-url",
		obligations: ["QSP-OB-18"],
		description: "Legacy protected URL marker in public JSON fails.",
		build: () => extra({ "data/legacy.json": JSON.stringify({ url: MARKERS.LEGACY_URL }) }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "LEGACY_URL"),
	},
	{
		id: "fail-legacy-description",
		obligations: ["QSP-OB-18"],
		description: "Legacy protected description marker in a feed fails.",
		build: () => extra({ "rss.xml": `${MARKERS.TITLE} ${MARKERS.DESC} ${MARKERS.LEGACY_DESC}` }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "LEGACY_DESC"),
	},
	{
		id: "fail-legacy-tags",
		obligations: ["QSP-OB-18"],
		description: "Legacy protected tags marker in public HTML fails.",
		build: () => extra({ "index.html": `${MARKERS.TITLE} ${MARKERS.DESC} ${MARKERS.LEGACY_TAGS}` }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "LEGACY_TAGS"),
	},
	{
		id: "fail-legacy-cover",
		obligations: ["QSP-OB-18"],
		description: "Legacy protected cover marker in public HTML fails.",
		build: () => extra({ "index.html": `${MARKERS.TITLE} ${MARKERS.DESC} ${MARKERS.LEGACY_COVER}` }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.unexpected.some((h) => h.marker === "LEGACY_COVER"),
	},
	{
		id: "fail-legacy-filename",
		obligations: ["QSP-OB-18", "QSP-OB-19"],
		description: "A legacy filename marker in a public path is a forbidden path.",
		build: () => extra({ [`posts/${MARKERS.LEGACY_FILENAME}/index.html`]: MARKERS.TITLE }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.forbidden_present.some((p) => p.includes(MARKERS.LEGACY_FILENAME)),
	},
	{
		id: "fail-legacy-manifest",
		obligations: ["QSP-OB-18", "QSP-OB-19"],
		description: "A legacy manifest filename in a public path is a forbidden path.",
		build: () => extra({ [`gallery/${MARKERS.LEGACY_MANIFEST}.json`]: "{}" }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.forbidden_present.some((p) => p.includes(MARKERS.LEGACY_MANIFEST)),
	},
	{
		id: "fail-legacy-asset",
		obligations: ["QSP-OB-18", "QSP-OB-19"],
		description: "A legacy asset filename in a public path is a forbidden path even when binary.",
		build: () => extra({ [`assets/${MARKERS.LEGACY_ASSET}.png`]: Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.alloc(8)]) }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.forbidden_present.some((p) => p.includes(MARKERS.LEGACY_ASSET)),
	},
	{
		id: "pass-archive-binary-accounting",
		obligations: ["QSP-OB-08", "QSP-OB-16", "QSP-OB-20"],
		description: "Archive-contained binary is disclosed in NOT_VERIFIED and accounted separately.",
		build: () => extra({ "package.tgz": makeTgz({ "protected/cover.png": Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.alloc(8)]) }) }),
		expected: { status: "PASS", exit: 0 },
		verify: (r) => r.coverage.accounting_ok && r.coverage.archive_entries.binary === 1 &&
			r.not_verified.archive_binary_entries.count === 1,
	},
	{
		id: "pass-clean-accounting",
		obligations: ["QSP-OB-20", "QSP-OB-27"],
		description: "Top-level dispositions are mutually exclusive and sum to total_files.",
		build: fixture,
		expected: { status: "PASS", exit: 0 },
		verify: (r) => {
			const sum = Object.values(r.coverage.dispositions).reduce((a, b) => a + b, 0);
			return r.coverage.accounting_ok && sum === r.coverage.total_files && r.coverage.accounted_files === sum;
		},
	},
	{
		id: "fail-legacy-manifest-in-archive",
		obligations: ["QSP-OB-16", "QSP-OB-18", "QSP-OB-19"],
		description: "A legacy manifest filename inside a tarball entry is a forbidden path.",
		build: () => extra({ "package.tgz": makeTgz({ [`gallery/${MARKERS.LEGACY_MANIFEST}.json`]: "{}" }) }),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.forbidden_present.some((p) => p.includes(MARKERS.LEGACY_MANIFEST)),
	},
	{
		id: "fail-required-empty-gzip",
		obligations: ["QSP-OB-04", "QSP-OB-07", "QSP-OB-20", "QSP-OB-23"],
		description: "Empty gzip payload is EMPTY, not scanned; required file and surface fail.",
		build: () => extra({ "empty.gz": gzipSync(Buffer.alloc(0)) }),
		spec: () => spec({
			required_files: [...BASE_SPEC.required_files, "empty.gz"],
			required_surfaces: [...BASE_SPEC.required_surfaces, "empty.gz"],
		}),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.coverage.empty_compressed_payloads.includes("empty.gz") &&
			r.required_not_scanned.includes("empty.gz") &&
			r.surface_coverage.some((s) => s.surface === "empty.gz" && s.status === "EMPTY"),
	},
	{
		id: "incomplete-only-empty-gzip",
		obligations: ["QSP-OB-04", "QSP-OB-07", "QSP-OB-20"],
		description: "A tree containing only an empty gzip payload is vacuous, never PASS.",
		build: () => fixture({ "empty.gz": gzipSync(Buffer.alloc(0)) }),
		spec: () => spec({ required_files: [], required_surfaces: [], must_appear: [], forbidden_paths: [] }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "vacuous_text_coverage" },
	},
	{
		id: "fail-required-empty-tar",
		obligations: ["QSP-OB-04", "QSP-OB-16", "QSP-OB-20", "QSP-OB-23"],
		description: "Empty tar is EMPTY, not scanned; required file and surface fail.",
		build: () => extra({ "empty.tar": makeTar({}) }),
		spec: () => spec({
			required_files: [...BASE_SPEC.required_files, "empty.tar"],
			required_surfaces: [...BASE_SPEC.required_surfaces, "empty.tar"],
		}),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.coverage.empty_archives.some((a) => a.file === "empty.tar") &&
			r.required_not_scanned.includes("empty.tar") &&
			r.surface_coverage.some((s) => s.surface === "empty.tar" && s.status === "EMPTY"),
	},
	{
		id: "incomplete-only-empty-tar",
		obligations: ["QSP-OB-04", "QSP-OB-16", "QSP-OB-20"],
		description: "A tree containing only an empty tar is vacuous, never PASS.",
		build: () => fixture({ "empty.tar": makeTar({}) }),
		spec: () => spec({ required_files: [], required_surfaces: [], must_appear: [], forbidden_paths: [] }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "vacuous_text_coverage" },
	},
	{
		id: "fail-required-directory-only-tar",
		obligations: ["QSP-OB-04", "QSP-OB-16", "QSP-OB-20", "QSP-OB-23"],
		description: "Directory-only tar has records but no scanned text; required file/surface fail.",
		build: () => extra({ "dir.tar": makeTarEntries([{ name: "dir/", type: "5", data: "" }]) }),
		spec: () => spec({
			required_files: [...BASE_SPEC.required_files, "dir.tar"],
			required_surfaces: [...BASE_SPEC.required_surfaces, "dir.tar"],
		}),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.coverage.directory_only_archives.some((a) => a.file === "dir.tar") &&
			r.required_not_scanned.includes("dir.tar") &&
			r.surface_coverage.some((s) => s.surface === "dir.tar" && s.status === "EMPTY"),
	},
	{
		id: "fail-required-binary-archive",
		obligations: ["QSP-OB-04", "QSP-OB-08", "QSP-OB-16", "QSP-OB-23"],
		description: "Required archive with only a binary entry is UNSCANNED and not required-scanned.",
		build: () => extra({ "package.tgz": makeTgz({ "protected/cover.png": Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.alloc(8)]) }) }),
		spec: () => spec({
			required_files: [...BASE_SPEC.required_files, "package.tgz"],
			required_surfaces: [...BASE_SPEC.required_surfaces, "package*.tgz"],
		}),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.required_not_scanned.includes("package.tgz") &&
			r.surface_coverage.some((s) => s.surface === "package*.tgz" && s.status === "UNSCANNED") &&
			r.not_verified.archive_binary_entries.count === 1,
	},
	{
		id: "fail-required-mixed-archive",
		obligations: ["QSP-OB-04", "QSP-OB-08", "QSP-OB-16", "QSP-OB-23"],
		description: "Required mixed text+binary archive is PARTIAL/non-PASS; mandatory content is incomplete.",
		build: () => extra({ "package.tgz": makeTgz({
			"dist/index.html": MARKERS.TITLE,
			"protected/cover.png": Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.alloc(8)]),
		}) }),
		spec: () => spec({
			required_files: [...BASE_SPEC.required_files, "package.tgz"],
			required_surfaces: [...BASE_SPEC.required_surfaces, "package*.tgz"],
		}),
		expected: { status: "FAIL", exit: 1 },
		verify: (r) => r.required_not_scanned.includes("package.tgz") &&
			r.surface_coverage.some((s) => s.surface === "package*.tgz" && s.status === "PARTIAL" && s.binary === 1) &&
			r.not_verified.archive_binary_entries.count === 1,
	},
	{
		id: "pass-nonrequired-mixed-archive",
		obligations: ["QSP-OB-08", "QSP-OB-16"],
		description: "A non-required mixed archive passes text scan with binary NOT_VERIFIED disclosure.",
		build: () => extra({ "package.tgz": makeTgz({
			"dist/index.html": MARKERS.TITLE,
			"protected/cover.png": Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), Buffer.alloc(8)]),
		}) }),
		expected: { status: "PASS", exit: 0 },
		verify: (r) => r.not_verified.archive_binary_entries.count === 1 &&
			r.surface_coverage.every((s) => s.surface !== "package*.tgz"),
	},
	{
		id: "incomplete-tar-one-terminator",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "A single zero block is not a valid tar terminator.",
		build: () => extra({ "bundle.tar": makeTar({ "x.txt": "ok" }).subarray(0, -512) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /terminator/.test(u.reason)),
	},
	{
		id: "incomplete-tar-nonzero-padding",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Non-zero tar entry padding is INCOMPLETE.",
		build: () => {
			const b = makeTar({ "x.txt": "abc" });
			b[515] = 1;
			return extra({ "bundle.tar": b });
		},
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /padding/.test(u.reason)),
	},
	{
		id: "incomplete-tar-directory-payload",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Directory record with nonzero payload is INCOMPLETE.",
		build: () => extra({ "bundle.tar": makeTarEntries([{ name: "dir/", type: "5", data: "x" }]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /directory payload/.test(u.reason)),
	},
	{
		id: "incomplete-tar-unsafe-directory",
		obligations: ["QSP-OB-06", "QSP-OB-20", "QSP-OB-25"],
		description: "Unsafe directory name is INCOMPLETE.",
		build: () => extra({ "bundle.tar": makeTarEntries([{ name: "../dir/", type: "5", data: "" }]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /unsafe directory/.test(u.reason)),
	},
	{
		id: "incomplete-tar-orphan-longname",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Orphan GNU long-name record is INCOMPLETE.",
		build: () => extra({ "bundle.tar": makeTarEntries([{ name: "short", type: "L", data: "long-name" }]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /long-name/.test(u.reason)),
	},
	{
		id: "incomplete-tar-longname-before-directory",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "GNU long-name before a directory is an orphan and INCOMPLETE.",
		build: () => extra({ "bundle.tar": makeTarEntries([
			{ name: "short", type: "L", data: "long-name" },
			{ name: "dir/", type: "5", data: "" },
		]) }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /orphan/.test(u.reason)),
	},
	{
		id: "incomplete-tar-empty-size",
		obligations: ["QSP-OB-06", "QSP-OB-20"],
		description: "Empty tar size field is INCOMPLETE.",
		build: () => extra({ "bundle.tar": tarWithEmptySize("x.txt") }),
		expected: { status: "INCOMPLETE", exit: 2, reason: "unsupported_artifacts" },
		verify: (r) => r.coverage.unsupported_artifacts.some((u) => /size field/.test(u.reason)),
	},
];

export const scenarioById = new Map(scenarios.map((s) => [s.id, s]));

// Deterministic digest of the fixture specification, excluding runtime callbacks.
export function fixtureSpecDigest() {
	const material = scenarios.map((s) => ({
		id: s.id,
		obligations: s.obligations,
		description: s.description,
		mode: s.mode,
		options: s.options ?? null,
		expected: s.expected,
		spec: s.spec ? sha(JSON.stringify(s.spec())) : sha(JSON.stringify(BASE_SPEC)),
		skip: Boolean(s.skip),
	}));
	return sha(JSON.stringify(material));
}

export { sha };
