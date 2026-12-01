#!/usr/bin/env node
// SP-07-BASE binding-outcome observer.
//
// One row per frozen (gate, fixture, outcome) binding: expected value, concrete
// observation, verdict, and evidence. Verdicts are PASS / FAIL / PARTIAL /
// NOT_VERIFIED. Absence caused by a build abort is never counted as PASS: it is
// recorded as NOT_VERIFIED with the build exit and the diagnostic that aborted it.
//
// Usage:
//   node check-outcomes.mjs --case NAME --outcome ID --fixture FX --surface S \
//     --dist DIR --build-exit N --log FILE [--expected V] [--slug S] [--title T] \
//     [--probe JSON] [--tarball TGZ] --out TSV
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const CASE = opt("--case");
const OUTCOME = opt("--outcome");
const FIXTURE = opt("--fixture");
const SURFACE = opt("--surface");
const DIST = opt("--dist", "");
const BUILD_EXIT = Number(opt("--build-exit", "1"));
const LOG = opt("--log", "");
const EXPECTED = opt("--expected", "");
const SLUG = opt("--slug", "");
const TITLE = opt("--title", "");
const PROBE = opt("--probe", "");
const TARBALL = opt("--tarball", "");
const BODY = opt("--body", "");
const OUT = path.resolve(opt("--out"));

const logText = LOG && fs.existsSync(LOG) ? fs.readFileSync(LOG, "utf8") : "";
const probe = PROBE && fs.existsSync(PROBE) ? JSON.parse(fs.readFileSync(PROBE, "utf8")) : null;

function listFiles(dir) {
  const out = [];
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const abs = path.join(d, e.name);
      if (e.isDirectory()) walk(abs); else if (e.isFile()) out.push(path.relative(dir, abs).replaceAll("\\", "/"));
    }
  };
  walk(dir);
  return out.sort();
}
const files = DIST ? listFiles(DIST) : [];
const read = (rel) => fs.readFileSync(path.join(DIST, rel), "utf8");
const has = (rel) => files.includes(rel);
const buildOk = BUILD_EXIT === 0;
const html = files.filter((f) => f.endsWith(".html"));
const text = files.filter((f) => /\.(html|xml|txt|md|json|js|css|svg)$/.test(f));

let expected = EXPECTED;
let observed = "";
let verdict = "NOT_VERIFIED";
let detail = "";
let evidence = "";

function pass(o, d, e) { verdict = "PASS"; observed = o; detail = d; evidence = e; }
function fail(o, d, e) { verdict = "FAIL"; observed = o; detail = d; evidence = e; }
function partial(o, d, e) { verdict = "PARTIAL"; observed = o; detail = d; evidence = e; }
function nv(o, d, e) { verdict = "NOT_VERIFIED"; observed = o; detail = d; evidence = e; }
function cand(o, d, e) { verdict = "CANDIDATE"; observed = o; detail = d; evidence = e; }

function diag(pattern) {
  return logText.split("\n").find((line) => new RegExp(pattern).test(line)) ?? "";
}
const safeRead = (rel) => { try { return read(rel); } catch { return ""; } };
const mentions = (hay, needle) => needle !== "" && hay.toLowerCase().includes(needle.toLowerCase());
const routeNeedle = SLUG ? `/posts/${SLUG}` : "";
const contentNeedle = BODY || TITLE;

