#!/usr/bin/env node
// SP-12 dev-surface probe.
//
// The `dev` surface cannot be inferred from a production build. This probe
// starts the candidate consumer's real Astro dev server, requests the entry
// page and the home page, and records the observed HTTP status and whether the
// entry title is present in the served body. If the server cannot start (for
// example because C1 rejects the content tree during astro:config:setup) the
// result is STARTUP_FAILED, which the checker reports as NOT_VERIFIED — never
// as PRESENT or ABSENT by assumption.
//
// Usage: node dev-probe.mjs --cwd DIR --slug SLUG --title TITLE --out JSON [--port N]
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
function opt(n) { const i = args.indexOf(n); if (i === -1) throw new Error(`missing ${n}`); return args[i + 1]; }
const CWD = path.resolve(opt("--cwd"));
const SLUG = opt("--slug");
const TITLE = opt("--title");
const OUT = path.resolve(opt("--out"));
const PORT = Number(opt("--port"));

function astroBin() {
  // Resolve the CLI the same way npm/npx does: the package's own bin mapping.
  const pkg = JSON.parse(fs.readFileSync(path.join(CWD, "node_modules", "astro", "package.json"), "utf8"));
  const rel = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.astro;
  if (!rel) throw new Error("astro package declares no astro bin");
  return path.join(CWD, "node_modules", "astro", rel);
}

const CLI = astroBin();
const stopServer = () => {
  try { spawnSync(process.execPath, [CLI, "dev", "stop"], { cwd: CWD, stdio: "ignore" }); } catch { /* none running */ }
};

const child = spawn(process.execPath, [CLI, "dev", "--background", "--port", String(PORT), "--host", "127.0.0.1"], {
  cwd: CWD,
  env: { ...process.env, ASTRO_TELEMETRY_DISABLED: "1", NODE_ENV: "development" },
  stdio: ["ignore", "pipe", "pipe"],
  detached: false,
});
let stdout = "";
let stderr = "";
let exited = null;
child.stdout.on("data", (d) => { stdout += d.toString(); });
child.stderr.on("data", (d) => { stderr += d.toString(); });
child.on("exit", (code, signal) => { exited = { code, signal }; });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchStatus(url, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, redirect: "manual" });
    const body = await res.text();
    return { status: res.status, body };
  } catch (error) {
    return { status: 0, body: "", error: String(error?.message ?? error) };
  } finally {
    clearTimeout(timer);
  }
}

const base = `http://127.0.0.1:${PORT}`;
const result = { cwd: path.basename(CWD), slug: SLUG, title: TITLE, port: PORT, started: false, startup_ms: null, entry: null, home: null, exit: null, stderr_tail: "" };
// Astro 7 starts the dev server as a supervised background daemon: the CLI
// process exits 0 once the server is up, so a child exit is not a failure.
// Poll the URL for as long as the daemon is expected to be warming up.
const startedAt = Date.now();
let ready = false;
for (let attempt = 0; attempt < 60; attempt += 1) {
  const probe = await fetchStatus(`${base}/`, 4000);
  if (probe.status !== 0) { ready = true; break; }
  if (exited && exited.code !== 0) break;
  await sleep(1000);
}
result.started = ready;
result.startup_ms = Date.now() - startedAt;

if (ready) {
  result.home = await fetchStatus(`${base}/`);
  result.entry = await fetchStatus(`${base}/posts/${SLUG}/`);
  result.entry_title_present = result.entry.status === 200 && result.entry.body.includes(TITLE);
  result.home_title_present = result.home.status === 200 && result.home.body.includes(TITLE);
  delete result.home.body;
  delete result.entry.body;
} else {
  result.exit = exited;
}
result.stderr_tail = stderr.split("\n").slice(-25).join("\n");
result.stdout_tail = stdout.split("\n").slice(-15).join("\n");

// The supervised daemon removes its lock file when the consumer is reset, so
// `astro dev stop` alone can leave it listening. Kill the exact PID the CLI
// reported, but only after confirming it belongs to this consumer.
const daemonPid = Number((stdout + stderr).match(/"pid (\d+)/)?.[1] ?? 0);
stopServer();
if (daemonPid) {
  try {
    const cmdline = fs.readFileSync(`/proc/${daemonPid}/cmdline`, "utf8");
    if (cmdline.includes(CWD)) process.kill(daemonPid, "SIGTERM");
  } catch { /* already gone */ }
}
try { child.kill("SIGTERM"); } catch { /* already gone */ }
await sleep(500);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify({ started: result.started, entry_status: result.entry?.status ?? null, entry_title_present: result.entry_title_present ?? null }));
process.exit(0);
