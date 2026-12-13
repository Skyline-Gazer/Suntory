// WP-L5-I4D D4: LQIP map reflects current images (replacement, removal, idempotence)
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(fileURLToPath(import.meta.url), "..", "..");
const generator = path.join(repoRoot, "scripts", "generate-lqips.ts");
const tsxLoader = path.join(
	repoRoot,
	"node_modules",
	"tsx",
	"dist",
	"loader.mjs",
);

// 1×1 red PNG
const RED_PNG = Buffer.from(
	"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
	"base64",
);
// 1×1 green PNG
const GREEN_PNG = Buffer.from(
	"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
	"base64",
);

function runGenerate(fixtureRoot, outputRel, preload) {
	const outputFile = path.join(fixtureRoot, outputRel);
	const args = ["--import", tsxLoader];
	if (preload) args.push("--import", preload);
	const res = spawnSync(process.execPath, [...args, generator], {
		cwd: fixtureRoot,
		encoding: "utf-8",
	});
	assert.equal(
		res.status,
		0,
		`generate-lqips failed:\n${res.stdout}\n${res.stderr}`,
	);
	return readFileSync(outputFile, "utf8");
}

function makeFixtureTree() {
	mkdirSync(path.join(repoRoot, ".scratch"), { recursive: true });
	const root = mkdtempSync(path.join(repoRoot, ".scratch", "lqip-fixture-"));
	const imagePath = path.join(root, "public", "images", "tile.png");
	mkdirSync(path.dirname(imagePath), { recursive: true });
	writeFileSync(imagePath, RED_PNG);
	return { root, imagePath, outputRel: "src/constants/lqips.json" };
}

test("D4 replacement: in-place image swap changes placeholder value", (context) => {
	const { root, imagePath, outputRel } = makeFixtureTree();
	try {
		const first = runGenerate(root, outputRel);
		const firstMap = JSON.parse(first);
		const key = "public:images/tile.png";
		assert.ok(firstMap[key], "fixture image must produce an entry");
		writeFileSync(imagePath, GREEN_PNG);
		const second = runGenerate(root, outputRel);
		const secondMap = JSON.parse(second);
		context.diagnostic(`${key}: ${firstMap[key]} → ${secondMap[key]}`);
		assert.notEqual(
			secondMap[key],
			firstMap[key],
			"replacement must recompute the entry",
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("D4 removal: deleted image drops its key", () => {
	const { root, imagePath, outputRel } = makeFixtureTree();
	try {
		runGenerate(root, outputRel);
		rmSync(imagePath);
		const after = runGenerate(root, outputRel);
		const map = JSON.parse(after);
		assert.equal(map["public:images/tile.png"], undefined);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

function assertIdempotent(root, outputRel, preload) {
	const first = runGenerate(root, outputRel, preload);
	const second = runGenerate(root, outputRel, preload);
	assert.equal(
		first,
		second,
		"successive generator outputs must match byte-for-byte",
	);
}

test("D4 idempotence: consecutive runs over unchanged tree are byte-identical", () => {
	const { root, outputRel } = makeFixtureTree();
	try {
		assertIdempotent(root, outputRel);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("D4 negative control: unstable generator output fails the idempotence predicate", (context) => {
	const { root, outputRel } = makeFixtureTree();
	context.after(() => rmSync(root, { recursive: true, force: true }));
	const preload = path.join(root, "unstable-output.mjs");
	writeFileSync(
		preload,
		`import fs from "node:fs/promises";
const writeFile = fs.writeFile;
fs.writeFile = async (file, bytes, ...options) => {
	const previous = await fs.readFile(file, "utf8").catch(() => "");
	const suffix = previous.endsWith("\\n") ? "" : "\\n";
	return writeFile(file, bytes + suffix, ...options);
};
`,
	);
	assert.throws(() => assertIdempotent(root, outputRel, preload), {
		code: "ERR_ASSERTION",
		message: /successive generator outputs must match byte-for-byte/,
	});
});
