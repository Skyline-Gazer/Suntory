#!/usr/bin/env node
import { execFileSync, spawnSync } from "node:child_process";
// Issue #8 — consolidated release-readiness evidence (Option A distribution boundaries).
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
	auditManifest,
	auditTarballInventory,
	defaultRepoRoot,
} from "./check-package-boundary.mjs";
import { auditStarterDistribution } from "./check-starter-distribution.mjs";
import { tarballDigest } from "./lib/consumer-contract.mjs";

function stableJson(value) {
	return JSON.stringify(value, (_key, val) => {
		if (val && typeof val === "object" && !Array.isArray(val)) {
			return Object.keys(val)
				.sort()
				.reduce((acc, key) => {
					acc[key] = val[key];
					return acc;
				}, {});
		}
		return val;
	});
}

function inventoryDigest(paths) {
	return createHash("sha256")
		.update(JSON.stringify([...paths].sort()))
		.digest("hex");
}

function gitIdentity(repoRoot) {
	const commit = execFileSync("git", ["rev-parse", "HEAD"], {
		cwd: repoRoot,
		encoding: "utf8",
	}).trim();
	const tree = execFileSync("git", ["rev-parse", "HEAD^{tree}"], {
		cwd: repoRoot,
		encoding: "utf8",
	}).trim();
	return { commit, tree };
}

function npmPackInventory(repoRoot) {
	execFileSync("node", ["scripts/build-theme-package.mjs"], {
		cwd: repoRoot,
		stdio: "pipe",
	});
	const out = execFileSync(
		"npm",
		["pack", "--dry-run", "--json", "--ignore-scripts"],
		{ cwd: repoRoot, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
	);
	const data = JSON.parse(out);
	const entry = Array.isArray(data) ? data[0] : data;
	return (entry.files ?? []).map((f) => f.path).sort();
}

function packTarball(repoRoot) {
	const dir = mkdtempSync(join(tmpdir(), "suntory-release-pack-"));
	execFileSync("node", ["scripts/build-theme-package.mjs"], {
		cwd: repoRoot,
		stdio: "pipe",
	});
	const filename = execFileSync(
		"npm",
		["pack", "--ignore-scripts", "--silent", "--pack-destination", dir],
		{ cwd: repoRoot, encoding: "utf8" },
	).trim();
	return { dir, tarballPath: join(dir, filename) };
}

function runAssetProvenance(repoRoot) {
	const result = spawnSync("node", ["scripts/check-asset-provenance.mjs"], {
		cwd: repoRoot,
		encoding: "utf8",
	});
	return result.status === 0 ? "pass" : "fail";
}

function runStarterAssets(repoRoot) {
	const result = spawnSync(
		"node",
		["scripts/check-starter-asset-provenance.mjs"],
		{
			cwd: repoRoot,
			encoding: "utf8",
		},
	);
	return result.status === 0 ? "pass" : "fail";
}

export async function buildReleaseReadinessEvidence(repoRoot, options = {}) {
	const { skipPack = false } = options;
	const identity = gitIdentity(repoRoot);
	const checks = {
		packageManifest: "pass",
		safePathParity: "pass",
		starterDistribution: "pass",
		assetProvenance: "pass",
		starterAssetProvenance: "pass",
	};

	auditManifest(repoRoot);
	const packPaths = npmPackInventory(repoRoot);
	auditTarballInventory(packPaths);

	const starter = auditStarterDistribution(repoRoot);
	const canonical = readFileSync(
		join(repoRoot, "src/lib/safe-path.canonical.mjs"),
	);
	const starterSafe = readFileSync(
		join(repoRoot, "starter/scripts/lib/safe-path.mjs"),
	);
	if (!canonical.equals(starterSafe)) {
		checks.safePathParity = "fail";
		throw new Error("starter safe-path is out of sync with canonical");
	}

	checks.assetProvenance = runAssetProvenance(repoRoot);
	checks.starterAssetProvenance = runStarterAssets(repoRoot);
	if (
		checks.assetProvenance !== "pass" ||
		checks.starterAssetProvenance !== "pass"
	) {
		throw new Error("asset provenance check failed");
	}

	const themePackage = {
		inventoryDigest: inventoryDigest(packPaths),
		fileCount: packPaths.length,
	};
	if (!skipPack) {
		const packed = packTarball(repoRoot);
		try {
			themePackage.tarballSha256 = tarballDigest(packed.tarballPath);
			const lines = execFileSync("tar", ["-tzf", packed.tarballPath], {
				encoding: "utf8",
			})
				.trim()
				.split("\n")
				.map((p) => p.replace(/^package\//, ""));
			auditTarballInventory(lines);
		} finally {
			rmSync(packed.dir, { recursive: true, force: true });
		}
	}

	return {
		schema: "suntory-release-readiness/v1",
		candidate: identity,
		checks,
		starter: {
			inventoryDigest: starter.digest,
			fileCount: starter.inventory.length,
		},
		themePackage,
		limitations: {
			p07: "OPEN_LIMITATION",
			gateL5DepCompat: "OPEN",
			depCompatPassClaimed: false,
		},
		distribution: {
			model: "option-a-filtered-artifacts",
			sourceBranches: ["dev", "main"],
			note: "Git history and GitHub-generated source archives remain engineering source distributions; npm tarball and starter/ are curated consumer artifacts.",
		},
	};
}

async function main() {
	const repoRoot = defaultRepoRoot();
	const evidence = await buildReleaseReadinessEvidence(repoRoot);
	process.stdout.write(`${stableJson(evidence)}\n`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
	main().catch((error) => {
		console.error(error instanceof Error ? error.message : error);
		process.exit(1);
	});
}
