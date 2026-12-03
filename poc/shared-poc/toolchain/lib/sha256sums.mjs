import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

/** Deterministic SHA256SUMS over regular files under root (sorted paths). */
export function generateSha256Sums(rootDir, { prefix = "./" } = {}) {
  const root = path.resolve(rootDir);
  const files = [];
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir).sort()) {
      const abs = path.join(dir, name);
      const st = fs.lstatSync(abs);
      if (st.isDirectory()) walk(abs);
      else if (st.isFile()) files.push(abs);
    }
  };
  walk(root);
  files.sort();
  const lines = files.map((abs) => {
    const hash = crypto.createHash("sha256").update(fs.readFileSync(abs)).digest("hex");
    const rel = path.relative(root, abs).split(path.sep).join("/");
    return `${hash}  ${prefix}${rel}`;
  });
  return lines.join("\n") + (lines.length ? "\n" : "");
}

export function verifySha256Sums(rootDir, sumsText) {
  const errors = [];
  for (const line of sumsText.split("\n")) {
    if (!line.trim()) continue;
    const m = line.match(/^([0-9a-f]{64})\s{2}(.+)$/);
    if (!m) {
      errors.push(`BAD_SUM_LINE:${line}`);
      continue;
    }
    const [, expected, relPath] = m;
    const clean = relPath.replace(/^\.\//, "");
    const abs = path.join(rootDir, clean);
    if (!fs.existsSync(abs)) {
      errors.push(`MISSING:${clean}`);
      continue;
    }
    const observed = crypto.createHash("sha256").update(fs.readFileSync(abs)).digest("hex");
    if (observed !== expected) errors.push(`MISMATCH:${clean}`);
  }
  return { ok: errors.length === 0, errors };
}