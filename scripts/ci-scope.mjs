import { execFileSync } from "node:child_process";
import { TextDecoder } from "node:util";

const article = /^src\/content\/posts\/(?:[\w-]+\/)*[\w-]+\.md$/;
const narrative =
	/^(?:docs\/(?:[\w-]+\/)*[\w-]+|openspec\/changes\/archive\/[\w-]+\/(?:proposal|design|tasks))\.md$/;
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

function sentence(line) {
	return (
		plain.test(line) &&
		line === line.trim() &&
		!/^(?:import|export)\b|^\d+\.\s/i.test(line)
	);
}

// Syntax only. The protected caller must independently establish that both
// the path and the actual edited paragraph are inert for all excluded inputs.
function eligible(file, oldText, newText, post) {
	if (newText.includes("\0") || oldText?.includes("\0")) return false;
	const next = newText.split("\n");
	if (oldText === null)
		return (
			!post &&
			next.some(Boolean) &&
			next.every(
				(line, i) =>
					!line ||
					(i === 0 && line.startsWith("# ")
						? sentence(line.slice(2))
						: sentence(line)),
			)
		);
	const old = oldText.split("\n");
	if (old.length !== next.length) return false;
	const changed = old.flatMap((line, i) => (line === next[i] ? [] : [i]));
	if (!changed.length) return false;
	if (file === "AGENTS.md")
		return (
			changed.length === 1 &&
			changed[0] === 0 &&
			title.test(old[0]) &&
			title.test(next[0])
		);
	const end = post ? old.indexOf("---", 1) : -1;
	if (post && (old[0] !== "---" || end < 2)) return false;
	return changed.every((i) => {
		if (i <= end || (i && old[i - 1] !== "") || old[i + 1] !== "") return false;
		const label = post
			? (old[i].match(/^\*\*[\p{L}\p{N} ]+\*\* /u)?.[0] ?? "")
			: "";
		return (
			next[i].startsWith(label) &&
			[old[i], next[i]].every((line) => sentence(line.slice(label.length)))
		);
	});
}

// Call only from the authenticated policy revision. The caller verifies the live
// event tuple and trust before using this classification, never a user ref.
export function classify({ cwd, event, before, after, base, head, inventory }) {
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
			const m =
				/^:(100644|000000) 100644 ([a-f0-9]{40}) ([a-f0-9]{40}) ([MA])$/.exec(
					parts[i],
				);
			const file = parts[i + 1];
			if (!m) return full("qualifying path or mode");
			const added = m[4] === "A";
			const post = article.test(file);
			if (file !== "AGENTS.md") {
				if (
					(!post && !narrative.test(file)) ||
					(added && (post || !file.startsWith("docs/"))) ||
					/^docs\/(?:wp-|contract-|packaging-contract|ci\.|conventions\.|deployment\.|configuration\.|consumer-install\.)/i.test(
						file,
					)
				)
					return full("qualifying path");
				if (!Array.isArray(inventory)) return full("missing inventory");
				const matches = inventory.filter(
					(p) =>
						p?.path === file &&
						p.blob === m[3] &&
						p.previous === m[2] &&
						p.base === start,
				);
				const [proof] = matches;
				if (
					matches.length !== 1 ||
					proof.fixture !== false ||
					proof.package !== false ||
					proof.starter !== false ||
					proof.policy !== false ||
					proof.generated !== false ||
					proof.visible !== true
				)
					return full("unverified inventory");
			} else if (added) return full("new guidance");
			const contents = (id) => decoder.decode(git("cat-file", "blob", id));
			try {
				if (
					!eligible(file, added ? null : contents(m[2]), contents(m[3]), post)
				)
					return full("non-prose change");
			} catch {
				return full("unreadable content");
			}
			product ||= post;
		}
	}
	return product
		? { ...identity, scope: "product", reason: "demo prose" }
		: { ...identity, scope: "docs", reason: "guidance prose" };
}
