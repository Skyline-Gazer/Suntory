import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	appendFileSync,
	readFileSync,
	realpathSync,
	statSync,
	writeSync,
} from "node:fs";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { TextDecoder } from "node:util";

const article = /^src\/content\/posts\/(?:[\w-]+\/)*[\w-]+\.md$/;
const repositoryDoc = /^docs\/(?:[\w-]+\/)*[\w-]+\.md$/;
const archivedNarrative =
	/^openspec\/changes\/archive\/[\w-]+\/(?:proposal|design|tasks)\.md$/;
const excludedDoc =
	/^docs\/(?:wp-|contract-|packaging-contract|ci\.|conventions\.|deployment\.|configuration\.|consumer-install\.)/i;
const plain = /^[\p{L}\p{N} ，。、！？；：.]+$/u;
const nonGovernanceExclusions = [
	":(exclude)docs/**",
	":(exclude)openspec/**",
	":(exclude)receipts/**",
	":(exclude).agents/**",
	":(exclude)*.md",
	":(exclude,glob)**/*.md",
];

// Prose semantics need trusted review. Only a descriptive repository
// title may change here without altering the instructions below it.
const title = /^# (?:Suntory )?Repository (?:guidelines|guidance|guide)$/u;
const SHA1 = /^[0-9a-f]{40}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const ZERO_SHA = "0".repeat(40);
const trustedInventoryPath = "scripts/ci-scope.inventory.json";
const trustedPolicyPath = "scripts/ci-scope.mjs";
const inventoryKeys = new Set([
	"path",
	"visible",
	"package",
	"starter",
	"fixture",
	"generated",
	"policy",
]);
const allowedReasons = {
	docs: new Set(["guidance prose"]),
	routine: new Set(["demo prose"]),
	qualifying: new Set([
		"release",
		"incomplete history",
		"nonlinear push",
		"ambiguous history",
		"empty history",
		"unknown root",
		"incomplete comparison",
		"qualifying path or mode",
		"qualifying path",
		"missing inventory",
		"unverified inventory",
		"new guidance",
		"non-prose change",
		"unreadable content",
	]),
};

function validInventoryEntry(entry) {
	if (!entry || typeof entry !== "object" || Array.isArray(entry)) return false;
	const keys = Object.keys(entry);
	return (
		keys.length === inventoryKeys.size &&
		keys.every((key) => inventoryKeys.has(key)) &&
		typeof entry.path === "string" &&
		article.test(entry.path) &&
		entry.visible === true &&
		entry.package === false &&
		entry.starter === false &&
		entry.fixture === false &&
		entry.generated === false &&
		entry.policy === false
	);
}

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

// Narrative files remain inert only when repository code, configuration or
// workflows at the trusted parent revision do not consume their path.
function referencedOutsideGovernance(git, tree, file) {
	try {
		return (
			git(
				"grep",
				"-F",
				"-l",
				"-z",
				"-e",
				file,
				tree,
				"--",
				...nonGovernanceExclusions,
			).length > 0
		);
	} catch (error) {
		if (error.status === 1) return false;
		throw error;
	}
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
	const qualifying = (reason) => ({
		...identity,
		scope: "qualifying",
		reason,
	});
	commit(after);
	if (event === "rc") return qualifying("release");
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
		return qualifying("incomplete history");
	const edges = new Set();
	const edge = (a, b) => edges.add(`${a} ${b}`);
	try {
		commit(start);
		if (event === "push" && text("merge-base", start, end) !== start)
			return qualifying("nonlinear push");
		if (event === "pull_request") {
			const common = text("merge-base", "--all", base, head);
			if (!/^[0-9a-f]{40}$/.test(common))
				return qualifying("ambiguous history");
			edge(common, head);
		}
		edge(start, after);
		const history = text("rev-list", "--parents", `${start}..${end}`);
		if (!history) return qualifying("empty history");
		for (const row of history.split("\n")) {
			const [child, ...parents] = row.split(" ");
			if (!parents.length) return qualifying("unknown root");
			for (const parent of parents) edge(parent, child);
		}
	} catch {
		return qualifying("incomplete comparison");
	}
	let routine = false;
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
		if (!parts) return qualifying("incomplete comparison");
		for (let i = 0; i < parts.length; i += 2) {
			const m =
				/^:(100644|000000) 100644 ([a-f0-9]{40}) ([a-f0-9]{40}) ([MA])$/.exec(
					parts[i],
				);
			const file = parts[i + 1];
			if (!m) return qualifying("qualifying path or mode");
			const added = m[4] === "A";
			const post = article.test(file);
			if (file === "AGENTS.md") {
				if (added) return qualifying("new guidance");
			} else if (post) {
				if (added) return qualifying("qualifying path");
				if (!Array.isArray(inventory)) return qualifying("missing inventory");
				const matches = inventory.filter((entry) => entry?.path === file);
				if (matches.length !== 1 || !validInventoryEntry(matches[0]))
					return qualifying("unverified inventory");
			} else if (repositoryDoc.test(file)) {
				if (excludedDoc.test(file)) return qualifying("qualifying path");
			} else if (archivedNarrative.test(file)) {
				if (added) return qualifying("qualifying path");
			} else {
				return qualifying("qualifying path");
			}
			if (
				(repositoryDoc.test(file) || archivedNarrative.test(file)) &&
				referencedOutsideGovernance(git, a, file)
			)
				return qualifying("qualifying path");
			const contents = (id) => decoder.decode(git("cat-file", "blob", id));
			try {
				if (
					!eligible(file, added ? null : contents(m[2]), contents(m[3]), post)
				)
					return qualifying("non-prose change");
			} catch {
				return qualifying("unreadable content");
			}
			routine ||= post;
		}
	}
	return routine
		? { ...identity, scope: "routine", reason: "demo prose" }
		: { ...identity, scope: "docs", reason: "guidance prose" };
}

