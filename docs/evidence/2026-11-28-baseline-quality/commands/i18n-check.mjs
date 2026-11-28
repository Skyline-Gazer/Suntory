import { readFileSync, readdirSync } from "node:fs";
const dir = "src/i18n/languages";
const files = readdirSync(dir).filter((f) => f.endsWith(".ts")).sort();
const data = new Map();
let base = null;
for (const f of files) {
	const src = readFileSync(`${dir}/${f}`, "utf8");
	const keys = new Set();
	const ph = new Map();
	const re = /\[Key\.(\w+)\]:\s*(["'`])([\s\S]*?)\2(?=,\s*\n)/g;
	for (const m of src.matchAll(re)) {
		keys.add(m[1]);
		const hs = [...m[3].matchAll(/\{(\w+)\}/g)].map((x) => x[1]).sort().join(",");
		ph.set(m[1], hs);
	}
	const all = new Set([...src.matchAll(/\[Key\.(\w+)\]/g)].map((m) => m[1]));
	data.set(f, { keys: all, ph });
	if (!base) base = f;
}
const b = data.get(base);
let ok = true;
for (const [f, d] of data) {
	const missing = [...b.keys].filter((k) => !d.keys.has(k)).length;
	const extra = [...d.keys].filter((k) => !b.keys.has(k)).length;
	let diff = 0;
	for (const k of b.keys) if (d.keys.has(k) && d.ph.get(k) !== b.ph.get(k)) diff++;
	console.log(`${f}: keys=${d.keys.size} missing=${missing} extra=${extra} placeholder-diff=${diff}`);
	if (missing || extra || diff) ok = false;
}
console.log(`locales=${files.length} parity=${ok ? "PASS" : "FAIL"}`);
process.exit(ok ? 0 : 1);
