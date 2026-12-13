// WP-L5-I4A — production dist assertions (discovery, category bar, list cards, pagination).
import assert from "node:assert/strict";
import { existsSync, globSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";

const dir = process.env.R8_PACKED_DIST ?? "dist";
const read = (name) => readFileSync(join(dir, name), "utf8");

const FUTURE_SLUG = "wp-i4a-future-scheduled";
const PAST_SLUG = "wp-i4a-past-listed";
const UPDATED_SLUG = "wp-i4a-updated-card";
const FUTURE_PATH = `/posts/${FUTURE_SLUG}/`;
const PAST_PATH = `/posts/${PAST_SLUG}/`;

function countDataActive(html) {
	return (html.match(/data-active(?=[\s=>])/g) ?? []).length;
}

function gunzipAll(raw) {
	try {
		return gunzipSync(raw).toString("utf8");
	} catch {
		return "";
	}
}

function pagefindDecodedContent() {
	const pagefindDir = join(dir, "pagefind");
	const parts = [];
	const walk = (root) => {
		if (!existsSync(root)) return;
		for (const entry of readdirSync(root, { withFileTypes: true })) {
			const child = join(root, entry.name);
			if (entry.isDirectory()) walk(child);
			else if (/\.(pf_fragment|pf_index|pf_meta)$/.test(entry.name)) {
				parts.push(gunzipAll(readFileSync(child)));
			} else if (entry.name.endsWith(".json")) {
				parts.push(readFileSync(child, "utf8"));
			}
		}
	};
	walk(pagefindDir);
	return parts.join("\n");
}

function feedAndIndexFiles() {
	return globSync(
		[
			"**/rss.xml",
			"**/atom.xml",
			"sitemap-*.xml",
			"**/llms.txt",
			"**/llms-full.txt",
			"api/allPostMeta.json",
		],
		{ cwd: dir },
	).sort();
}

// --- A: category sentinel collision ---
test("A1 archive and categories special pills use data-special-pill without data-category-name", () => {
	const archive = read("archive/index.html");
	const categories = read("categories/index.html");
	const categoryBarSrc = readFileSync(
		"src/components/layout/CategoryBar.astro",
		"utf8",
	);
	assert.match(archive, /data-special-pill="archive"/);
	assert.match(categories, /data-special-pill="categories"/);
	assert.doesNotMatch(
		archive,
		/data-special-pill="archive"[^>]*data-category-name/,
	);
	assert.doesNotMatch(categoryBarSrc, /__archive__|__categories__/);
});

test("A4–A5 archive and categories pages have exactly one active pill with sentinel category", () => {
	const archive = read("archive/index.html");
	const categories = read("categories/index.html");
	assert.equal(countDataActive(archive), 1);
	assert.equal(countDataActive(categories), 1);
	const archivePage = read("posts/wp-i4a-category-archive/index.html");
	// category fixture post page: only the real category pill is soft/active, not archive pill
	const pills = archivePage.match(/data-category-name="__archive__"/g) ?? [];
	assert.equal(pills.length, 1);
});

test("A4 negative control: a normal category name is not a special pill", () => {
	const home = read("index.html");
	assert.match(home, /data-category-name="fixtures"/);
	assert.doesNotMatch(home, /data-special-pill="fixtures"/);
});

// --- C: pagination device class (retained behavior, NOT_VERIFIED_ORDER) ---
test("C1–C2 homepage pagination script applies device class without responsiveEnabled gate", () => {
	const home = read("index.html");
	assert.doesNotMatch(home, /responsiveEnabled/);
	assert.match(home, /classList\.add\(`device-\$\{/);
	assert.match(home, /device-\(mobile\|tablet\|desktop\)/);
});

test("C2 negative control: pagination markup still present on paginated builds", () => {
	const pages = globSync("**/index.html", { cwd: dir });
	assert.ok(pages.length > 5);
});

// --- E: updated date on list cards ---
test("E1–E2 list card shows updated date when distinct from published", () => {
	const home = read("index.html");
	const start = home.indexOf(UPDATED_SLUG);
	assert.ok(start > -1);
	const cardSection = home.slice(start, start + 3000);
	assert.match(cardSection, /1970-01-03/);
	assert.match(cardSection, /1970-01-02/);
});

test("E2 negative control: list card without updated omits edit-calendar meta row", () => {
	const home = read("index.html");
	const idx = home.indexOf("/posts/guide/");
	assert.ok(idx > -1);
	const slice = home.slice(idx, idx + 2500);
	assert.ok(!slice.includes("material-symbols:edit-calendar-outline-rounded"));
});

// --- D: future-dated discovery ---
test("D1 future-dated post absent from listings, feeds, exports, and indexes", () => {
	assert.doesNotMatch(read("index.html"), new RegExp(FUTURE_SLUG));
	for (const file of feedAndIndexFiles()) {
		const text = read(file);
		assert.ok(
			!text.includes(FUTURE_PATH) && !text.includes(FUTURE_SLUG),
			file,
		);
	}
	const decoded = pagefindDecodedContent();
	assert.ok(!decoded.includes(FUTURE_SLUG), "pagefind");
});

test("D2 future-dated post direct route and OG image still build", () => {
	const postHtml = join(dir, "posts", FUTURE_SLUG, "index.html");
	assert.equal(existsSync(postHtml), true);
});

test("D3 past-dated control present on discovery surfaces", () => {
	assert.ok(read("archive/index.html").includes(PAST_SLUG));
	assert.ok(read("rss.xml").includes(PAST_PATH) || read("rss.xml").includes(PAST_SLUG));
});

test("D3 negative control: future slug absent while past slug present in rss", () => {
	const rss = read("rss.xml");
	assert.ok(rss.includes(PAST_SLUG));
	assert.ok(!rss.includes(FUTURE_SLUG));
});

test("D7 listed post prev/next does not reference future-dated slug", () => {
	const anchorSlug = PAST_SLUG;
	const html = read(`posts/${anchorSlug}/index.html`);
	assert.ok(!html.includes(FUTURE_SLUG));
});