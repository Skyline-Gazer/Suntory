import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const QSP_SPEC_PAYLOAD_DIGEST = "68eee1ecb9569a981e1283e19dab4d0f06b330072a25130226de4414b8aeb45a";
export const QSP_FIXTURE_SPEC_FILE_SHA256 = "9d8975bfc47800093de6003bef91f66e60926d728d230b35324c7a270105008f";

export function sha256File(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

export function sha256Text(text) {
  return crypto.createHash("sha256").update(text, "utf8").digest("hex");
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

export function verifyQspDualDigestLabels({ specPayloadDigest, fileSha256 }) {
  const errors = [];
  if (specPayloadDigest !== QSP_SPEC_PAYLOAD_DIGEST) errors.push("SPEC_PAYLOAD_DIGEST_MISMATCH");
  if (fileSha256 !== QSP_FIXTURE_SPEC_FILE_SHA256) errors.push("FILE_SHA256_MISMATCH");
  return { ok: errors.length === 0, errors };
}

export function userInventory(dir) {
  const root = path.resolve(dir);
  const files = [];
  const walk = (baseSub) => {
    const base = path.join(root, baseSub);
    if (!fs.existsSync(base)) return;
    const walkInner = (d) => {
      for (const name of fs.readdirSync(d).sort()) {
        const abs = path.join(d, name);
        const st = fs.lstatSync(abs);
        if (st.isDirectory()) walkInner(abs);
        else if (st.isFile()) files.push(path.relative(root, abs).split(path.sep).join("/"));
      }
    };
    walkInner(base);
  };
  walk("content");
  walk("public");
  walk("src");
  if (fs.existsSync(path.join(root, "suntory.config.yaml"))) files.push("suntory.config.yaml");
  files.sort();
  return `${files.map((rel) => `${sha256File(path.join(root, rel))}  ${rel}`).join("\n")}\n`;
}