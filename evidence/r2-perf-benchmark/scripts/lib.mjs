// Shared helpers for the B2-W0-PERF-BASE harness.
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export const SCRATCH = path.join(ROOT, "scratch");
export const TARGETS = ["firefly", "hugo", "astro-minimal", "c1-poc5"];
export const SCALES = [30, 300];

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function sha256File(file) {
  return createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

export function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  const stack = [dir];
  while (stack.length) {
    const cur = stack.pop();
    for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
      const full = path.join(cur, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile()) out.push(full);
    }
  }
  return out;
}

export function duBytes(dir) {
  return walk(dir).reduce((sum, f) => sum + fs.statSync(f).size, 0);
}

export function rmrf(p) {
  fs.rmSync(p, { recursive: true, force: true });
}

/**
 * Run a command, stream output to `logFile`, return {exitCode, signal, wallMs}.
 * Never throws on non-zero exit; callers decide. `onStdout` may consume lines.
 */
export function run(cmd, args, { cwd, logFile, env = {}, onStdout } = {}) {
  return new Promise((resolve) => {
    ensureDir(path.dirname(logFile));
    const log = fs.createWriteStream(logFile, { flags: "a" });
    log.write(`$ ${cmd} ${args.join(" ")}\n# cwd=${cwd}\n# at=${new Date().toISOString()}\n`);
    const child = spawn(cmd, args, {
      cwd,
      env: { ...process.env, ...env, CI: "1", NO_COLOR: "1", FORCE_COLOR: "0" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let buf = "";
    const onData = (chunk) => {
      log.write(chunk);
      if (onStdout) {
        buf += chunk.toString();
        let idx;
        while ((idx = buf.indexOf("\n")) !== -1) {
          onStdout(buf.slice(0, idx));
          buf = buf.slice(idx + 1);
        }
      }
    };
    child.stdout.on("data", onData);
    child.stderr.on("data", onData);
    const started = process.hrtime.bigint();
    child.on("close", (exitCode, signal) => {
      const wallMs = Number(process.hrtime.bigint() - started) / 1e6;
      log.write(`\n# exit=${exitCode} signal=${signal ?? "none"} wallMs=${wallMs.toFixed(0)}\n`);
      log.end();
      resolve({ exitCode, signal, wallMs });
    });
    child.on("error", (err) => {
      log.write(`\n# spawn-error ${err.message}\n`);
      log.end();
      resolve({ exitCode: 127, signal: null, wallMs: 0, error: err.message });
    });
  });
}

export function readJson(file, fallback = undefined) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

export function writeJson(file, value) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

export function isoNow() {
  return new Date().toISOString();
}
