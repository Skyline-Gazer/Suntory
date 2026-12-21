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

/** Union of introduced paths across one or more Git ranges. */
export function unionChangedEntries(cwd, ranges) {
	const byPath = new Map();
	for (const range of ranges) {
		if (!range) continue;
		for (const entry of diffNameStatus(cwd, range)) {
			const prior = byPath.get(entry.path);
			if (!prior || prior.status === "D") {
				byPath.set(entry.path, entry);
			}
		}
	}
	return [...byPath.values()];
}

export function parentEdges(cwd, commit) {
	if (!commitExists(cwd, commit)) {
		return [];
	}
	const parentCount = Number.parseInt(
		git(cwd, ["rev-list", "--count", "--parents", "-n", "1", commit]),
		10,
	);
	if (!Number.isFinite(parentCount) || parentCount < 2) {
		return [];
	}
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
		...parentEdges(cwd, tested),
	];
	return [...new Set(ranges)];
}

export function rangesForPush(cwd, { before, after }) {
	if (!before || /^0+$/.test(before)) {
		return parentEdges(cwd, after);
	}
	const ranges = [`${before}..${after}`, ...parentEdges(cwd, after)];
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
