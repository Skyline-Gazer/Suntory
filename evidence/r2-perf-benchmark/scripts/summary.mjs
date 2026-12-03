#!/usr/bin/env node
// Render results/SUMMARY.md from metrics.json and probe outputs.
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson } from "./lib.mjs";

const metrics = readJson(path.join(ROOT, "results", "metrics.json"));
if (!metrics) throw new Error("results/metrics.json missing; run aggregate.mjs first");

const targets = ["firefly", "hugo", "astro-minimal", "c1-poc5"];
const label = (t) => metrics.rows.find((r) => r.target === t)?.target_label ?? t;
const fmt = (n) => (n === null || n === undefined ? "—" : String(n));

const lines = [];
lines.push("# Baseline results — B2-W0-PERF-BASE");
lines.push("");
lines.push("> Thresholds: **NOT_FROZEN**. Budget adjudication: **NONE**. These are measurements only.");
lines.push("");
lines.push(`Generated: ${metrics.generated_at_utc} · baseline \`${metrics.baseline_sha}\` · C1 \`${metrics.c1_candidate.label}\``);
lines.push("");

for (const scale of [30, 300]) {
  const rows = metrics.rows.filter((r) => r.scale === scale);
  if (rows.length === 0) continue;
  lines.push(`## Scale ${scale}`);
  lines.push("");
  lines.push("| Target | Mode | Build wall (s) | Peak RSS (MB) | dist total (MiB) | HTML (B) | JS (B) | CSS (B) | Files |");
  lines.push("| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
  for (const r of rows) {
    lines.push(
      `| ${r.target} | ${r.mode} | ${r.build_wall_sec} | ${fmt(r.peak_rss_mb)} | ${r.dist_total_mib} | ${r.html_bytes} | ${r.js_bytes} | ${r.css_bytes} | ${r.file_count} |`,
    );
  }
  lines.push("");
  const warm = rows.filter((r) => r.mode === "warm");
  if (warm.length) {
    lines.push("Warm vs cold (indicative, n=1): " + warm.map((r) => `${r.target} ${r.warm_saving_pct === null ? "—" : `${r.warm_saving_pct}%`}`).join(" · "));
    lines.push("");
  }
}

lines.push("## Runtime (headless Chromium, loopback, lab)");
lines.push("");
lines.push("| Target | Scale | Page | LCP (ms) | CLS | FCP (ms) | TTFB (ms) | TBT (ms) | Resources | External requests |");
lines.push("| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
for (const target of targets) {
  for (const scale of [30, 300]) {
    const probe = readJson(path.join(ROOT, "results", "probe", `scale-${scale}`, `${target}.json`));
    if (!probe) continue;
    for (const p of probe.pages) {
      lines.push(
        `| ${target} | ${scale} | ${p.path} | ${p.lcp_ms} | ${p.cls} | ${p.fcp_ms} | ${p.ttfb_ms} | ${p.tbt_ms} | ${p.resource_count} | ${p.external_request_count} |`,
      );
    }
  }
}
lines.push("");
lines.push("External requests are aborted at the route layer; the count is a floor. Lab conditions:");
lines.push("no network/CPU throttling, 1280×800, 1.5 s settle, single run per page.");
lines.push("");

const neg = readJson(path.join(ROOT, "results", "negative", "negative-tests.json"));
if (neg) {
  lines.push("## Negative controls");
  lines.push("");
  lines.push(`Status: **${neg.status}**`);
  lines.push("");
  lines.push("| Control | Result |");
  lines.push("| --- | --- |");
  for (const t of neg.tests) lines.push(`| ${t.name} | ${t.result} |`);
  lines.push("");
}

const internalFailures = [];
for (const target of targets) {
  for (const scale of [30, 300]) {
    const probe = readJson(path.join(ROOT, "results", "probe", `scale-${scale}`, `${target}.json`));
    if (!probe) continue;
    for (const p of probe.pages) {
      for (const f of p.failed_responses ?? []) internalFailures.push(`| ${target} | ${scale} | ${p.path} | ${f.status ?? f.failure} | \`${f.url}\` |`);
    }
  }
}
if (internalFailures.length > 0) {
  lines.push("## Observed non-external request failures");
  lines.push("");
  lines.push("These are same-origin 404s served by the built site, not external requests and not");
  lines.push("benchmark failures. They are recorded for transparency.");
  lines.push("");
  lines.push("| Target | Scale | Page | Status | URL |");
  lines.push("| --- | ---: | --- | ---: | --- |");
  lines.push(...internalFailures);
  lines.push("");
}

lines.push("Comparability disclosures and limitations: see `METHODOLOGY.md` §9–§10.");
lines.push("");
fs.writeFileSync(path.join(ROOT, "results", "SUMMARY.md"), lines.join("\n"));
console.log("wrote results/SUMMARY.md");
