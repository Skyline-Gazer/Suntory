import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

/** Fail-closed frozen digest gate — must pass before any consumer build/install. */
export function verifyFrozenDigest(filePath, expectedSha256) {
  if (!fs.existsSync(filePath)) {
    return { ok: false, code: "MISSING_ARTIFACT", observed: null, expected: expectedSha256 };
  }
  const observed = sha256File(filePath);
  if (observed !== expectedSha256) {
    return { ok: false, code: "DIGEST_MISMATCH", observed, expected: expectedSha256 };
  }
  return { ok: true, observed, expected: expectedSha256 };
}

/** Deterministic file inventory (content, public, src + suntory.config.yaml). */
export function userInventory(dir) {
  const root = path.resolve(dir);
  const files = [];
  for (const sub of ["content", "public", "src"]) {
    const base = path.join(root, sub);
    if (!fs.existsSync(base)) continue;
    const walk = (d) => {
      for (const name of fs.readdirSync(d).sort()) {
        const abs = path.join(d, name);
        const st = fs.lstatSync(abs);
        if (st.isDirectory()) walk(abs);
        else if (st.isFile()) files.push(path.relative(root, abs).split(path.sep).join("/"));
      }
    };
    walk(base);
  }
  if (fs.existsSync(path.join(root, "suntory.config.yaml"))) files.push("suntory.config.yaml");
  files.sort();
  const lines = files.map((rel) => `${sha256File(path.join(root, rel))}  ${rel}`);
  return lines.join("\n") + (lines.length ? "\n" : "");
}

export function treeDigestFixtureRoot(fixtureRoot) {
  const BASE = path.join(fixtureRoot, "fixtures");
  if (!fs.existsSync(BASE)) throw new Error(`fixtures root missing: ${BASE}`);
  const sha256FileLocal = (p) => crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
  const entries = [];
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir).sort()) {
      const abs = path.join(dir, name);
      const st = fs.lstatSync(abs);
      if (st.isSymbolicLink()) {
        const type = fs.statSync(abs).isDirectory() ? "dir" : "file";
        entries.push([
          path.relative(BASE, abs).split(path.sep).join("/"),
          `link:${type}:${fs.readlinkSync(abs)}`,
          0,
        ]);
      } else if (st.isDirectory()) walk(abs);
      else if (st.isFile()) {
        entries.push([path.relative(BASE, abs).split(path.sep).join("/"), sha256FileLocal(abs), st.size]);
      }
    }
  };
  walk(BASE);
  const parts = (rel) => rel.split("/");
  entries.sort((a, b) => {
    const pa = parts(a[0]);
    const pb = parts(b[0]);
    for (let n = 0; n < Math.min(pa.length, pb.length); n += 1) {
      if (pa[n] < pb[n]) return -1;
      if (pa[n] > pb[n]) return 1;
    }
    return pa.length - pb.length;
  });
  const digest = crypto.createHash("sha256");
  for (const [rel, value, size] of entries) digest.update(`${rel}\t${value}\t${size}\n`);
  return digest.digest("hex");
}