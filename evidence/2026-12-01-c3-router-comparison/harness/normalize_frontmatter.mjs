// C3 HARNESS CONTROL TRANSFORM — NOT a frozen input, NOT a router definition.
// Rewrites only the Q-FIXTURE placeholder frontmatter spellings to the frozen C1
// schema: `id` -> `declaredId`, and unquoted ISO `published` timestamp -> quoted
// string. Variant-neutral: applied identically to A/B/C/D, never reads router_variant.
import fs from "node:fs";
import path from "node:path";

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(md|mdx)$/i.test(e.name)) out.push(p);
  }
  return out;
}
const root = process.argv[2];
let changed = 0;
for (const file of walk(path.join(root, "content"))) {
  const text = fs.readFileSync(file, "utf8");
  const m = /^(---\r?\n)([\s\S]*?)(\r?\n---)/.exec(text);
  if (!m) continue;
  let fm = m[2];
  const before = fm;
  fm = fm.replace(/^id:(\s*)/m, "declaredId:$1");
  fm = fm.replace(/^published:(\s*)([0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]+Z)\s*$/m, 'published:$1"$2"');
  if (fm !== before) {
    fs.writeFileSync(file, m[1] + fm + m[3] + text.slice(m[0].length));
    changed++;
  }
}
console.log(`normalized ${changed} file(s) under ${root}`);
