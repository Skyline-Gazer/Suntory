// R7 PoC runner: executes all PoC scenarios, writes evidence logs to
// /tmp/r07-work/evidence/. Each step prints a RESULT line for the report.
import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync, renameSync } from "node:fs";
import { createHash } from "node:crypto";

const OUT = "/tmp/r07-work/evidence";
mkdirSync(OUT, { recursive: true });
const log = (name, text) => writeFileSync(`${OUT}/${name}`, text);
const sha = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");
const run = (cmd, env = {}) => {
  try {
    const out = execSync(cmd, { cwd: "/tmp/r07-poc", env: { ...process.env, ...env }, stdio: "pipe", maxBuffer: 64e6 }).toString();
    return { ok: true, out };
  } catch (e) {
    return { ok: false, out: (e.stdout ?? "").toString() + (e.stderr ?? "").toString() };
  }
};

// ---------- 1. root-mode full build + validation ----------
rmSync("/tmp/r07-poc/dist", { recursive: true, force: true });
let r = run("npx astro build");
log("build-root.log", r.out);
const v1 = run("node tests/verify.mjs", { POIC_BASE: "" });
log("verify-root.log", v1.out);
console.log(`RESULT root-build ok=${r.ok} validator=${v1.out.match(/(\d+)\/(\d+) checks passed/)?.[0]}`);

// artifact inventory + hashes (determinism baseline)
const files = [];
const walk = (d) => readdirSync(d, { withFileTypes: true }).forEach((e) => {
  const p = `${d}/${e.name}`;
  if (e.isDirectory()) walk(p);
  else files.push(p);
});
walk("/tmp/r07-poc/dist");
const artifacts = files
  .map((f) => f.replace("/tmp/r07-poc/dist/", ""))
  .filter((f) => f.endsWith(".txt") || f.endsWith("index.md"))
  .sort();
log("artifacts.txt", artifacts.join("\n") + "\n");
const h = artifacts.map((f) => `${sha(`/tmp/r07-poc/dist/${f}`)}  ${f}`).join("\n");
writeFileSync("/tmp/r07-work/hashes.txt", h + "\n");

// ---------- 2. determinism: rebuild, compare hashes ----------
r = run("npx astro build");
const h2 = artifacts.map((f) => `${sha(`/tmp/r07-poc/dist/${f}`)}  ${f}`).join("\n");
console.log(`RESULT determinism identical=${h === h2}`);

// ---------- 3. base-path variant ----------
r = run("npx astro build", { POIC_BASE: "blog" });
log("build-blog.log", r.out);
const v2 = run("node tests/verify.mjs", { POIC_BASE: "/blog" });
log("verify-blog.log", v2.out);
console.log(`RESULT base-path validator=${v2.out.match(/(\d+)\/(\d+) checks passed/)?.[0]} ok=${v2.ok}`);
writeFileSync(`${OUT}/llms-blog.txt`, readFileSync("/tmp/r07-poc/dist/llms.txt"));

// ---------- 4. stale output: rename + delete fixtures ----------
run("npx astro build", {}); // back to root
const before = readFileSync("/tmp/r07-poc/dist/llms.txt", "utf8");
renameSync("/tmp/r07-poc/src/content/posts/guide.md", "/tmp/r07-poc/src/content/posts/guide-renamed.md");
run("npx astro build");
const after = readFileSync("/tmp/r07-poc/dist/llms.txt", "utf8");
console.log(
  `RESULT stale after rename: oldPathGone=${!existsSync("/tmp/r07-poc/dist/posts/guide")} oldMirrorGone=${!existsSync("/tmp/r07-poc/dist/posts/guide/index.md")} indexUpdated=${!after.includes("posts/guide/index.md")} renamedListed=${after.includes("posts/guide-renamed/index.md")}`,
);
// delete entirely
rmSync("/tmp/r07-poc/src/content/posts/guide-renamed.md");
run("npx astro build");
const after2 = readFileSync("/tmp/r07-poc/dist/llms.txt", "utf8");
console.log(
  `RESULT stale after delete: gone=${!existsSync("/tmp/r07-poc/dist/posts/guide-renamed")} index=${!after2.includes("guide-renamed")}`,
);
// restore fixture for final state
writeFileSync(
  "/tmp/r07-poc/src/content/posts/guide.md",
  `---\ntitle: "Setup Guide: colon & quotes \\"handled\\""\ndescription: "Guide with | pipe table rows and CJK 标签"\npublished: 2026-01-20\ntags: [guide]\ncategory: Tech\ntranslationKey: guide\n---\n\n# Setup Guide\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n- list item \`code\`\n`,
);

// ---------- 5. negative: encrypted without password must fail closed ----------
writeFileSync(
  "/tmp/r07-poc/src/content/posts/encrypted-nopass.md",
  `---\ntitle: "Broken Encryption"\npublished: 2026-01-01\nencrypted: true\n---\nBODY-NEVER-EMITTED\n`,
);
r = run("npx astro build");
const msg = r.out.includes("Encrypted posts require a non-empty password") || r.out.includes("require a non-empty password");
console.log(`RESULT fail-closed buildFails=${!r.ok} errorPresent=${msg}`);
log("build-encrypted-nopass.log", r.out);
rmSync("/tmp/r07-poc/src/content/posts/encrypted-nopass.md");

// ---------- 6. disabled-feature variant ----------
r = run("npx astro build", { POIC_DISABLE: "1" });
log("build-disabled.log", r.out);
const anyLlms = existsSync("/tmp/r07-poc/dist/llms.txt") || existsSync("/tmp/r07-poc/dist/llms.txt.txt");
console.log(`RESULT disabled variant: build ok=${r.ok} llmsArtifactEmitted=${anyLlms}`);

// ---------- 7. size and timing measurements ----------
r = run("npx astro build");
const timing = run("/usr/bin/time -v npx astro build 2>&1 | grep -E 'Maximum resident|Elapsed|page\\(s\\)'");
log("timing.txt", timing.out);
const sizes = {};
for (const f of artifacts) {
  if (f.includes("llms")) sizes[f] = statSync(`/tmp/r07-poc/dist/${f}`).size;
}
log("sizes.json", JSON.stringify(sizes, null, 2));
const total = files.reduce((a, f) => a + statSync(f).size, 0);
console.log(`RESULT scale 103 posts, dist bytes=${total}, llms artifacts=${JSON.stringify(sizes)}`);
console.log(timing.out);
