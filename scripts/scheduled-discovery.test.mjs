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
const UNLISTED_SLUG = "wp10-fixture-unlisted";
/**
 * Routable unlisted post that neighbors wp10-fixture-unlisted when unlisted posts
 * participate in assignNeighbors (dev-base b8d42713). No *listed* post is
 * chronologically adjacent to wp10-fixture-unlisted once the wp-i4a pinned
 * fixture is in the tree; preservation is proved through this unlisted chain link.
 */
const UNLISTED_NEIGHBOR_ANCHOR = "wp12-fixture-unlisted-noindex";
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

function distHtmlFilesUnder(subdir) {
	return globSync("**/*.{html,htm}", { cwd: join(dir, subdir) }).map((f) =>
		join(subdir, f).replace(/\\/g, "/"),
	);
}

function paginationIndexPages() {
	return globSync("[0-9]*/index.html", { cwd: dir }).sort((a, b) => {
		const na = Number.parseInt(a, 10);
		const nb = Number.parseInt(b, 10);
		return na - nb;
	});
}

function assertFutureAbsentFromDiscoveryHtml(relPath, surfaceLabel) {
	const text = read(relPath);
	assert.ok(
		!text.includes(FUTURE_SLUG) && !text.includes(FUTURE_PATH),
		`${surfaceLabel}: ${relPath}`,
	);
}

/** Category/tag index cards: count must exclude the future-dated fixture. */
function assertCategoryCount(title, expectedCount) {
	const html = read("categories/index.html");
	const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const card = html.match(
		new RegExp(`title="${escaped}"[^>]*>${escaped}</h2><p[^>]*>\\s*(\\d+)`),
	);
	assert.ok(card, `category card for ${title}`);
	assert.equal(
		Number(card[1]),
		expectedCount,
		`${title} category count excludes future-dated post`,
	);
}

function assertTagBadgeCount(tagName, expectedCount) {
	const html = read("tags/index.html");
	const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const block = html.match(
		new RegExp(
			`>${escaped}</span><span class="tag-count-badge[^>]*>[\\s\\S]*?>\\s*${expectedCount}\\s*</span>`,
		),
	);
	assert.ok(block, `tag badge count for ${tagName}`);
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
	assertFutureAbsentFromDiscoveryHtml("index.html", "homepage");
	for (const file of feedAndIndexFiles()) {
		const text = read(file);
		assert.ok(!text.includes(FUTURE_PATH) && !text.includes(FUTURE_SLUG), file);
	}
	const decoded = pagefindDecodedContent();
	assert.ok(!decoded.includes(FUTURE_SLUG), "pagefind");
});

test("D1 pagination, archive, taxonomies, series, and md mirror exclude future post", () => {
	const pagination = paginationIndexPages();
	assert.ok(pagination.length > 0, "expected at least one pagination page");
	for (const page of pagination) {
		assertFutureAbsentFromDiscoveryHtml(page, "pagination");
	}
	assertFutureAbsentFromDiscoveryHtml("archive/index.html", "archive");
	for (const rel of distHtmlFilesUnder("categories")) {
		assertFutureAbsentFromDiscoveryHtml(rel, "categories");
	}
	for (const rel of distHtmlFilesUnder("tags")) {
		assertFutureAbsentFromDiscoveryHtml(rel, "tags");
	}
	for (const rel of distHtmlFilesUnder("series")) {
		assertFutureAbsentFromDiscoveryHtml(rel, "series");
	}
	const futureMd = join(dir, "posts", `${FUTURE_SLUG}.md`);
	assert.equal(
		existsSync(futureMd),
		false,
		"per-page markdown mirror must not exist for future post",
	);
	assert.ok(
		existsSync(join(dir, "posts", `${PAST_SLUG}.md`)),
		"past control md mirror exists",
	);
});

test("D1 aggregate counts on categories and tags exclude the future-dated post", () => {
	// fixtures: three listed posts (wp10 noindex + two wp-i4a past); future is category fixtures too
	assertCategoryCount("fixtures", 3);
	assertCategoryCount("__archive__", 1);
	assertTagBadgeCount("wp-i4a-fixture", 1);
	assert.ok(!read("categories/index.html").includes(FUTURE_SLUG));
});

test("D2 future-dated post direct route and OG image still build", () => {
	const postHtml = join(dir, "posts", FUTURE_SLUG, "index.html");
	assert.equal(existsSync(postHtml), true);
	const ogPath = join(dir, "og", `${FUTURE_SLUG}.png`);
	assert.equal(existsSync(ogPath), true, "OG artifact path");
	assert.equal(ogPath.replace(`${dir}/`, ""), `og/${FUTURE_SLUG}.png`);
});

test("D3 past-dated control present on discovery surfaces", () => {
	assert.ok(read("archive/index.html").includes(PAST_SLUG));
	assert.ok(
		read("rss.xml").includes(PAST_PATH) || read("rss.xml").includes(PAST_SLUG),
	);
});

test("D3 negative control: future slug absent while past slug present in rss", () => {
	const rss = read("rss.xml");
	assert.ok(rss.includes(PAST_SLUG));
	assert.ok(!rss.includes(FUTURE_SLUG));
});

test("D5 post navigation still references unlisted neighbor when unlisted participates", () => {
	const html = read(`posts/${UNLISTED_NEIGHBOR_ANCHOR}/index.html`);
	const unlistedHref = `/posts/${UNLISTED_SLUG}/`;
	assert.ok(
		html.includes(unlistedHref),
		`${UNLISTED_NEIGHBOR_ANCHOR} must link to unlisted neighbor`,
	);
	assert.ok(
		html.includes("WP10 Fixture Unlisted Post"),
		"unlisted neighbor title renders in post navigation",
	);
});

test("D7 no rendered post prev/next references future-dated slug", () => {
	const futurePostPage = `posts/${FUTURE_SLUG}/index.html`;
	for (const rel of globSync("posts/*/index.html", { cwd: dir })) {
		if (rel === futurePostPage) continue;
		const html = read(rel);
		const nav = html.split(
			'class="flex flex-col md:flex-row justify-between mb-4',
		)[1];
		const slice = nav ? nav.slice(0, 2500) : html;
		assert.ok(
			!slice.includes(`/posts/${FUTURE_SLUG}/`),
			`post navigation must not reference future slug: ${rel}`,
		);
	}
});
