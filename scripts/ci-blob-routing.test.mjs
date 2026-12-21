import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { classifyEntry } from "./lib/ci-path-class.mjs";
import { classifyEntries } from "./lib/ci-scope.mjs";

function runGitBuffer(cwd, args) {
  const env = {
    ...process.env,
    GIT_AUTHOR_NAME: "t",
    GIT_AUTHOR_EMAIL: "t@test",
    GIT_COMMITTER_NAME: "t",
    GIT_COMMITTER_EMAIL: "t@test",
  };
  try {
    return execFileSync("git", ["-C", cwd, ...args], {
      env,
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

function git(cwd, args) {
  return runGitBuffer(cwd, args).toString("utf8").trim();
}

function initRepo(t) {
  const root = mkdtempSync(join(tmpdir(), "ci-blob-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, ["init", "-b", "dev"]);
  mkdirSync(join(root, "docs"), { recursive: true });
  writeFileSync(join(root, "docs", "base.md"), "Base narrative.\n");
  mkdirSync(join(root, "src", "content", "posts"), { recursive: true });
  writeFileSync(
    join(root, "src", "content", "posts", "demo.md"),
    "---\ntitle: Demo\n---\n\nBody line.\n",
  );
  git(root, ["add", "."]);
  git(root, ["commit", "-m", "base"]);
  const oldCommit = git(root, ["rev-parse", "HEAD"]);
  return { root, oldCommit };
}

const ROUTING_TABLE = [
  {
    name: "eligible docs prose edit stays documentation",
    mutate(root) {
      writeFileSync(join(root, "docs", "base.md"), "Edited narrative.\n");
    },
    entries(status = "M") {
      return [{ status, path: "docs/base.md" }];
    },
    expect: "documentation",
  },
  {
    name: "docs link edit escalates to qualifying",
    mutate(root) {
      writeFileSync(
        join(root, "docs", "base.md"),
        "See [x](https://example.com).\n",
      );
    },
    entries() {
      return [{ status: "M", path: "docs/base.md" }];
    },
    expect: "qualifying",
  },
  {
    name: "inert docs addition stays documentation",
    mutate(root) {
      writeFileSync(
        join(root, "docs", "new.md"),
        "Standalone narrative.\n",
      );
    },
    entries() {
      return [{ status: "A", path: "docs/new.md" }];
    },
    expect: "documentation",
  },
  {
    name: "README edit always qualifies (ships in npm)",
    mutate(root) {
      writeFileSync(join(root, "README.md"), "# P\n");
    },
    entries() {
      return [{ status: "A", path: "README.md" }];
    },
    expect: "qualifying",
  },
  {
    name: "routine demo body-only edit",
    mutate(root) {
      writeFileSync(
        join(root, "src", "content", "posts", "demo.md"),
        "---\ntitle: Demo\n---\n\nBody line updated.\n",
      );
    },
    entries() {
      return [{ status: "M", path: "src/content/posts/demo.md" }];
    },
    expect: "routine_product",
  },
  {
    name: "deletion forces qualifying",
    mutate(root) {
      writeFileSync(join(root, "docs", "base.md"), "Edited narrative.\n");
    },
    entries() {
      return [{ status: "D", path: "docs/removed.md" }];
    },
    expect: "qualifying",
  },
];

for (const row of ROUTING_TABLE) {
  test(`blob routing table: ${row.name}`, (t) => {
    const { root, oldCommit } = initRepo(t);
    row.mutate(root);
    git(root, ["add", "."]);
    git(root, ["commit", "-m", row.name]);
    const newCommit = git(root, ["rev-parse", "HEAD"]);
    const gitContext = { cwd: root, oldCommit, newCommit };
    for (const entry of row.entries()) {
      const klass = classifyEntry(entry, gitContext);
      if (klass !== row.expect) {
        assert.fail(`expected ${row.expect} for ${entry.path}, got ${klass}`);
      }
    }
    const scope = classifyEntries(row.entries(), gitContext);
    assert.equal(scope.scopeClass, row.expect);
  });
}
