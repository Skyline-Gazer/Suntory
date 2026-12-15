import { execFileSync } from "node:child_process";
import { TextDecoder } from "node:util";

const demo = "src/content/posts/firefly.md";
const paragraph = /^## 🌟 项目概述\n\n/u;
const plain = /^[\p{L}\p{N} ，。、！？；：.]+$/u;

// Prose semantics need trusted review. Only a descriptive repository
// title may change here without altering the instructions below it.
const title = /^# (?:Suntory )?Repository (?:guidelines|guidance|guide)$/u;

export function records(raw) {
	if (!raw.length) return null;
	try {
		const parts = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true })
			.decode(raw)
			.split("\0");
		return parts.pop() === "" && parts.length % 2 === 0 && parts.length > 0
			? parts
			: null;
	} catch {
		return null;
	}
}

function eligible(file, oldText, newText) {
	const old = oldText.split("\n");
	const next = newText.split("\n");
	if (
		old.length !== next.length ||
		oldText.includes("\0") ||
		newText.includes("\0")
	)
		return false;
	const changed = old.flatMap((line, i) => (line === next[i] ? [] : [i]));
	if (changed.length !== 1) return false;
	const i = changed[0];
	const label = "**Firefly** ";
	if (file === demo && old[i].startsWith(label) && next[i].startsWith(label)) {
		old[i] = old[i].slice(label.length);
		next[i] = next[i].slice(label.length);
	}
	if (file !== demo)
		return (
			file === "AGENTS.md" &&
			i === 0 &&
			title.test(old[i]) &&
			title.test(next[i])
		);
	if (
		![old[i], next[i]].every(
			(line) =>
				plain.test(line) &&
				!/^(?:import|export)\b/i.test(line) &&
				line === line.trim() &&
				line.length > 0,
		)
	)
		return false;
	const prefix = `${old.slice(0, i).join("\n")}\n`;
	return (
		/^---\n[\s\S]*?\n---\n\n## 🌟 项目概述\n\n$/u.test(prefix) &&
		paragraph.test(`${old.slice(i - 2, i).join("\n")}\n`) &&
		next[i + 1] === ""
	);
}

// Call only from the authenticated policy revision. The caller verifies the live
// event tuple and trust before using this classification, never a user ref.
export function classify({
	cwd,
	event,
	before,
	after,
	base,
	head,
	demoExclusion,
}) {
	const git = (...args) =>
		execFileSync("git", ["--no-replace-objects", ...args], {
			cwd,
			stdio: ["ignore", "pipe", "pipe"],
		});
	const text = (...args) =>
		git(...args)
			.toString()
			.trim();
	function commit(id) {
		if (
			typeof id !== "string" ||
			!/^[0-9a-f]{40}$/.test(id) ||
			text("cat-file", "-t", id) !== "commit"
		)
			throw Error("invalid revision");
	}
	const identity = { event, revision: after };
	const full = (reason) => ({ ...identity, scope: "full", reason });
	commit(after);
	if (event === "rc") return full("release");
	let start;
	let end;
	if (event === "pull_request") {
		commit(base);
		commit(head);
		if (
			text("show", "-s", "--format=%P", after) !== `${base} ${head}` ||
			text("merge-tree", "--write-tree", base, head) !==
				text("rev-parse", `${after}^{tree}`)
		)
			throw Error("wrong tested merge");
		start = base;
		end = head;
	} else if (event === "push") {
		start = before;
		end = after;
	} else throw Error("unknown event");
	if (text("rev-parse", "--is-shallow-repository") !== "false")
		return full("incomplete history");
	const edges = new Set();
	const edge = (a, b) => edges.add(`${a} ${b}`);
	try {
		commit(start);
		if (event === "push" && text("merge-base", start, end) !== start)
			return full("nonlinear push");
		if (event === "pull_request") {
			const common = text("merge-base", "--all", base, head);
			if (!/^[0-9a-f]{40}$/.test(common)) return full("ambiguous history");
			edge(common, head);
		}
		edge(start, after);
		const history = text("rev-list", "--parents", `${start}..${end}`);
		if (!history) return full("empty history");
		for (const row of history.split("\n")) {
			const [child, ...parents] = row.split(" ");
			if (!parents.length) return full("unknown root");
			for (const parent of parents) edge(parent, child);
		}
	} catch {
		return full("incomplete comparison");
	}
	let product = false;
	const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
	for (const pair of edges) {
		const [a, b] = pair.split(" ");
		const raw = git(
			"diff-tree",
			"--no-commit-id",
			"--no-abbrev",
			"--no-renames",
			"-r",
			"-z",
			a,
			b,
		);
		const parts = records(raw);
		if (!parts) return full("incomplete comparison");
		for (let i = 0; i < parts.length; i += 2) {
			const m = /^:100644 100644 ([a-f0-9]{40}) ([a-f0-9]{40}) M$/.exec(
				parts[i],
			);
			const file = parts[i + 1];
			if (!m || !(file === demo || file === "AGENTS.md"))
				return full("qualifying path or mode");
			const contents = (id) => decoder.decode(git("cat-file", "blob", id));
			try {
				if (!eligible(file, contents(m[1]), contents(m[2])))
					return full("non-prose change");
			} catch {
				return full("unreadable content");
			}
			if (file === demo) {
				// Require an independently verified inventory at this protected base.
				// Every intervening package, starter or test edit already forces full.
				if (
					demoExclusion?.base !== start ||
					demoExclusion.path !== demo ||
					demoExclusion.package !== false ||
					demoExclusion.starter !== false ||
					demoExclusion.fixture !== false
				)
					return full("unverified inventory");
				product = true;
			}
		}
	}
	return product
		? { ...identity, scope: "product", reason: "demo prose" }
		: { ...identity, scope: "docs", reason: "guidance prose" };
}