function sha256(value) {
	return createHash("sha256").update(value).digest("hex");
}

function gitBytes(repo, ...args) {
	return execFileSync("git", ["--no-replace-objects", ...args], {
		cwd: repo,
		stdio: ["ignore", "pipe", "pipe"],
	});
}

function gitText(repo, ...args) {
	return gitBytes(repo, ...args)
		.toString("utf8")
		.trim();
}

function realDirectory(path) {
	const real = realpathSync(path);
	if (!statSync(real).isDirectory()) throw Error("invalid directory");
	return real;
}

function realFile(path) {
	const real = realpathSync(path);
	if (!statSync(real).isFile()) throw Error("invalid file");
	return real;
}

function trustedBlob(repo, commit, path) {
	const raw = gitBytes(repo, "ls-tree", "-z", commit, "--", path);
	if (!raw.length) return null;
	const parts = raw.toString("utf8").split("\0");
	if (parts.pop() !== "" || parts.length !== 1)
		throw Error("invalid trusted tree");
	const match = /^100644 blob ([0-9a-f]{40})\t(.+)$/.exec(parts[0]);
	if (!match || match[2] !== path) throw Error("invalid trusted blob");
	return match[1];
}

function trustedInventory(repo, root, base, expectedSha) {
	const hasDigest = expectedSha !== undefined && expectedSha !== null;
	let blob;
	try {
		blob = trustedBlob(repo, base, trustedInventoryPath);
	} catch {
		return [];
	}
	if (!blob) return hasDigest ? [] : undefined;
	if (!hasDigest) return [];
	let file;
	try {
		file = realFile(join(root, trustedInventoryPath));
	} catch {
		return [];
	}
	const stored = gitBytes(repo, "cat-file", "blob", blob);
	const local = readFileSync(file);
	if (
		!stored.equals(local) ||
		sha256(stored) !== expectedSha ||
		sha256(local) !== expectedSha
	)
		return [];
	let entries;
	try {
		const text = new TextDecoder("utf-8", {
			fatal: true,
			ignoreBOM: true,
		}).decode(local);
		entries = JSON.parse(text);
	} catch {
		return [];
	}
	if (!Array.isArray(entries)) return [];
	const seen = new Set();
	for (const entry of entries) {
		if (!validInventoryEntry(entry) || seen.has(entry.path)) return [];
		seen.add(entry.path);
	}
	return entries;
}

function actionsIdentity(env) {
	const name = env.GITHUB_EVENT_NAME;
	const sha = env.GITHUB_SHA;
	if (!SHA1.test(sha ?? "")) throw Error("unverified target");
	if (name === "workflow_dispatch") {
		if (!SHA1.test(env.TARGET_SHA ?? "")) throw Error("unverified target");
		return { event: "rc", after: env.TARGET_SHA, dispatchRef: sha };
	}
	if (env.TARGET_SHA) throw Error("target forbidden");
	if (name !== "pull_request" && name !== "push") throw Error("unknown event");
	if (!env.GITHUB_EVENT_PATH) throw Error("missing event");
	let payload;
	try {
		payload = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
	} catch {
		throw Error("unreadable event");
	}
	if (name === "pull_request") {
		const base = payload?.pull_request?.base?.sha;
		const head = payload?.pull_request?.head?.sha;
		if (!SHA1.test(base ?? "") || !SHA1.test(head ?? ""))
			throw Error("invalid pull request identity");
		return { event: "pull_request", base, head, after: sha };
	}
	const before = payload?.before;
	const after = payload?.after;
	if (!SHA1.test(before ?? "") || !SHA1.test(after ?? "") || after !== sha)
		throw Error("invalid push identity");
	return { event: "push", before, after };
}

