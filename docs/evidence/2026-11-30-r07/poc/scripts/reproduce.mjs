// Single reproduction entry for the R7 PoC final closeout — hard-gated harness.
// Gate semantics:
//  - every spawned step records exit_code in results.json; positive steps
//    require exit 0; negative steps require a nonzero exit AND the expected
//    error signature (error_type "matched" | "MISMATCH");
//  - determinism / disabled / 404-mode / fail-closed / stale rename+delete are
//    real assertions (scenario_checks), not log observations;
//  - the disabled gate covers ALL locales: no llms.txt, no llms-full.txt, no
//    Markdown mirrors, no HTML discovery links, while public HTML stays up;
//  - the stale gate checks old/new HTML, old/new mirror, llms.txt and
//    llms-full.txt path AND content residue;
//  - fixture mutations run inside try/catch/finally and are always restored;
//  - a gate self-check injects a real assertion failure (corrupts an artifact),
//    REQUIRES the validator to exit nonzero, then restores the bytes — proving
//    "npm run reproduce" returns nonzero on regressions;
//  - overall PASS requires zero unexpected failures; otherwise exit 1.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync, mkdirSync, readdirSync, readFileSync, renameSync,
  rmSync, writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "results");
const DIST = join(ROOT, "dist");
const POSTS = join(ROOT, "src", "content", "posts");
mkdirSync(OUT, { recursive: true });
for (const e of readdirSync(OUT)) rmSync(join(OUT, e), { recursive: true, force: true });

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const node = process.execPath;
const astroBin = join(ROOT, "node_modules", ".bin", process.platform === "win32" ? "astro.cmd" : "astro");

const results = [];
const scenarioChecks = [];

function assert(scenario, name, ok, detail = "") {
  scenarioChecks.push({ scenario, name, ok: !!ok, detail });
  console.log(`RESULT ${scenario}/${name} ${ok ? "OK" : "FAIL"}${detail ? ` (${detail})` : ""}`);
}

function run(label, cmd, args, env = {}, expectExit = 0, errorMatch = null) {
  const r = spawnSync(cmd, args, { cwd: ROOT, env: { ...process.env, ...env }, encoding: "utf8", maxBuffer: 64e6 });
  const out = (r.stdout ?? "") + (r.stderr ?? "");
  writeFileSync(join(OUT, `${label}.log`), out);
  const code = typeof r.status === "number" ? r.status : -1;
  const m = out.match(/(\d+)\/(\d+) checks passed/);
  let errorType = null;
  let ok = expectExit === "nonzero" ? code !== 0 : code === expectExit;
  if (errorMatch) {
    errorType = errorMatch.test(out) ? "matched" : "MISMATCH";
    if (errorType === "MISMATCH") ok = false;
  }
  const result = {
    label,
    command: [cmd, ...args].join(" "),
    env: Object.keys(env).length ? env : undefined,
    exit_code: code,
    expected_exit: expectExit,
    error_type: errorType,
    ok,
    assertions: m ? Number(m[2]) : null,
    passed: m ? Number(m[1]) : null,
  };
  console.log(`RESULT ${label} exit=${code} expected=${expectExit} ok=${ok} assertions=${result.assertions ?? "n/a"} passed=${result.passed ?? "n/a"}`);
  results.push(result);
  return result;
}

const sha = (p) => createHash("sha256").update(readFileSync(p)).digest("hex");
const fmtHashes = (h) => Object.entries(h).map(([k, v]) => `${v}  ${k}`).sort().join("\n") + "\n";
function walkFiles(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? walkFiles(p) : [p];
  });
}
function artifactHashes() {
  const out = {};
  for (const p of walkFiles(DIST)) out[relative(DIST, p).replaceAll("\\", "/")] = sha(p);
  return out;
}
const distRels = () => walkFiles(DIST).map((p) => relative(DIST, p).replaceAll("\\", "/"));

// ---- mutable fixtures; always restored -------------------------------------
const NOPASS = join(POSTS, "encrypted-nopass.md");
const GUIDE = join(POSTS, "guide.md");
const GUIDE_RENAMED = join(POSTS, "guide-renamed.md");
let guideText = null;
let rootHashes = null;
let secondHashes = null;
let finalHashes = null;
let crashed = null;

