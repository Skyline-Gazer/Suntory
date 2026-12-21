import { execFileSync } from "node:child_process";

function git(cwd, args) {
	try {
		return execFileSync("git", ["-C", cwd, ...args], {
			encoding: "utf8",
			stdio: ["ignore", "pipe", "pipe"],
		}).trim();
	} catch (err) {
		if (err?.code === "EPERM" && err.status === 0 && err.stdout != null) {
			return String(err.stdout).trim();
		}
		throw err;
	}
}

function gitBuffer(cwd, args) {
	try {
		return execFileSync("git", ["-C", cwd, ...args], {
			encoding: "buffer",
			stdio: ["ignore", "pipe", "pipe"],
		});
	} catch (err) {
		if (err?.code === "EPERM" && err.status === 0 && err.stdout != null) {
			return Buffer.isBuffer(err.stdout)
				? err.stdout
				: Buffer.from(String(err.stdout), "utf8");
		}
		throw err;
	}
}

function commitExists(cwd, sha) {
	if (!sha) return false;
	try {
		git(cwd, ["rev-parse", "--verify", `${sha}^{commit}`]);
		return true;
	} catch {
		return false;
	}
}

function parseNameStatusZ(buf) {
	const entries = [];
	const parts = buf.toString("utf8").split("\0");
	for (let i = 0; i < parts.length; ) {
		const status = parts[i++];
		if (!status) break;
		if (status.startsWith("R") || status.startsWith("C")) {
			const from = parts[i++];
			const to = parts[i++];
			if (from && to) entries.push({ status, path: `${from}->${to}` });
			continue;
		}
		const path = parts[i++];
		if (path) entries.push({ status, path });
	}
	return entries;
}

export function diffNameStatus(cwd, range) {
	const buf = gitBuffer(cwd, [
		"diff",
		"--name-status",
		"-z",
		"--no-renames",
		range,
	]);
	return parseNameStatusZ(buf);
}

export function splitRange(range) {
	if (!range?.includes("..")) return null;
	const idx = range.indexOf("..");
	return {
		oldCommit: range.slice(0, idx),
		newCommit: range.slice(idx + 2),
	};
}

export function changedRecordsForRanges(cwd, ranges) {
	const records = [];
	for (const range of ranges) {
		if (!range) continue;
		const bounds = splitRange(range);
		if (!bounds) continue;
		for (const entry of diffNameStatus(cwd, range)) {
			records.push({ ...entry, ...bounds, range });
		}
	}
	return records;
}

export function unionChangedEntries(cwd, ranges) {
	const byPath = new Map();
	for (const record of changedRecordsForRanges(cwd, ranges)) {
		const prior = byPath.get(record.path);
		if (!prior || prior.status === "D") {
			byPath.set(record.path, record);
		}
	}
	return [...byPath.values()];
}

export function newlyReachableCommits(cwd, oldRev, newRev) {
	if (!newRev) return [];
	if (!oldRev || /^0+$/.test(oldRev)) {
		try {
			return git(cwd, ["rev-list", "--reverse", newRev])
				.split("\n")
				.filter(Boolean);
		} catch {
			return [newRev];
		}
	}
	try {
		return git(cwd, ["rev-list", "--reverse", `${oldRev}..${newRev}`])
			.split("\n")
			.filter(Boolean);
	} catch {
		return [];
	}
}

export function parentEdgesForReachable(cwd, oldRev, newRev) {
	const edges = [];
	for (const commit of newlyReachableCommits(cwd, oldRev, newRev)) {
		const parentCount = Number.parseInt(
			git(cwd, ["rev-list", "--count", "--parents", "-n", "1", commit]),
			10,
		);
		if (!Number.isFinite(parentCount) || parentCount < 2) continue;
		for (let i = 1; i < parentCount; i += 1) {
			const parent = git(cwd, ["rev-parse", `${commit}^${i}`]);
			edges.push(`${parent}..${commit}`);
		}
	}
	return edges;
}

export function parentEdges(cwd, commit) {
	if (!commitExists(cwd, commit)) return [];
	const parentCount = Number.parseInt(
		git(cwd, ["rev-list", "--count", "--parents", "-n", "1", commit]),
		10,
	);
	if (!Number.isFinite(parentCount) || parentCount < 2) return [];
	const edges = [];
	for (let i = 1; i < parentCount; i += 1) {
		const parent = git(cwd, ["rev-parse", `${commit}^${i}`]);
		edges.push(`${parent}..${commit}`);
	}
	return edges;
}

export function rangesForPullRequest(cwd, { base, head, merge }) {
	const mergeBase = git(cwd, ["merge-base", base, head]);
	const tested = commitExists(cwd, merge) ? merge : head;
	const ranges = [
		`${mergeBase}..${head}`,
		`${base}..${tested}`,
		...parentEdgesForReachable(cwd, mergeBase, head),
		...parentEdgesForReachable(cwd, base, tested),
		...parentEdges(cwd, tested),
	];
	return [...new Set(ranges)];
}

export function rangesForPush(cwd, { before, after }) {
	if (!before || /^0+$/.test(before)) {
		return [
			...new Set([
				...parentEdgesForReachable(cwd, null, after),
				...parentEdges(cwd, after),
			]),
		];
	}
	const ranges = [
		`${before}..${after}`,
		...parentEdgesForReachable(cwd, before, after),
		...parentEdges(cwd, after),
	];
	return [...new Set(ranges)];
}

export function verifyTarget(cwd, targetSha) {
	const head = git(cwd, ["rev-parse", "HEAD"]);
	if (head !== targetSha) {
		throw new Error(
			`target mismatch: checked-out ${head} expected ${targetSha}`,
		);
	}
	git(cwd, ["cat-file", "-e", `${targetSha}^{commit}`]);
	const tree = git(cwd, ["rev-parse", `${targetSha}^{tree}`]);
	return { sha: targetSha, tree };
}