function scopeForActions({
	repo,
	trustedRoot,
	trustedBase,
	policySha256,
	inventorySha256,
	env,
}) {
	if (!SHA1.test(trustedBase ?? "")) throw Error("invalid trusted base");
	if (!SHA256.test(policySha256 ?? "")) throw Error("invalid policy digest");
	if (
		inventorySha256 !== undefined &&
		inventorySha256 !== null &&
		!SHA256.test(inventorySha256)
	)
		throw Error("invalid inventory digest");
	const repoReal = realDirectory(repo);
	const top = realDirectory(gitText(repoReal, "rev-parse", "--show-toplevel"));
	if (top !== repoReal) throw Error("invalid repository");
	const trustedReal = realDirectory(trustedRoot);
	if (
		trustedReal === repoReal ||
		trustedReal.startsWith(`${repoReal}${sep}`) ||
		repoReal.startsWith(`${trustedReal}${sep}`)
	)
		throw Error("untrusted policy location");
	if (
		realDirectory(gitText(trustedReal, "rev-parse", "--show-toplevel")) !==
			trustedReal ||
		gitText(trustedReal, "rev-parse", "HEAD") !== trustedBase
	)
		throw Error("unverified trusted checkout");
	const identity = actionsIdentity(env);
	if (identity.event === "pull_request" && trustedBase !== identity.base)
		throw Error("unverified trusted base");
	if (
		identity.event === "push" &&
		identity.before !== ZERO_SHA &&
		trustedBase !== identity.before
	)
		throw Error("unverified trusted base");
	if (identity.event === "rc" && trustedBase !== identity.dispatchRef)
		throw Error("unverified trusted base");
	if (
		identity.event === "rc" &&
		(() => {
			try {
				gitBytes(
					trustedReal,
					"merge-base",
					"--is-ancestor",
					identity.after,
					identity.dispatchRef,
				);
				return false;
			} catch {
				return true;
			}
		})()
	)
		throw Error("unintegrated release target");
	const policyPath = realFile(join(trustedReal, trustedPolicyPath));
	const selfPath = realFile(fileURLToPath(import.meta.url));
	if (selfPath !== policyPath) throw Error("untrusted policy executable");
	const policyBlob = trustedBlob(trustedReal, trustedBase, trustedPolicyPath);
	if (!policyBlob) throw Error("missing trusted policy");
	const storedPolicy = gitBytes(trustedReal, "cat-file", "blob", policyBlob);
	const localPolicy = readFileSync(policyPath);
	if (
		!storedPolicy.equals(localPolicy) ||
		sha256(storedPolicy) !== policySha256 ||
		sha256(localPolicy) !== policySha256
	)
		throw Error("unverified policy");
	if (gitText(repoReal, "cat-file", "-t", identity.after) !== "commit")
		throw Error("unverified target");
	if (gitText(repoReal, "rev-parse", "HEAD") !== identity.after)
		throw Error("unverified target");
	const inventory = trustedInventory(
		trustedReal,
		trustedReal,
		trustedBase,
		inventorySha256,
	);
	const result = classify({
		cwd: repoReal,
		event: identity.event,
		before: identity.before,
		after: identity.after,
		base: identity.base,
		head: identity.head,
		inventory,
	});
	if (
		!["pull_request", "push", "rc"].includes(result.event) ||
		result.revision !== identity.after ||
		!allowedReasons[result.scope]?.has(result.reason)
	)
		throw Error("invalid scope output");
	return result;
}

function parseArgs(argv) {
	const flags = new Set([
		"--repo",
		"--trusted-root",
		"--trusted-base",
		"--policy-sha256",
		"--inventory-sha256",
	]);
	const values = {};
	for (let i = 0; i < argv.length; i++) {
		const flag = argv[i];
		if (!flags.has(flag) || Object.hasOwn(values, flag))
			throw Error("invalid argument");
		const value = argv[++i];
		if (!value || value.startsWith("--")) throw Error("invalid argument");
		values[flag] = value;
	}
	for (const flag of [
		"--repo",
		"--trusted-root",
		"--trusted-base",
		"--policy-sha256",
	]) {
		if (!values[flag]) throw Error("missing argument");
	}
	if (!SHA1.test(values["--trusted-base"])) throw Error("invalid trusted base");
	if (!SHA256.test(values["--policy-sha256"]))
		throw Error("invalid policy digest");
	const inventorySha256 = values["--inventory-sha256"];
	if (inventorySha256 !== undefined && !SHA256.test(inventorySha256))
		throw Error("invalid inventory digest");
	return {
		repo: resolve(values["--repo"]),
		trustedRoot: resolve(values["--trusted-root"]),
		trustedBase: values["--trusted-base"],
		policySha256: values["--policy-sha256"],
		inventorySha256,
	};
}

function outputFor(result) {
	if (
		!result ||
		!["pull_request", "push", "rc"].includes(result.event) ||
		!SHA1.test(result.revision ?? "") ||
		!allowedReasons[result.scope]?.has(result.reason)
	)
		throw Error("invalid scope output");
	return `scope=${result.scope}\nreason=${result.reason}\n`;
}

const invoked = process.argv[1] ? realpathSync(process.argv[1]) : null;
if (invoked === realpathSync(fileURLToPath(import.meta.url))) {
	try {
		const args = parseArgs(process.argv.slice(2));
		const text = outputFor(scopeForActions({ ...args, env: process.env }));
		if (process.env.GITHUB_OUTPUT) {
			appendFileSync(process.env.GITHUB_OUTPUT, text);
		} else {
			writeSync(1, text);
		}
	} catch (error) {
		console.error(`ci-scope: ${error.message}`);
		process.exitCode = 1;
	}
}