// Surface probes. Each returns the list of artifacts that carry the target.
function occurrences(surface) {
  const slugNeedle = SLUG ? `/posts/${SLUG}` : "";
  const hit = (rel) => {
    const body = safeRead(rel);
    return mentions(body, SLUG) || mentions(body, TITLE) || (slugNeedle !== "" && body.includes(slugNeedle));
  };
  const hitContent = (rel) => {
    const body = safeRead(rel);
    return mentions(body, contentNeedle) || (BODY !== "" && mentions(body, BODY));
  };
  switch (surface) {
    case "build":
      return files.filter((f) => f.includes(SLUG) || hit(f));
    case "html":
      return html.filter((f) => f.includes(SLUG) || hit(f));
    case "list":
      return html.filter((f) => /^(index\.html|archive\/index\.html|[a-z]{2}\/(index\.html|archive\/index\.html))$/.test(f) && hit(f));
    case "taxonomy":
      return html.filter((f) => /(^|\/)tags\//.test(f) && hit(f));
    case "related":
      return html.filter((f) => !f.includes(SLUG) && hit(f));
    case "sitemap":
      return files.filter((f) => f.endsWith("sitemap.xml") && hit(f));
    case "rss":
      return files.filter((f) => f.endsWith("rss.xml") && hit(f));
    case "atom":
      return files.filter((f) => f.endsWith("atom.xml") && hit(f));
    case "pagefind":
      return files.filter((f) => /(^|\/)pagefind\//.test(f) && hitContent(f));
    case "llms_txt":
      return files.filter((f) => /(^|\/)llms\.txt$/.test(f) && hit(f));
    case "llms_full":
      return files.filter((f) => /(^|\/)llms-full\.txt$/.test(f) && hit(f));
    case "mirror":
      return files.filter((f) => f.endsWith(".md") && hit(f));
    case "og":
      return html.filter((f) => /<meta[^>]+(?:property|name)="og:(?:title|url)"[^>]+content="[^"]*"/i.test(safeRead(f)) && hit(f));
    case "jsonld":
      return html.filter((f) => /application\/ld\+json/i.test(safeRead(f)) && hit(f));
    case "index_exports":
      return files.filter((f) => /(^|\/)(index|search-index|search)\.json$/.test(f) && hit(f));
    case "assets":
      return files.filter((f) => !f.endsWith(".html") && /\.(svg|js|css|json|woff2?|png|jpg|webp|pdf)$/.test(f) && hitContent(f));
    case "logs_cache":
      return mentions(logText, contentNeedle) ? ["build log"] : [];
    case "npm_tarball": {
      if (!TARBALL || !fs.existsSync(TARBALL)) return [];
      const buf = fs.readFileSync(TARBALL).toString("latin1");
      return mentions(buf, contentNeedle) ? [path.basename(TARBALL)] : [];
    }
    case "deploy_cache":
      return probe?.after?.files ?? [];
    default:
      return [];
  }
}

switch (CASE) {
  case "state-surface": {
    // expected ABSENT / PRESENT / DEV_ONLY / PRUNE on a state fixture surface.
    const distSurface = !["npm_tarball", "logs_cache"].includes(SURFACE);
    if (!buildOk && distSurface) {
      const abort = diag("\\[(TAXONOMY|LEGACY|CONTENT|CONFIG)_[A-Z_]+\\]") || `exit=${BUILD_EXIT}`;
      nv("ERROR", `build aborted (exit=${BUILD_EXIT}); ${abort}; absence/existence cannot be attributed to the ${SURFACE} surface`, "logs/30-build-" + (probe?.site ?? "site") + "-npm.log");
      break;
    }
    if (!buildOk && !distSurface) {
      // The candidate tarball and the build log exist independently of the site
      // build; their absence checks are still meaningful.
    }
    const found = occurrences(SURFACE);
    if (EXPECTED === "PRESENT") {
      if (found.length) pass("PRESENT", `${SURFACE}: ${found.length} artifact(s) carry the target`, found.slice(0, 5).join(","));
      else fail("ABSENT", `${SURFACE}: no artifact carries ${SLUG || TITLE}`, `inventories/${probe?.site ?? "site"}-dist-files.txt`);
    } else if (EXPECTED === "DEV_ONLY") {
      if (!found.length) pass("DEV_ONLY", `production ${SURFACE} carries no artifact (dev preview not exercised; OD-07 allows dev-only)` , `inventories/${probe?.site ?? "site"}-dist-files.txt`);
      else fail("PRESENT", `production ${SURFACE} leaked ${found.length} artifact(s)`, found.slice(0, 5).join(","));
    } else if (EXPECTED === "PRUNE") {
      if (!found.length) pass("PRUNE", `${SURFACE}: no prior artifact survives the rebuild`, `probes/${OUTCOME}-prune.json`);
      else fail("PRESENT", `${SURFACE}: ${found.length} prior artifact(s) survived`, found.slice(0, 5).join(","));
    } else {
      if (!found.length) pass("ABSENT", `${SURFACE}: no artifact carries ${SLUG || TITLE}`, `inventories/${probe?.site ?? "site"}-dist-files.txt`);
      else fail("PRESENT", `${SURFACE}: ${found.length} artifact(s) leaked: ${found.slice(0, 5).join(",")}`, found.slice(0, 5).join(","));
    }
    break;
  }

  case "build-error": {
    expected = "ERROR";
    if (buildOk) {
      fail("PRESENT", "build exited 0; the input must fail closed", "logs/30-build-state-combos-npm.log");
      break;
    }
    const legacy = diag("LEGACY_ENCRYPTED_FAIL_CLOSED");
    if (legacy) pass("ERROR", `build exit=${BUILD_EXIT} with ${legacy.trim().slice(0, 160)}`, "logs/30-build-state-combos-npm.log");
    else nv("ERROR", `build exit=${BUILD_EXIT} but no fail-closed diagnostic for the protected input`, "logs/30-build-state-combos-npm.log");
    break;
  }

  case "determinism": {
    expected = "STABLE";
    const p = probe ?? {};
    if (!p.clean_ok) {
      fail("ERROR", `the determinism fixture does not build (exit=${p.build_exit}); L2 byte determinism cannot be established`, "determinism/multi-en-ja-binding.json");
      break;
    }
    const sameSet = p.l1_equal && p.l2_equal && p.l3_equal;
    if (p.builds >= 3 && sameSet && p.files > 0) {
      pass("STABLE", `${p.builds} builds (2 cold, 1 warm) over ${p.files} files: identical file set, identical per-file bytes, identical L3 manifest ${p.l3}`, "determinism/multi-en-ja-binding.json");
    } else if (p.l1_equal && p.l3_equal) {
      partial("STABLE", `file set and L3 stable but per-file bytes differ across builds`, "determinism/multi-en-ja-binding.json");
    } else {
      fail("CHANGED", `cold/warm builds are not byte-identical (files ${p.files}, l1=${p.l1_equal}, l2=${p.l2_equal}, l3=${p.l3_equal})`, "determinism/multi-en-ja-binding.json");
    }
    break;
  }

  case "cache-corrupt": {
    expected = "PRESENT";
    const p = probe ?? {};
    if (!p.clean_ok) {
      nv("NOT_VERIFIED", `the clean fixture build fails (exit=${p.build_exit}), so corrupt-cache handling cannot be isolated from the baseline failure`, "cache/multi-en-ja-binding.json");
      break;
    }
    const handled = p.corrupt_build_exit !== 0 || p.corrupt_output_equals_clean;
    const noStale = p.stale_artifact_absent === true && p.stale_mirror_absent === true;
    if (handled && noStale) {
      pass("PRESENT", `corrupt data-store: build exit=${p.corrupt_build_exit}, output ${p.corrupt_output_equals_clean ? "byte-identical to a cold rebuild" : "failed closed"}; after a content deletion no stale artifact survived`, "cache/multi-en-ja-binding.json");
    } else if (handled) {
      partial("PRESENT", `corrupt cache handled but stale artifacts survived (artifact_absent=${p.stale_artifact_absent}, mirror_absent=${p.stale_mirror_absent})`, "cache/multi-en-ja-binding.json");
    } else {
      fail("STALE", "corrupt cache produced output that differs from a cold rebuild", "cache/multi-en-ja-binding.json");
    }
    break;
  }

  case "scale": {
    expected = "PRESENT";
    const p = probe ?? {};
    if (!p.build_ok) {
      fail("ERROR", `scale-300 build exit=${p.build_exit}: ${p.diagnostic ?? "no diagnostic"}`, "scale/scale-300-binding.json");
      break;
    }
    const okCount = p.post_pages >= 300;
    if (okCount) pass("PRESENT", `300-post set built: ${p.post_pages} post pages, ${p.files} files, cold ${p.cold_seconds}s / warm ${p.warm_seconds}s`, "scale/scale-300-binding.json");
    else fail("PARTIAL", `build succeeded but only ${p.post_pages} post pages were emitted`, "scale/scale-300-binding.json");
    break;
  }

  case "trans-build": {
    expected = "PRESENT";
    const p = probe ?? {};
    if (!p.build_ok) {
      fail("ERROR", `snapshot build exit=${p.build_exit}`, p.log ?? "logs/transitions");
      break;
    }
    const missing = (p.expect_routes ?? []).filter((r) => !(p.routes ?? []).includes(r));
    if (!missing.length) pass("PRESENT", `snapshot builds on its own (exit 0) with ${p.routes.length} HTML routes, including ${(p.expect_routes ?? []).join(",")}`, p.inventory ?? "transitions");
    else fail("ABSENT", `snapshot build exit 0 but routes missing: ${missing.join(",")}`, p.inventory ?? "transitions");
    break;
  }

  case "trans-prune": {
    expected = "PRUNE";
    const p = probe ?? {};
    if (!p.build_ok) {
      nv("NOT_VERIFIED", `in-place rebuild failed (exit=${p.build_exit}); pruning cannot be observed`, p.log ?? "transitions");
      break;
    }
    const survivors = (p.stale ?? []).filter((rel) => (p.after_files ?? []).includes(rel));
    if (!survivors.length) pass("PRUNE", `${(p.stale ?? []).length} prior-snapshot artifact(s) checked; none survived the in-place rebuild`, p.evidence ?? "transitions");
    else fail("PRESENT", `${survivors.length} prior artifact(s) survived: ${survivors.slice(0, 5).join(",")}`, p.evidence ?? "transitions");
    break;
  }

  case "trans-sitemap": {
    expected = "ABSENT";
    const p = probe ?? {};
    if (!p.build_ok) {
      nv("NOT_VERIFIED", `v3 build exit=${p.build_exit}`, p.log ?? "transitions");
      break;
    }
    const bad = (p.sitemap_forbidden ?? []).filter((s) => (p.sitemap_slugs ?? []).includes(s));
    const betaHtml = (p.html_routes ?? []).includes("/posts/beta/");
    const betaSitemap = (p.sitemap_slugs ?? []).includes("beta");
    if (!bad.length && betaHtml && !betaSitemap) pass("ABSENT", `sitemap excludes ${(p.sitemap_forbidden ?? []).join(",")} and the noindex beta page; beta HTML is present`, p.evidence ?? "transitions");
    else fail("PRESENT", `sitemap contains forbidden ${bad.join(",") || "(none)"}; betaHtml=${betaHtml} betaInSitemap=${betaSitemap}`, p.evidence ?? "transitions");
    break;
  }

  case "incremental-candidate": {
    expected = "CANDIDATE";
    const p = probe ?? {};
    cand("CANDIDATE", `ICR-OD-08 remains open; observed: incremental cache directory ${p.cache_dir ?? "(none)"}; --force ${p.force ?? "(no such flag)"}; option A (default off) and option B (enable now) are recorded as candidate probes only`, p.evidence ?? "probes/incremental-candidate.json");
    break;
  }

  default:
    inc(`outcome-${OUTCOME}`, `unknown case ${CASE}`, "-");
    process.exitCode = 0;
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, "outcome_id\tfixture_id\tsurface\texpected\tobserved\tverdict\tdetail\tevidence\n" +
  [OUTCOME, FIXTURE, SURFACE, expected, observed, verdict, detail, evidence].map((v) => String(v).replaceAll("\t", " ").replaceAll("\n", " ")).join("\t") + "\n");
