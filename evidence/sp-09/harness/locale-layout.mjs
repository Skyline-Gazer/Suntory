// Relocate Q-FIXTURE locale-major content into the C1 consumer layout.
// Q-FIXTURE uses content/<locale>/posts/...; C1 uses content/posts/... for the
// default locale and content/posts/<locale>/... for the rest. The frozen
// fixture is never modified: this only moves the derived consumer copy and
// appends every move to the adapter's mapping report.
import fs from "node:fs";
import path from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, ...v] = a.replace(/^--/, "").split("=");
    return [k, v.join("=")];
  }),
);
const CONSUMER = path.resolve(args.consumer);
const REPORT = path.resolve(args.report);
const DEFAULT_LOCALE = args.default ?? "en";
const SUPPORTED = (args.supported ?? "en,ja").split(",");
const CONTENT = path.join(CONSUMER, "content");

function moveAll(from, to, note) {
  if (!fs.existsSync(from)) return [];
  fs.mkdirSync(to, { recursive: true });
  const moved = [];
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    fs.renameSync(src, dst);
    moved.push([`locale-layout:${path.relative(CONSUMER, dst)}`, "MAPPED", path.relative(CONSUMER, dst), note]);
  }
  fs.rmdirSync(from);
  return moved;
}

const rows = [];
for (const locale of SUPPORTED) {
  const from = path.join(CONTENT, locale, "posts");
  const to = locale === DEFAULT_LOCALE ? path.join(CONTENT, "posts") : path.join(CONTENT, "posts", locale);
  rows.push(...moveAll(from, to, `locale-major content/${locale}/posts -> ${path.relative(CONSUMER, to)}`));
  const localeDir = path.join(CONTENT, locale);
  if (fs.existsSync(localeDir) && fs.readdirSync(localeDir).length === 0) fs.rmdirSync(localeDir);
}
fs.appendFileSync(REPORT, rows.map((r) => r.join("\t")).join("\n") + (rows.length ? "\n" : ""));
console.log(JSON.stringify({ relocated: rows.length }));
