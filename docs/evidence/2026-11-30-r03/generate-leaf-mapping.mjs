// Generator for E1b-firefly-config-leaf-mapping.csv (R3-D1)
// Input: frozen Matrix v2 G2 record docs/evidence/2026-11-29-g2-product-alignment/A-code-inventory.csv (450 area=config rows)
// Run from repo root: node docs/evidence/2026-11-30-r03/generate-leaf-mapping.mjs
import { readFileSync, writeFileSync } from "node:fs";

const SRC = "docs/evidence/2026-11-29-g2-product-alignment/A-code-inventory.csv";
const OUT = "docs/evidence/2026-11-30-r03/E1b-firefly-config-leaf-mapping.csv";

// Class precedence: SECRET > TRIM-DEPENDENT > FRAMEWORK-GLUE > PUBLIC-DATA (instance) > module default.
const TRIM_MODULES = new Set([
	"live2dWidgetConfig", "spineModelConfig", // F-61/F-62 REMOVE candidates (pioConfig.ts)
	"sakuraConfig",                            // F-60 REMOVE candidate (effectsConfig.ts)
	"dynamicConfig",                           // F-48 REMOVE candidate
	"musicPlayerConfig",                       // F-63 REMOVE candidate (music assets)
	"galleryConfig",                           // F-50 REMOVE candidate
]);
const TRIM_PREFIXES = { siteConfig: ["vndb."] }; // VNDB page is a REMOVE candidate (#3 trim list)
const SECRET_PATTERNS = [/\.apiToken$/, /\.clientId$/, /\.password$/, /\.passwordHint$/];
// Leaf consumed only as framework wiring; the value's canonical home is astro.config / astro:config.
const GLUE_KEYS = { siteConfig: ["site_url"] };
// astro.config.mjs consumption evidence (channel column), keyed by module.
const CHANNEL_EXACT = {
	"siteConfig.site_url": "astro.config.mjs:111,140,390 (Astro site + canonical URLs)",
	"siteConfig.pages": "astro.config.mjs:312-348 (route gating)",
	"commentConfig.type": "astro.config.mjs:343 (comment gating)",
};
const CHANNEL_PREFIX = {
	"siteConfig.post.rehypeCallouts.": "astro.config.mjs:362,379,435 (markdown pipeline)",
	"siteConfig.imageOptimization.noReferrerDomains": "astro.config.mjs:388 (rehype-external-links)",
	expressiveCodeConfig: "astro.config.mjs:233-262 (EC integration wiring)",
	fontConfig: "astro.config.mjs:148-151 (Astro fonts API)",
};
// Public targets (candidate migration destinations).
const DATA_TARGET = {
	LinkPresets: "suntory.yaml#nav.items (declarative preset/custom entries; internal resolution: LinkPresets enum + i18n)",
	sponsorConfig: "suntory.yaml#sponsor.items or data file (R1)",
	friendsPageConfig: "suntory.yaml#friends.items or data file (R1)",
};
const DEFAULT_TARGET = {
	siteConfig: "suntory.yaml#site / #content / #site.external (identifiers)",
	displaySettingsConfig: "suntory.yaml#display",
	analyticsConfig: "suntory.yaml#features.analytics",
	announcementConfig: "suntory.yaml#announcement",
	booknavPageConfig: "suntory.yaml#booknav",
	commentConfig: "suntory.yaml#features.comment",
	coverImageConfig: "suntory.yaml#content.coverImage",
	dynamicConfig: "suntory.yaml#features.dynamic",
	effectsConfig: "suntory.yaml#features.effects",
	expressiveCodeConfig: "suntory.yaml#content.code (integration translates)",
	fontConfig: "suntory.yaml#fonts (integration translates fonts API wiring)",
	friendsPageConfig: "suntory.yaml#friends",
	galleryConfig: "suntory.yaml#features.gallery",
	licenseConfig: "suntory.yaml#content.license",
	mermaidConfig: "suntory.yaml#content.mermaid",
	musicConfig: "suntory.yaml#features.music",
	navBarConfig: "suntory.yaml#nav",
	plantumlConfig: "suntory.yaml#content.plantuml",
	profileConfig: "suntory.yaml#profile",
	sidebarConfig: "suntory.yaml#layout",
	siteConfig: "suntory.yaml#site",
	sponsorConfig: "suntory.yaml#sponsor",
	backgroundWallpaper: "suntory.yaml#wallpaper",
};
function moduleTargetPrefix(m) {
	if (m === "sidebarLayoutConfig") return "suntory.yaml#layout.sidebar";
	if (m === "LinkPresets") return "suntory.yaml#nav.items";
	if (m === "live2dWidgetConfig") return "suntory.yaml#features.live2d";
	if (m === "spineModelConfig") return "suntory.yaml#features.spine";
	if (m === "sakuraConfig") return "suntory.yaml#features.effects.sakura";
	if (m === "musicPlayerConfig") return "suntory.yaml#features.music";
	if (m === "dynamicConfig") return "suntory.yaml#features.dynamic";
	if (m === "galleryConfig") return "suntory.yaml#features.gallery";
	if (m === "backgroundWallpaper") return "suntory.yaml#wallpaper";
	if (m === "friendsPageConfig") return "suntory.yaml#friends";
	if (m === "navBarSearchConfig") return "suntory.yaml#nav.search";
	if (m === "displaySettingsConfig") return "suntory.yaml#display";
	if (m === "expressiveCodeConfig") return "suntory.yaml#content.code";
	return DEFAULT_TARGET[m] ?? "suntory.yaml";
}