try {
  // 0. deps + deterministic scale fixtures
  run("00_install", npm, ["ci", "--no-audit", "--no-fund", "--registry=https://registry.npmjs.org"]);
  run("01_scale", node, ["scripts/gen-scale.mjs"]);

  // 1. root build + full validation
  run("10_build_root", astroBin, ["build"]);
  run("11_verify_root", node, ["tests/verify.mjs"]);
  rootHashes = artifactHashes();
  writeFileSync(join(OUT, "artifacts-root.sha256"), fmtHashes(rootHashes));

  // 2. determinism: byte-identical rebuild (hard assertion)
  run("12_rebuild", astroBin, ["build"]);
  secondHashes = artifactHashes();
  writeFileSync(join(OUT, "artifacts-rebuild.sha256"), fmtHashes(secondHashes));
  assert("determinism", "rebuild byte-identical",
    JSON.stringify(rootHashes) === JSON.stringify(secondHashes), `${Object.keys(rootHashes).length} files`);

  // 3. base path
  run("20_build_base", astroBin, ["build"], { POIC_BASE: "blog" });
  run("21_verify_base", node, ["tests/verify.mjs"], { POIC_BASE: "blog" });

  // 4. D6 prefixed default locale
  run("30_build_prefix", astroBin, ["build"], { POIC_PREFIX: "1" });
  run("31_verify_prefix", node, ["tests/verify.mjs", "--prefix"], { POIC_PREFIX: "1" });

  // 5. disabled: zero LLM artifacts, zero discovery links, all locales (hard assertions)
  run("40_build_disabled", astroBin, ["build"], { POIC_DISABLE: "1" });
  {
    const rels = distRels();
    const txts = rels.filter((f) => f.endsWith(".txt"));
    const mds = rels.filter((f) => f.endsWith(".md"));
    const htmls = rels.filter((f) => f.endsWith(".html"));
    let linked = 0;
    for (const f of htmls) {
      const s = readFileSync(join(DIST, f), "utf8");
      if (/rel="alternate" type="text\/markdown"/.test(s) || /rel="describedby"/.test(s)) linked++;
    }
    assert("disabled", "no llms.txt/llms-full.txt any locale", txts.length === 0, txts.slice(0, 5).join(",") || "none");
    assert("disabled", "no markdown mirrors", mds.length === 0, mds.slice(0, 5).join(",") || "none");
    assert("disabled", "public html still published incl. ja (D4)", htmls.length > 0 && htmls.some((f) => f.startsWith("ja/")), `${htmls.length} html`);
    assert("disabled", "no discovery links in any html", linked === 0, `${linked} pages with links`);
  }

  // 5b. 404-mode control: Response(404) still writes stub files (G5 anti-pattern, documented residual)
  run("41_build_404mode", astroBin, ["build"], { POIC_404MODE: "1" });
  for (const f of ["llms.txt", "llms-full.txt", "ja/llms.txt"]) {
    const p = join(DIST, f);
    assert("404mode", `stub residual ${f}`, existsSync(p) && readFileSync(p, "utf8").includes("Not Found"));
  }

  // 5c. clean rebuild restores correct state
  run("42_build_root_again", astroBin, ["build"]);

  // 6. fail-closed encryption: nonzero exit AND error type
  guideText = readFileSync(GUIDE, "utf8");
  writeFileSync(NOPASS, "---\ntitle: Broken Encryption\npublished: 2026-01-01\nencrypted: true\n---\nBODY-NEVER-EMITTED\n");
  run("43_fail_closed", astroBin, ["build"], {}, "nonzero", /Encrypted posts require a non-empty password/);
  rmSync(NOPASS, { force: true });

  // 7. stale outputs: rename then delete (hard assertions: paths AND content, html+mirror+index+full)
  rmSync(DIST, { recursive: true, force: true });
  run("50_build_before_stale", astroBin, ["build"]);
  renameSync(GUIDE, GUIDE_RENAMED);
  run("51_build_after_rename", astroBin, ["build"]);
  {
    const idx = readFileSync(join(DIST, "llms.txt"), "utf8");
    const full = readFileSync(join(DIST, "llms-full.txt"), "utf8");
    assert("stale_rename", "old html gone", !existsSync(join(DIST, "posts", "guide", "index.html")));
    assert("stale_rename", "new html exists", existsSync(join(DIST, "posts", "guide-renamed", "index.html")));
    assert("stale_rename", "old mirror gone", !existsSync(join(DIST, "posts", "guide", "index.md")));
    assert("stale_rename", "new mirror exists", existsSync(join(DIST, "posts", "guide-renamed", "index.md")));
    assert("stale_rename", "index drops old path", !idx.includes("posts/guide/") && !idx.includes("posts/guide/index.md"));
    assert("stale_rename", "index lists new path", idx.includes("posts/guide-renamed/"));
    // Path-residue semantics: the doc CONTENT legitimately survives the rename
    // under the new path (title/body are not stale); only the old path and its
    // doc block (canonical/mirror lines) must disappear.
    assert("stale_rename", "full drops old doc block",
      !full.includes("- Canonical source: https://example.com/posts/guide/") &&
      !full.includes("- Markdown mirror: https://example.com/posts/guide/index.md") &&
      !full.includes("](posts/guide/index.md)") &&
      full.includes("## Setup Guide"));
    assert("stale_rename", "full contains new path", full.includes("- Canonical source: https://example.com/posts/guide-renamed/"));
  }
  rmSync(GUIDE_RENAMED, { force: true });
  writeFileSync(GUIDE, guideText);
  run("52_build_after_delete", astroBin, ["build"]);
  {
    const idx = readFileSync(join(DIST, "llms.txt"), "utf8");
    const full = readFileSync(join(DIST, "llms-full.txt"), "utf8");
    assert("stale_delete", "html gone", !existsSync(join(DIST, "posts", "guide-renamed", "index.html")));
    assert("stale_delete", "mirror gone", !existsSync(join(DIST, "posts", "guide-renamed", "index.md")));
    // guide.md is legitimately restored before this build: its doc block MUST
    // be back. The delete scenario asserts zero residue of the renamed path.
    assert("stale_delete", "index zero residue", !idx.includes("guide-renamed") && idx.includes("posts/guide/index.md"));
    assert("stale_delete", "full zero residue",
      !full.includes("guide-renamed") &&
      full.includes("## Setup Guide") &&
      full.includes("- Canonical source: https://example.com/posts/guide/"));
  }

  // 8. final root build + validation + hashes
  run("60_final_build", astroBin, ["build"]);
  run("61_final_verify", node, ["tests/verify.mjs"]);
  finalHashes = artifactHashes();
  writeFileSync(join(OUT, "artifacts-final.sha256"), fmtHashes(finalHashes));

  // 9. gate self-check: inject a real assertion failure, REQUIRE the validator
  //    to exit nonzero, then restore the artifact byte-identically.
  const finalIdx = join(DIST, "llms.txt");
  const idxOriginal = readFileSync(finalIdx, "utf8");
  const before = sha(finalIdx);
  writeFileSync(finalIdx, `${idxOriginal}\nja/posts/orphan-ja/ (gate self-check injection)\n`);
  const gate = run("99_gate_selfcheck", node, ["tests/verify.mjs"], {}, "nonzero", /checks passed/);
  assert("gate_selfcheck", "validator fails on corrupted artifact",
    gate.exit_code === 1 && gate.passed !== null && gate.passed < gate.assertions,
    `exit=${gate.exit_code} ${gate.passed}/${gate.assertions}`);
  writeFileSync(finalIdx, idxOriginal);
  assert("gate_selfcheck", "artifact restored byte-identical", sha(finalIdx) === before, before.slice(0, 12));
} catch (e) {
  crashed = String(e?.stack ?? e).split("\n").slice(0, 3).join(" | ");
  console.log(`RESULT harness_crash ${crashed}`);
} finally {
  // restore fixtures on ANY path
  try { if (guideText !== null) writeFileSync(GUIDE, guideText); } catch {}
  rmSync(NOPASS, { force: true });
  rmSync(GUIDE_RENAMED, { force: true });
}

