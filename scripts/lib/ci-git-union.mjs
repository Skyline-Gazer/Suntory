import { execFileSync } from "node:child_process";

function git(cwd, args) {
  return execFileSync("git", ["-C", cwd, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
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
  const buf = execFileSync(
    "git",
    ["-C", cwd, "diff", "--name-status", "-z", "--no-renames", range],
    { encoding: "buffer" },
  );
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
  const parents = git(cwd, ["rev-parse", `${commit}^@`])
    .split(/\s+/)
    .filter(Boolean);
  return parents.map((parent) => `${parent}..${commit}`);
}

export function rangesForPullRequest(cwd, { base, head, merge }) {
  const mergeBase = git(cwd, ["merge-base", base, head]);
  const ranges = [
    `${mergeBase}..${head}`,
    `${base}..${merge ?? head}`,
    ...parentEdges(cwd, merge ?? head),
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
    throw new Error(`target mismatch: checked-out ${head} expected ${targetSha}`);
  }
  git(cwd, ["cat-file", "-e", `${targetSha}^{commit}`]);
  const tree = git(cwd, ["rev-parse", `${targetSha}^{tree}`]);
  return { sha: targetSha, tree };
}
