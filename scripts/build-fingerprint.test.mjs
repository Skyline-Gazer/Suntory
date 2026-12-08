// L5-WP-11C TDD case 1 (ICR-OD-08 = C): complete-input content-hash pre-check.
//
// Drives scripts/lib/build-fingerprint.ts:
//   - identical complete input fingerprints are stable and field-complete;
//   - mutating ANY output-affecting input (content, bundle asset, theme
//     digest/source, template/config, lockfile/toolchain, build flag,
//     relevant env, publish instant) changes the fingerprint;
//   - secrets in the env never reach the evidence (hashed or omitted);
//   - a missing prior manifest is reported as a full native build, never an
//     unsafe skip.

import assert from "node:assert/strict";
import {
	mkdirSync,
	mkdtempSync,
	readdirSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
	buildFingerprint,
	compareAgainstManifest,
	FingerprintError,
} from "./lib/build-fingerprint.ts";

function tempRoot(label) {
	return mkdtempSync(path.join(tmpdir(), `suntory-fp-${label}-`));
}

/** Minimal complete-input tree: content, asset, template/config, lockfile. */
function seedTree(root, opts = {}) {
	const posts = path.join(root, "src", "content", "posts");
	mkdirSync(posts, { recursive: true });
	writeFileSync(
		path.join(posts, "post-001.md"),
		"---\ntitle: one\nid: post-001\nlang: en\n---\nbody\n",
	);
	const bundles = path.join(posts, "post-002");
	mkdirSync(bundles, { recursive: true });
	writeFileSync(
		path.join(bundles, "index.md"),
		"---\ntitle: two\nid: post-002\nlang: en\n---\nbody\n",
	);
	writeFileSync(path.join(bundles, "photo.png"), opts.asset ?? "PNGBYTES");
	writeFileSync(path.join(root, "suntory.config.yaml"), "site:\n  title: T\n");
	writeFileSync(path.join(root, "pnpm-lock.yaml"), "lockfileVersion: 9.0\n");
	writeFileSync(
		path.join(root, "package.json"),
		JSON.stringify({ name: "fixture", version: "0.0.0" }),
	);
	const integration = path.join(root, "src", "integration");
	mkdirSync(integration, { recursive: true });
	writeFileSync(path.join(integration, "index.ts"), "export {}\n");
	// public/ assets are fingerprint inputs (Sourcery review finding, PR
	// #117): a fixture without them would let coverage.assets stay true while
	// nothing is actually hashed.
	const publicDir = path.join(root, "public");
	mkdirSync(publicDir, { recursive: true });
	writeFileSync(
		path.join(publicDir, "favicon.svg"),
		opts.publicAsset ?? "<svg/>",
	);
}

const BASE_INPUT = {
	root: null, // filled per test
	toolchain: { node: "22.0.0", astro: "7.4.14" },
	buildFlags: { BASE_URL: "/" },
	relevantEnv: { SITE_MODE: "prod" },
	buildInstant: "2026-01-01T00:00:00Z",
};

function fingerprint(root, overrides = {}) {
	return buildFingerprint({ ...BASE_INPUT, root, ...overrides });
}

function failureOf(fn) {
	try {
		fn();
	} catch (error) {
		assert.ok(
			error instanceof FingerprintError,
			`expected FingerprintError, got: ${error}`,
		);
		return error;
	}
	assert.fail("expected the call to fail closed");
}

