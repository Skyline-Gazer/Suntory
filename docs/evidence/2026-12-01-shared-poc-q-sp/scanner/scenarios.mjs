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
};

const clone = (v) => JSON.parse(JSON.stringify(v));

export const BASE_SPEC = {
	markers: MARKERS,
	forbidden: ["BODY", "ATTACH", "LEGACY_BODY", "LEGACY_PW", "LEGACY_ALBUM", "LEGACY_COVER"],
	forbidden_fields: ["body", "attachment", "legacy_body", "legacy_password", "legacy_asset"],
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
		LEGACY_COVER: "legacy_asset",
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
function tarHeader(name, size, type = "0") {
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

export function makeTar(files) {
	const chunks = [];
	for (const [name, data] of Object.entries(files)) {
		const body = Buffer.isBuffer(data) ? data : Buffer.from(data);
		chunks.push(tarHeader(name, body.length), body, Buffer.alloc((512 - (body.length % 512)) % 512));
	}
	chunks.push(Buffer.alloc(1024));
	return Buffer.concat(chunks);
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
		"posts/protected/index.html": `<h1>${m.TITLE}</h1><div class="ciphertext">QSP-CIPHERTEXT-ONLY-0F7A</div>`,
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
		verify: (r) => r.coverage.archives_scanned.length === 1 && r.coverage.archive_entries_scanned === 1,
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
		build: () => extra({ "index.html": `${MARKERS.TITLE} ${MARKERS.BODY}` }),
		spec: () => spec({ expected_failures: [{ marker: "BODY", surfaces: ["index.html"], defect: "SEC-R11-01" }] }),
		mode: "baseline",
		expected: { status: "BASELINE", exit: 3 },
		verify: (r) => r.expected.length === 1 && r.expected[0].marker === "BODY",
	},
	{
		id: "acceptance-known-defect",
		obligations: ["QSP-OB-01", "QSP-OB-22"],
		description: "Acceptance mode fails the same known defect as unexpected.",
		build: () => extra({ "index.html": `${MARKERS.TITLE} ${MARKERS.BODY}` }),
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
];

export const scenarioById = new Map(scenarios.map((s) => [s.id, s]));

// Deterministic digest of the fixture specification, excluding runtime callbacks.
export function fixtureSpecDigest() {
	const material = scenarios.map((s) => ({
		id: s.id,
		obligations: s.obligations,
		description: s.description,
		mode: s.mode,
		expected: s.expected,
		spec: s.spec ? sha(JSON.stringify(s.spec())) : sha(JSON.stringify(BASE_SPEC)),
		skip: Boolean(s.skip),
	}));
	return sha(JSON.stringify(material));
}

export { sha };
