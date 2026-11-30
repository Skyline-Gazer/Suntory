// D4 碰撞检测自测：纯函数逐例断言。失败退出非零。
import { validateRegistry, pathNorm, normalize } from "./registry.ts";

const base = () => [
	{ identity: "ai", kind: "tag", slug: "ai", labels: { zh: "人工智能", en: "AI" } },
	{ identity: "ml", kind: "tag", slug: "machine-learning", labels: { zh: "机器学习" } },
	{ identity: "tech", kind: "category", slug: "technology", labels: { zh: "技术" } },
];

let fail = 0;
function T(name, make, expect) {
	const errors = validateRegistry(make()).errors.join(" | ");
	const ok = errors.includes(expect);
	console.log(`${ok ? "PASS" : "FAIL"} ${name} :: ${errors || "(no errors)"}`);
	if (!ok) fail++;
}

T("case collision AI vs ai", () => [...base(), { identity: "ai2", kind: "tag", slug: "AI", labels: { zh: "大写" } }], "slug path collision");
T("NFC vs NFD collision", () => [...base(), { identity: "c1", kind: "tag", slug: "Café", labels: { zh: "NFC" } }, { identity: "c2", kind: "tag", slug: "Cafe\u0301", labels: { zh: "NFD" } }], "slug path collision");
T("space vs hyphen collision", () => [...base(), { identity: "w1", kind: "tag", slug: "web dev", labels: { zh: "空格" } }, { identity: "w2", kind: "tag", slug: "web-dev", labels: { zh: "连字符" } }], "slug path collision");
T("reserved punctuation a,b vs a:b", () => [...base(), { identity: "p1", kind: "tag", slug: "a,b", labels: { zh: "逗号" } }, { identity: "p2", kind: "tag", slug: "a:b", labels: { zh: "冒号" } }], "slug path collision");
T("reserved route segment as slug", () => [...base(), { identity: "pg", kind: "tag", slug: "page", labels: { zh: "保留" } }], "reserved segment as slug");
T("cross-kind identity reuse", () => [...base(), { identity: "ai", kind: "category", slug: "ai-cat", labels: { zh: "跨kind" } }], "duplicate identity");
T("alias equals existing term route", () => [...base(), { ...base()[1], aliases: ["/tags/ai/"] }], "alias targets existing term route");
T("alias path escape", () => [...base(), { ...base()[0], aliases: ["../escape"] }], "path escape");
T("alias with query", () => [...base(), { ...base()[0], aliases: ["/archive/?tag=ai"] }], "query/fragment unsupported");
T("alias reserved root segment", () => [...base(), { ...base()[0], aliases: ["/archive/2026/"] }], "alias reserved root segment");
T("duplicate alias source", () => [...base(), { ...base()[0], aliases: ["/tags/legacy/"] }, { ...base()[1], aliases: ["/tags/legacy/"] }], "duplicate alias source");

const normOk = normalize(" AI ") === "ai" && normalize("Cafe\u0301") === normalize("Café") && pathNorm("a,b") === pathNorm("a:b");
console.log(`${normOk ? "PASS" : "FAIL"} normalize/pathNorm: NFC, whitespace, case, punctuation`);
if (!normOk) fail++;

if (fail) {
	console.error(`SELFTEST FAILED: ${fail} case(s)`);
	process.exit(1);
}
console.log("ALL SELFTEST CASES PASSED");