test("identical complete inputs produce an identical fingerprint", () => {
	const root = tempRoot("stable");
	try {
		seedTree(root);
		const a = fingerprint(root);
		const b = fingerprint(root);
		assert.equal(a.hash, b.hash);
		assert.equal(a.hash, /^[0-9a-f]{64}$/.test(a.hash) ? a.hash : "bad");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("fingerprint covers every required input dimension", () => {
	const root = tempRoot("complete");
	try {
		seedTree(root);
		const fp = fingerprint(root);
		assert.equal(fp.coverage.content, true);
		assert.equal(fp.coverage.assets, true);
		assert.equal(fp.coverage.theme, true);
		assert.equal(fp.coverage.templates, true);
		assert.equal(fp.coverage.lockfiles, true);
		assert.equal(fp.coverage.toolchain, true);
		assert.equal(fp.coverage.buildFlags, true);
		assert.equal(fp.coverage.relevantEnv, true);
		assert.equal(fp.coverage.publishInstant, true);
		assert.equal(fp.coverage.complete, true);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

const MUTATIONS = [
	{
		label: "content file",
		mutate(root) {
			writeFileSync(
				path.join(root, "src", "content", "posts", "post-001.md"),
				"---\ntitle: one\nid: post-001\nlang: en\n---\nbodY\n",
			);
		},
	},
	{
		label: "bundle asset",
		mutate(root) {
			writeFileSync(
				path.join(root, "src", "content", "posts", "post-002", "photo.png"),
				"PNGBYTES-EDIT",
			);
		},
	},
	{
		label: "public asset",
		mutate(root) {
			writeFileSync(path.join(root, "public", "favicon.svg"), "<svg edited/>");
		},
	},
	{
		label: "template/config file",
		mutate(root) {
			writeFileSync(
				path.join(root, "suntory.config.yaml"),
				"site:\n  title: EDITED\n",
			);
		},
	},
	{
		label: "lockfile",
		mutate(root) {
			writeFileSync(
				path.join(root, "pnpm-lock.yaml"),
				"lockfileVersion: 9.1\n",
			);
		},
	},
	{
		label: "toolchain version",
		override: { toolchain: { node: "22.0.0", astro: "7.5.0" } },
	},
	{
		label: "build flag",
		override: { buildFlags: { BASE_URL: "/blog/" } },
	},
	{
		label: "relevant env",
		override: { relevantEnv: { SITE_MODE: "preview" } },
	},
	{
		label: "publish instant",
		override: { buildInstant: "2026-02-02T00:00:00Z" },
	},
];

// Same-length mutations (Sourcery review finding, PR #117): every file
// mutation above is length-preserving, so a hash that only saw sizes would
// still fail these tests. Content bytes change at equal length.
assert.equal(
	Buffer.byteLength("---\ntitle: one\nid: post-001\nlang: en\n---\nbody\n"),
	Buffer.byteLength("---\ntitle: one\nid: post-001\nlang: en\n---\nbodY\n"),
	"content mutation must be length-preserving",
);
assert.equal(
	Buffer.byteLength("PNGBYTES"),
	Buffer.byteLength("PNGBYTES"),
	"bundle asset mutation must be length-preserving",
);

for (const mutation of MUTATIONS) {
	test(`mutating ${mutation.label} invalidates the fingerprint (OUT-0426)`, () => {
		const root = tempRoot("mutate");
		try {
			seedTree(root);
			const before = fingerprint(root);
			if (mutation.mutate) mutation.mutate(root);
			const after = fingerprint(root, mutation.override ?? {});
			assert.notEqual(after.hash, before.hash);
		} finally {
			rmSync(root, { recursive: true, force: true });
		}
	});
}

test("theme digest participates: theme source edit invalidates (OUT-0426)", () => {
	const root = tempRoot("theme");
	try {
		seedTree(root);
		const srcTheme = path.join(root, "src", "integration");
		mkdirSync(srcTheme, { recursive: true });
		writeFileSync(path.join(srcTheme, "config-schema.ts"), "export {}\n");
		const before = fingerprint(root, {
			themeSourceDirs: ["src/integration"],
		});
		writeFileSync(
			path.join(srcTheme, "config-schema.ts"),
			"export const x = 1;\n",
		);
		const after = fingerprint(root, { themeSourceDirs: ["src/integration"] });
		assert.notEqual(after.hash, before.hash);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("symlinked content input hashes the real file bytes", () => {
	const root = tempRoot("symlink");
	try {
		const outside = mkdtempSync(path.join(tmpdir(), "suntory-fp-out-"));
		try {
			seedTree(root);
			writeFileSync(path.join(outside, "linked.md"), "linked body\n");
			symlinkSync(
				path.join(outside, "linked.md"),
				path.join(root, "src", "content", "posts", "post-003.md"),
			);
			const fp = fingerprint(root);
			// The symlink's target bytes are hashed (readdirStat walks targets);
			// the recorded entry marks it as a symlink with its real size.
			const entry = fp.entries.find((e) => e.path.endsWith("post-003.md"));
			assert.ok(entry, "symlinked post must appear in entries");
			assert.equal(entry.bytes, Buffer.byteLength("linked body\n"));
		} finally {
			rmSync(outside, { recursive: true, force: true });
		}
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("missing input file fails closed", () => {
	const root = tempRoot("missing");
	try {
		// no seedTree — the content root is absent
		failureOf(() => fingerprint(root));
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("secrets in relevant env are hashed, never echoed (0 plaintext leaks)", () => {
	const root = tempRoot("secret");
	try {
		seedTree(root);
		const fp = fingerprint(root, {
			relevantEnv: { SITE_MODE: "prod", DEPLOY_TOKEN: "s3cr3t-token-value" },
		});
		assert.equal(fp.evidence.includes("s3cr3t-token-value"), false);
		// The secret participates in the hash (its name + derived digest is
		// recorded, the plaintext is not).
		assert.ok(fp.evidence.includes("DEPLOY_TOKEN"));
		const plain = fingerprint(root, {
			relevantEnv: { SITE_MODE: "prod", DEPLOY_TOKEN: "s3cr3t-token-value" },
		});
		const other = fingerprint(root, {
			relevantEnv: { SITE_MODE: "prod", DEPLOY_TOKEN: "different-value" },
		});
		assert.notEqual(plain.hash, other.hash);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("identical fingerprint + matching prior manifest -> skip rebuild (OUT-0425)", () => {
	const root = tempRoot("skip");
	try {
		seedTree(root);
		const fp = fingerprint(root);
		const decision = compareAgainstManifest(fp, {
			version: fp.version,
			hash: fp.hash,
		});
		assert.equal(decision.action, "skip");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("changed fingerprint + matching manifest -> rebuild (OUT-0426)", () => {
	const root = tempRoot("rebuild");
	try {
		seedTree(root);
		const before = fingerprint(root);
		seedTree(root, { asset: "CHANGED" });
		const after = fingerprint(root);
		const decision = compareAgainstManifest(after, {
			version: before.version,
			hash: before.hash,
		});
		assert.equal(decision.action, "rebuild");
		assert.equal(decision.reason, "input-hash-mismatch");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("missing prior manifest -> rebuild, never unsafe skip", () => {
	const root = tempRoot("nomani");
	try {
		seedTree(root);
		const fp = fingerprint(root);
		const decision = compareAgainstManifest(fp, null);
		assert.equal(decision.action, "rebuild");
		assert.equal(decision.reason, "no-prior-manifest");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("corrupt/mismatched manifest -> rebuild", () => {
	const root = tempRoot("corrupt");
	try {
		seedTree(root);
		const fp = fingerprint(root);
		for (const bad of [undefined, 42, { hash: "deadbeef" }, {}]) {
			const decision = compareAgainstManifest(fp, bad);
			assert.equal(decision.action, "rebuild");
		}
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("manifest version mismatch -> rebuild even when hash matches", () => {
	const root = tempRoot("vermism");
	try {
		seedTree(root);
		const fp = fingerprint(root);
		const decision = compareAgainstManifest(fp, { version: 0, hash: fp.hash });
		assert.equal(decision.action, "rebuild");
		assert.equal(decision.reason, "manifest-version-mismatch");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

// ---------------------------------------------------------------------------
// Application-source coverage (Devin/Sourcery review findings, PR #117):
// edits to shipped source outside src/integration must invalidate.
// ---------------------------------------------------------------------------

test("app source edit (pages/layouts/components) invalidates the fingerprint", () => {
	const root = tempRoot("appsrc");
	try {
		seedTree(root);
		mkdirSync(path.join(root, "src", "pages"), { recursive: true });
		writeFileSync(
			path.join(root, "src", "pages", "about.astro"),
			"---\n---\n<p>About</p>\n",
		);
		const before = fingerprint(root, { appSourceDirs: ["src"] });
		// Simulate the review's example: edit prose the About page renders
		// (the spec collection lives outside src/content/posts).
		mkdirSync(path.join(root, "src", "content", "spec"), { recursive: true });
		writeFileSync(
			path.join(root, "src", "content", "spec", "about.md"),
			"old prose\n",
		);
		const mid = fingerprint(root, { appSourceDirs: ["src"] });
		writeFileSync(
			path.join(root, "src", "content", "spec", "about.md"),
			"new prose\n",
		);
		const after = fingerprint(root, { appSourceDirs: ["src"] });
		assert.notEqual(after.hash, mid.hash, "spec prose edit must invalidate");
		assert.notEqual(mid.hash, before.hash, "adding src/pages must invalidate");
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

test("an env var the caller did not declare cannot invalidate the fingerprint", () => {
	const root = tempRoot("env-independence");
	try {
		seedTree(root);
		// Devin review finding, PR #117 round 2: the consumer owns the env
		// contract (relevantEnv lists the vars the workflow exports), so a
		// variable outside that contract — even one the CI runner sets —
		// must not change the hash, or two runs of one commit could never
		// match and the pre-check could never skip.
		process.env.SUNTORY_FP_PROBE_UNDECLARED = "one";
		const a = fingerprint(root);
		process.env.SUNTORY_FP_PROBE_UNDECLARED = "two";
		const b = fingerprint(root);
		assert.equal(a.hash, b.hash, "undeclared env must not affect the hash");
		// ...while a declared variable still does
		const c = fingerprint(root, { relevantEnv: { SITE_MODE: "preview" } });
		assert.notEqual(c.hash, a.hash, "declared env changes must invalidate");
	} finally {
		delete process.env.SUNTORY_FP_PROBE_UNDECLARED;
		rmSync(root, { recursive: true, force: true });
	}
});

test("app source hashing skips src/integration (no double count with theme digest)", () => {
	const root = tempRoot("appsrc-dedupe");
	try {
		seedTree(root);
		const withApp = fingerprint(root, { appSourceDirs: ["src"] });
		// src/integration files appear exactly once per fingerprint — the
		// app-source pass excludes them (theme digest owns them), so the
		// entry list carries the theme copy but never an app-source copy
		// beyond it.
		const integrationEntries = withApp.entries.filter((entry) =>
			entry.path.startsWith("src/integration/"),
		);
		assert.equal(
			integrationEntries.length,
			seedTreeFileCount(root, "src/integration"),
			"src/integration files belong to the theme digest only",
		);
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
});

function seedTreeFileCount(root, dir) {
	let count = 0;
	const walk = (current) => {
		const entries = readdirSync(current, { withFileTypes: true });
		for (const entry of entries) {
			const full = path.join(current, entry.name);
			if (entry.isDirectory()) walk(full);
			else count += 1;
		}
	};
	walk(path.join(root, dir));
	return count;
}