const raw = readFileSync(SRC, "utf8").split("\n").filter(Boolean);
const header = raw[0].split(",");
const ix = Object.fromEntries(header.map((h, i) => [h, i]));
const out = [
	"uid,seq,domain_id,config_path,key,is_instance,r3_class,subtype,channel,candidate_target,rationale",
];
let n = 0;
const tally = {};
for (const line of raw.slice(1)) {
	const c = line.split(",");
	if (c[ix.area] !== "config") continue;
	n++;
	const mod = c[ix.feature];
	const key = c[ix.key];
	const isInst = key.includes("[");
	let cls, subtype, note;
	if (SECRET_PATTERNS.some((re) => re.test(key))) {
		cls = "SECRET";
		subtype = "credential";
		note = "commit-unsafe as YAML; env-only";
	} else if (TRIM_MODULES.has(mod) || (TRIM_PREFIXES[mod] ?? []).some((p) => key.startsWith(p))) {
		cls = "TRIM-DEPENDENT";
		subtype = isInst ? "entity-data" : "feature-setting";
		note = "REMOVE/OPTIONAL candidate (#3 trim list); migration deferred to Owner trim decision";
	} else if ((GLUE_KEYS[mod] ?? []).includes(key)) {
		cls = "FRAMEWORK-GLUE";
		subtype = "framework-input";
		note = "canonical home is Astro config; theme reads astro:config/server";
	} else if (isInst) {
		cls = "PUBLIC-DATA";
		subtype = "entity-data";
		note = "instance row (G3 class: 实例数据)";
	} else if (mod === "LinkPresets") {
		cls = "PUBLIC-DATA";
		subtype = "entity-data";
		note = "nav link instances (preset refs resolved internally)";
	} else if (mod === "sponsorConfig" || mod === "friendsPageConfig") {
		cls = "PUBLIC-DATA";
		subtype = "entity-data";
		note = "entity list";
	} else {
		cls = "PUBLIC-VALUE";
		subtype = "value";
		note = "";
	}
	const target =
		cls === "SECRET"
			? "env var at build (no suntory.yaml key) — R11 boundary"
			: cls === "TRIM-DEPENDENT"
				? `deferred (trim decision); if retained: ${moduleTargetPrefix(mod)}`
				: cls === "FRAMEWORK-GLUE"
					? "astro.config.mjs site / astro:config/server (not a suntory.yaml key)"
					: DATA_TARGET[mod] ?? `${moduleTargetPrefix(mod)} (${key})`;
	const chan =
		CHANNEL_EXACT[`${mod}.${key}`] ??
		Object.entries(CHANNEL_PREFIX).find(([k]) => `${mod}.${key}`.startsWith(k))?.[1] ??
		"runtime";
	const csvEscape = (v) => (/[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);
	out.push(
		[`R3-L${String(n).padStart(3, "0")}`, n, c[ix.domain_id], c[ix.config_path], csvEscape(key), isInst ? "yes" : "no", cls, subtype, csvEscape(chan), csvEscape(target), csvEscape(note)].join(","),
	);
	tally[cls] = (tally[cls] ?? 0) + 1;
}
writeFileSync(OUT, out.join("\n") + "\n");
console.log(`rows=${n} classes=${JSON.stringify(tally)}`);
