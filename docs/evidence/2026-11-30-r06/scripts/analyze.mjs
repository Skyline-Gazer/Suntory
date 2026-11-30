// R6 analyzer: digest manifests + build logs into markdown fragments.
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const S = "/home/ian/workspace/r6-scratch";
const man = (n) => `${S}/manifests/${n}.txt`;
const readMan = (n) =>
	existsSync(man(n))
		? readFileSync(man(n), "utf8")
			.trim()
			.split("\n")
			.map((l) => l.split("\t"))
		: null;

function diff(a, b) {
	const A = readMan(a);
	const B = readMan(b);
	if (!A || !B) return `MISSING ${!A ? a : b}`;
	const mapA = new Map(A.map((r) => [r[0], r]));
	const mapB = new Map(B.map((r) => [r[0], r]));
	const onlyA = A.filter((r) => !mapB.has(r[0]));
	const onlyB = B.filter((r) => !mapA.has(r[0]));
	const changed = A.filter(
		(r) => mapB.has(r[0]) && mapB.get(r[0])[1] !== r[1],
	);
	return `only-in-${a}=${onlyA.length} only-in-${b}=${onlyB.length} changed=${changed.length}`
		+ (onlyA.length + onlyB.length + changed.length === 0
			? " → BYTE-IDENTICAL"
			: `\n  sample onlyA: ${onlyA.slice(0, 6).map((r) => r[0]).join(", ")}`
			+ `\n  sample onlyB: ${onlyB.slice(0, 6).map((r) => r[0]).join(", ")}`
			+ `\n  sample changed: ${changed.slice(0, 8).map((r) => r[0]).join(", ")}`);
}

function logCounts(label) {
	const p = `${S}/logs/${label}.log`;
	if (!existsSync(p)) return `${label}: no log`;
	const t = readFileSync(p, "utf8");
	const restored = (t.match(/\(restored\)/g) ?? []).length;
	const cached = (t.match(/\(cached\)/g) ?? []).length;
	const pruned = /Pruned (\d+) stale/.exec(t)?.[1] ?? "0";
	const dsClear = /data store cleared \(force\)/.test(t);
	const pages = /(\d+) page/i.exec(t)?.[1];
	return `${label}: restored=${restored} cached=${cached} pruned=${pruned} forceDs=${dsClear}`;
}

const argv = process.argv.slice(2);
if (argv[0] === "diff") console.log(diff(argv[1], argv[2]));
else if (argv[0] === "logs") for (const l of argv.slice(1)) console.log(logCounts(l));
else if (argv[0] === "timeline") console.log(readFileSync(`${S}/timeline.log`, "utf8"));
else if (argv[0] === "checks") {
	for (const n of argv.slice(1)) {
		const p = `${S}/checks/${n}.json`;
		console.log(n, existsSync(p) ? readFileSync(p, "utf8").trim() : "MISSING");
	}
}
