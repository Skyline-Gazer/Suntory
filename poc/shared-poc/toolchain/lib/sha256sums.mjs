import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export function generateSha256Sums(rootDir, { prefix = "./", include = null } = {}) {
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
  const filtered = include ? files.filter((abs) => include(path.relative(root, abs))) : files;
  filtered.sort();
  return filtered
    .map((abs) => {
      const hash = crypto.createHash("sha256").update(fs.readFileSync(abs)).digest("hex");
      const rel = path.relative(root, abs).split(path.sep).join("/");
      return `${hash}  ${prefix}${rel}`;
    })
    .join("\n") + (filtered.length ? "\n" : "");
}

export function verifySha256Sums(rootDir, sumsText) {
  const errors = [];
  if (!sumsText.trim()) return { ok: false, errors: ["EMPTY_SUMS"] };
  const listed = new Set();
  for (const line of sumsText.split("\n")) {
    if (!line.trim()) continue;
    const m = line.match(/^([0-9a-f]{64})\s{2}(.+)$/);
    if (!m) {
      errors.push(`BAD_SUM_LINE:${line}`);
      continue;
    }
    const [, expected, relPath] = m;
    const clean = relPath.replace(/^\.\//, "");
    listed.add(clean);
    const abs = path.join(rootDir, clean);
    if (!fs.existsSync(abs)) {
      errors.push(`MISSING:${clean}`);
      continue;
    }
    const observed = crypto.createHash("sha256").update(fs.readFileSync(abs)).digest("hex");
    if (observed !== expected) errors.push(`MISMATCH:${clean}`);
  }
  return { ok: errors.length === 0, errors, listed };
}

export function findUnlistedFiles(rootDir, sumsText) {
  const { listed } = verifySha256Sums(rootDir, sumsText);
  const extras = [];
  const walk = (dir, base = "") => {
    for (const name of fs.readdirSync(dir).sort()) {
      const rel = base ? `${base}/${name}` : name;
      const abs = path.join(dir, name);
      const st = fs.lstatSync(abs);
      if (st.isDirectory()) walk(abs, rel);
      else if (st.isFile() && !listed.has(rel)) extras.push(rel);
    }
  };
  walk(path.resolve(rootDir));
  return extras;
}