#!/usr/bin/env node
// Run one measured build for a target/scale/mode and persist a raw record.
//
// Usage: node build.mjs --target hugo --scale 300 --mode cold [--run 1]
//
// A failed build or an unparsable timing record is written as a record with
// `corrupted: true` / non-zero exit so aggregation refuses to continue.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { ROOT, ensureDir, rmrf, walk, writeJson, isoNow } from "./lib.mjs";
import { TARGETS } from "./prepare.mjs";

function parseTime(file) {
  let text = "";
  try {
    text = fs.readFileSync(file, "utf8");
  } catch {
    return {};
  }
  const elapsed = text.match(/Elapsed \(wall clock\) time \(h:mm:ss or m:ss\):\s*([0-9:.]+)/);
  const rss = text.match(/Maximum resident set size \(kbytes\):\s*(\d+)/);
  const toSeconds = (v) => {
    const parts = v.split(":").map(Number);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return Number(v);
  };
  return {
    timeElapsedSec: elapsed ? toSeconds(elapsed[1]) : null,
    maxRssKb: rss ? Number(rss[1]) : null,
  };
}

export function measureDist(distDir) {
  const files = walk(distDir);
  const byExt = {};
  let total = 0;
  for (const file of files) {
    const size = fs.statSync(file).size;
    total += size;
    const ext = path.extname(file).toLowerCase() || "(none)";
    const bucket = byExt[ext] ?? { bytes: 0, files: 0 };
    bucket.bytes += size;
    bucket.files += 1;
    byExt[ext] = bucket;
  }
  const pick = (ext) => byExt[ext]?.bytes ?? 0;
  return {
    total_bytes: total,
    file_count: files.length,
    html_bytes: pick(".html"),
    html_files: byExt[".html"]?.files ?? 0,
    js_bytes: pick(".js"),
    js_files: byExt[".js"]?.files ?? 0,
    css_bytes: pick(".css"),
    css_files: byExt[".css"]?.files ?? 0,
    other_bytes: total - pick(".html") - pick(".js") - pick(".css"),
    by_ext: byExt,
  };
}

function main() {
  const args = process.argv.slice(2);
  const get = (flag, fallback) => {
    const i = args.indexOf(flag);
    return i === -1 ? fallback : args[i + 1];
  };
  const target = get("--target");
  const scale = Number(get("--scale"));
  const mode = get("--mode");
  const run = Number(get("--run", "1"));
  const t = TARGETS[target];
  if (!t) throw new Error(`unknown target ${target}`);
  if (!["cold", "warm"].includes(mode)) throw new Error(`bad mode ${mode}`);

  const dir = t.dir();
  if (!fs.existsSync(dir)) throw new Error(`target not initialised: ${dir}`);
  const rawDir = path.join(ROOT, "results", "raw", `scale-${scale}`);
  const logDir = path.join(ROOT, "logs");
  ensureDir(rawDir);
  ensureDir(logDir);
  const slug = `${target}-scale${scale}-${mode}${run > 1 ? `-r${run}` : ""}`;
  const logFile = path.join(logDir, `${slug}.log`);
  fs.writeFileSync(logFile, "");

  if (mode === "cold") {
    for (const rel of t.coldPaths) rmrf(path.join(dir, rel));
  }

  const distDir = path.join(dir, t.dist);
  rmrf(distDir); // a build must produce its own output; stale dist would corrupt measurement

  const timeFile = path.join(rawDir, `${slug}.time`);
  const [cmd, cmdArgs] = t.build;
  const started = process.hrtime.bigint();
  const result = spawnSync("/usr/bin/time", ["-v", "-o", timeFile, cmd, ...cmdArgs], {
    cwd: dir,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, CI: "1", NO_COLOR: "1", FORCE_COLOR: "0" },
    maxBuffer: 256 * 1024 * 1024,
    encoding: "buffer",
  });
  const wallMs = Number(process.hrtime.bigint() - started) / 1e6;
  const stdout = result.stdout?.toString() ?? "";
  const stderr = result.stderr?.toString() ?? "";
  fs.appendFileSync(logFile, `${stdout}${stderr}\n# wallMs=${wallMs.toFixed(0)} exit=${result.status}\n`);

  const timing = parseTime(timeFile);
  const dist = fs.existsSync(distDir) ? measureDist(distDir) : null;
  const corrupted =
    result.status !== 0 ||
    timing.timeElapsedSec === null ||
    timing.maxRssKb === null ||
    !(timing.timeElapsedSec > 0) ||
    dist === null ||
    dist.file_count === 0;

  const record = {
    target,
    target_label: t.label,
    scale,
    mode,
    run,
    started_at_utc: isoNow(),
    command: `${cmd} ${cmdArgs.join(" ")}`,
    exit_code: result.status,
    signal: result.signal ?? null,
    wall_ms: Math.round(wallMs),
    time_elapsed_sec: timing.timeElapsedSec,
    max_rss_kb: timing.maxRssKb,
    max_rss_mb: timing.maxRssKb === null ? null : Math.round((timing.maxRssKb / 1024) * 10) / 10,
    dist,
    log: path.relative(ROOT, logFile),
    time_log: path.relative(ROOT, timeFile),
    corrupted,
    stderr_tail: corrupted ? stderr.slice(-2000) : "",
  };
  writeJson(path.join(rawDir, `${slug}.json`), record);
  console.log(
    `${slug}: exit=${record.exit_code} wall=${record.wall_ms}ms rss=${record.max_rss_mb}MB dist=${dist?.total_bytes ?? "none"}${corrupted ? " CORRUPTED" : ""}`,
  );
  process.exit(corrupted ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
