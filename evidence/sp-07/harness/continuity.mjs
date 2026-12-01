#!/usr/bin/env node
// SP-04 transition continuity. Compares the v1 / v2 / v3 route inventories and
// their feed GUIDs, and records for every route whether it is present and on each
// discovery surface per snapshot. No verdict is invented: each row carries the
// raw per-snapshot observations.
//
// Usage: node continuity.mjs --v1 TSV --v2 TSV --v3 TSV \
//          --feeds-v1 JSON --feeds-v2 JSON --feeds-v3 JSON --out TSV --out-identity TSV
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const readTsv = (p) => {
  const lines = fs.readFileSync(p, "utf8").split("\n").filter(Boolean);
  const header = lines.shift().split("\t");
  return lines.map((l) => Object.fromEntries(l.split("\t").map((v, i) => [header[i], v])));
};
const S = {
  v1: readTsv(path.resolve(opt("--v1"))),
  v2: readTsv(path.resolve(opt("--v2"))),
  v3: readTsv(path.resolve(opt("--v3"))),
};
const F = {
  v1: JSON.parse(fs.readFileSync(path.resolve(opt("--feeds-v1")), "utf8")),
  v2: JSON.parse(fs.readFileSync(path.resolve(opt("--feeds-v2")), "utf8")),
  v3: JSON.parse(fs.readFileSync(path.resolve(opt("--feeds-v3")), "utf8")),
};
const OUT = path.resolve(opt("--out"));
const OUT_ID = path.resolve(opt("--out-identity"));

const routes = [...new Set([...S.v1, ...S.v2, ...S.v3].map((r) => r.route))].sort();
const index = (rows) => new Map(rows.map((r) => [r.route, r]));
const I = { v1: index(S.v1), v2: index(S.v2), v3: index(S.v3) };
const mark = (snap, route, field) => {
  const row = I[snap].get(route);
  if (!row) return "ABSENT";
  if (field === "present") return "PRESENT";
  return row[field];
};
const rows = [];
for (const route of routes) {
  rows.push([
    route,
    mark("v1", route, "present"),
    mark("v2", route, "present"),
    mark("v3", route, "present"),
    mark("v1", route, "in_sitemap"),
    mark("v2", route, "in_sitemap"),
    mark("v3", route, "in_sitemap"),
    mark("v1", route, "in_rss"),
    mark("v2", route, "in_rss"),
    mark("v3", route, "in_rss"),
    I.v1.get(route)?.title ?? I.v2.get(route)?.title ?? I.v3.get(route)?.title ?? "",
    I.v1.get(route)?.robots ?? I.v2.get(route)?.robots ?? I.v3.get(route)?.robots ?? "",
  ].join("\t"));
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, "route\tv1_html\tv2_html\tv3_html\tv1_sitemap\tv2_sitemap\tv3_sitemap\tv1_rss\tv2_rss\tv3_rss\ttitle\trobots\n" + rows.join("\n") + "\n");

// Feed identity continuity: GUID -> which snapshots carry it, and the route it
// pointed at in each snapshot.
const guids = new Map();
for (const snap of ["v1", "v2", "v3"]) {
  for (const { feed, guid } of F[snap].rssGuids) {
    if (!guids.has(guid)) guids.set(guid, {});
    guids.get(guid)[snap] = feed;
  }
}
const idRows = [];
for (const [guid, snaps] of [...guids].sort()) {
  idRows.push([guid, snaps.v1 ? "YES" : "NO", snaps.v2 ? "YES" : "NO", snaps.v3 ? "YES" : "NO"].join("\t"));
}
fs.writeFileSync(OUT_ID, "feed_guid\tv1\tv2\tv3\n" + idRows.join("\n") + "\n");
console.log(JSON.stringify({ routes: routes.length, guids: idRows.length }, null, 2));