// ---- overall verdict --------------------------------------------------------
const expectedFailures = results.filter((r) => r.expected_exit === "nonzero" && r.ok).length;
const failedResults = results.filter((r) => !r.ok);
const failedChecks = scenarioChecks.filter((c) => !c.ok);
const unexpected = failedResults.length + failedChecks.length + (crashed ? 1 : 0);
const valPassed = results.reduce((a, r) => a + (r.passed ?? 0), 0);
const valTotal = results.reduce((a, r) => a + (r.assertions ?? 0), 0);
const scPassed = scenarioChecks.filter((c) => c.ok).length;
const okSteps = results.length - failedResults.length;
const overall = unexpected === 0 ? "PASS" : "FAIL";

writeFileSync(join(OUT, "results.json"), JSON.stringify({
  generated: new Date().toISOString(),
  node: process.version,
  overall,
  assertion_stats: {
    validator_checks: { passed: valPassed, total: valTotal },
    scenario_checks: { passed: scPassed, total: scenarioChecks.length },
    steps: { ok: okSteps, total: results.length },
    expected_failures: expectedFailures,
    unexpected_failures: unexpected,
  },
  results,
  scenario_checks: scenarioChecks,
  artifact_hashes: { root: rootHashes, rebuild: secondHashes, final: finalHashes },
  harness_crash: crashed,
}, null, 2) + "\n");

console.log(`RESULT overall=${overall} validator=${valPassed}/${valTotal} scenario=${scPassed}/${scenarioChecks.length} steps=${okSteps}/${results.length} expected_failures=${expectedFailures} unexpected_failures=${unexpected}`);
process.exitCode = overall === "PASS" ? 0 : 1;
console.log(`RESULT written ${join(OUT, "results.json")} exit=${process.exitCode}`);
