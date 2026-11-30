// R6 evidence: content-addressed manifest of dist/ (path\sha256\size), sorted.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dist = process.argv[2] ?? "dist";
const out = process.argv[3] ?? "manifest.txt";
const rows = [];
(function walk(dir, prefix = "") {
	for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
		a.name.localeCompare(b.name),
	)) {
		const p = join(dir, e.name);
		const rel = prefix ? `${prefix}/${e.name}` : e.name;
		if (e.isDirectory()) walk(p, rel);
		else {
			const buf = readFileSync(p);
			rows.push(
				`${rel}\t${createHash("sha256").update(buf).digest("hex")}\t${buf.length}`,
			);
		}
	}
})(dist);
writeFileSync(out, `${rows.join("\n")}\n`);
const bytes = rows.reduce((s, r) => s + Number(r.split("\t")[2]), 0);
console.log(`files=${rows.length} bytes=${bytes}`);
