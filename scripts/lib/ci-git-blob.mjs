import { execFileSync } from "node:child_process";

function git(cwd, args) {
  return execFileSync("git", ["-C", cwd, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

export function resolveComparisonCommits(eventContext) {
  const {
    eventName,
    baseSha,
    headSha,
    beforeSha,
    targetSha,
    cwd,
  } = eventContext;
  if (eventName === "pull_request" && baseSha && headSha) {
    const oldCommit = git(cwd, ["merge-base", baseSha, headSha]);
    return { oldCommit, newCommit: targetSha };
  }
  if (eventName === "push" && beforeSha && !/^0+$/.test(beforeSha)) {
    return { oldCommit: beforeSha, newCommit: targetSha };
  }
  if (targetSha) {
    return { oldCommit: `${targetSha}^`, newCommit: targetSha };
  }
  return { oldCommit: null, newCommit: null };
}

export function treeEntry(cwd, commit, path) {
  if (!commit) return null;
  try {
    const line = git(cwd, ["ls-tree", commit, "--", path]);
    if (!line) return null;
    const match = line.match(/^(\d{6}) (\S+) ([0-9a-f]+)\t(.+)$/);
    if (!match) return null;
    return {
      mode: match[1],
      type: match[2],
      sha: match[3],
      path: match[4],
    };
  } catch {
    return null;
  }
}

export function readBlobUtf8(cwd, sha) {
  const buf = execFileSync("git", ["-C", cwd, "cat-file", "-p", sha], {
    encoding: "buffer",
    maxBuffer: 8 * 1024 * 1024,
  });
  return new TextDecoder("utf-8", { fatal: true }).decode(buf);
}

export function isRegularBlobMode(mode) {
  return mode === "100644";
}
