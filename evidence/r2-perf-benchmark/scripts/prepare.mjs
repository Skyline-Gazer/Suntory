#!/usr/bin/env node
// Materialise the four benchmark targets under evidence/r2-perf-benchmark/scratch/targets.
//
// Nothing outside evidence/r2-perf-benchmark/** is written: each target is an isolated
// copy or scaffold. Dependency installation happens once per target (not measured).
//
// Usage:
//   node prepare.mjs init                    # create targets + install deps
//   node prepare.mjs content --scale 300     # replace each target's post corpus
//   node prepare.mjs clean --target hugo     # remove a target's build artefacts
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { ROOT, SCRATCH, ensureDir, rmrf, sha256File, writeJson } from "./lib.mjs";
import { slugFor } from "../corpus/generate.mjs";

export const C1_TARBALL_SHA256 = "6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2";
export const C1_SOURCE_REF = "921d3ec18709e9ecc53c74bd5ee7469ee08a3baa";

export const TARGETS = {
  firefly: {
    label: "Firefly (Suntory dev@f3f1c085)",
    dir: () => path.join(SCRATCH, "targets", "firefly"),
    build: ["pnpm", ["build"]],
    dist: "dist",
    content: "src/content/posts",
    coldPaths: ["dist", ".astro", "node_modules/.vite", "node_modules/.cache"],
  },
  hugo: {
    label: "Hugo 0.140.2 (minimal hand-written layout)",
    dir: () => path.join(SCRATCH, "targets", "hugo"),
    build: [process.env.HUGO_BIN ?? path.resolve(ROOT, "../../..", "tools", "hugo"), ["--minify"]],
    dist: "public",
    content: "content/posts",
    coldPaths: ["public", "resources/_gen", ".hugo_build.lock"],
  },
  "astro-minimal": {
    label: "Astro Minimal (hand-written minimal blog)",
    dir: () => path.join(SCRATCH, "targets", "astro-minimal"),
    build: ["./node_modules/.bin/astro", ["build"]],
    dist: "dist",
    content: "src/content/posts",
    coldPaths: ["dist", ".astro", "node_modules/.vite", "node_modules/.cache"],
  },
  "c1-poc5": {
    label: "Immutable C1 (suntory-theme 0.0.0-poc.5)",
    dir: () => path.join(SCRATCH, "targets", "c1-poc5"),
    build: ["./node_modules/.bin/astro", ["build"]],
    dist: "dist",
    content: "content/posts",
    coldPaths: ["dist", ".astro", "node_modules/.vite", "node_modules/.cache"],
  },
};

function sh(cmd, args, cwd) {
  execFileSync(cmd, args, { cwd, stdio: "inherit", env: { ...process.env, CI: "1" } });
}

function copyFixture(name, dest) {
  const src = path.join(ROOT, "fixtures", name);
  ensureDir(dest);
  fs.cpSync(src, dest, { recursive: true });
}

function initHugo(dir) {
  rmrf(dir);
  copyFixture("hugo-site", dir);
  ensureDir(path.join(dir, "content", "posts"));
}

function initAstroMinimal(dir) {
  rmrf(dir);
  copyFixture("astro-minimal", dir);
  ensureDir(path.join(dir, "src", "content", "posts"));
  console.log("[prepare] npm install astro-minimal");
  sh("npm", ["install", "--no-audit", "--no-fund"], dir);
}

function initC1(dir) {
  rmrf(dir);
  copyFixture("c1-consumer", dir);
  ensureDir(path.join(dir, "content", "posts"));
  // Extract the immutable poc.5 tarball from the frozen candidate branch.
  const tarball = path.join(dir, "suntory-theme-0.0.0-poc.5.tgz");
  const buf = execFileSync(
    "git",
    ["show", `${C1_SOURCE_REF}:poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.5.tgz`],
    { cwd: path.resolve(ROOT, "../.."), maxBuffer: 64 * 1024 * 1024 },
  );
  fs.writeFileSync(tarball, buf);
  const actual = sha256File(tarball);
  if (actual !== C1_TARBALL_SHA256) {
    throw new Error(`poc.5 tarball sha256 mismatch: ${actual} != ${C1_TARBALL_SHA256}`);
  }
  const pkg = {
    name: "c1-benchmark-consumer",
    private: true,
    type: "module",
    scripts: { build: "astro build" },
    dependencies: { astro: "7.4.13", "suntory-theme": "file:./suntory-theme-0.0.0-poc.5.tgz" },
  };
  fs.writeFileSync(path.join(dir, "package.json"), `${JSON.stringify(pkg, null, 2)}\n`);
  writeC1Config(dir);
  console.log("[prepare] npm install c1-poc5");
  sh("npm", ["install", "--no-audit", "--no-fund"], dir);
}

function writeC1Config(dir) {
  const tags = [
    "ai",
    "poc",
    "cjk",
    "ja-only",
    "performance",
    "astro",
    "hugo",
    "benchmark",
    "markdown",
    "design",
    "engineering",
    "research",
  ];
  const lines = [
    "site:",
    "  title: Synthetic Benchmark Baseline",
    "  description: Synthetic benchmark corpus for the Suntory Round 2 performance baseline",
    "  timeZone: UTC",
    "locales:",
    "  default: en",
    "  supported: [en]",
    "content:",
    "  root: content",
    "  posts: content/posts",
    "  pages: content/pages",
    "archive:",
    "  pageSize: 10",
    "feeds:",
    "  limit: 20",
    "taxonomies:",
    "  tags:",
  ];
  for (const tag of tags) {
    lines.push(`    ${tag}:`);
    lines.push(`      label: { en: "${tag}" }`);
    lines.push(`      slug: { en: "${tag}" }`);
  }
  fs.writeFileSync(path.join(dir, "suntory.config.yaml"), `${lines.join("\n")}\n`);
}

function initFireflyCopy(dir) {
  rmrf(dir);
  ensureDir(dir);
  const repo = path.resolve(ROOT, "../..");
  const tarFile = path.join(SCRATCH, "firefly-src.tar");
  ensureDir(SCRATCH);
  execFileSync(
    "tar",
    [
      "-cf",
      tarFile,
      "--exclude=./node_modules",
      "--exclude=./.git",
      "--exclude=./dist",
      "--exclude=./.astro",
      "--exclude=./evidence",
      "--exclude=./scratch",
      "--exclude=./.multica",
      ".",
    ],
    { cwd: repo, stdio: "inherit" },
  );
  execFileSync("tar", ["-xf", tarFile, "-C", dir], { stdio: "inherit" });
  rmrf(tarFile);
  console.log("[prepare] pnpm install firefly");
  sh("pnpm", ["install", "--frozen-lockfile", "--prefer-offline"], dir);
}

function writeContent(target, scale) {
  const t = TARGETS[target];
  const dir = t.dir();
  const dest = path.join(dir, t.content);
  rmrf(dest);
  ensureDir(dest);
  const corpus = path.join(ROOT, "corpus", `scale-${scale}`, corpusKind(target));
  if (!fs.existsSync(corpus)) {
    throw new Error(`corpus missing for ${target} scale=${scale}: ${corpus}`);
  }
  for (const file of fs.readdirSync(corpus)) {
    if (file.endsWith(".md")) fs.copyFileSync(path.join(corpus, file), path.join(dest, file));
  }
  return { target, scale, dest, files: fs.readdirSync(dest).length };
}

export function corpusKind(target) {
  return { firefly: "firefly", hugo: "hugo", "astro-minimal": "astro", "c1-poc5": "c1" }[target];
}

function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const get = (flag) => {
    const i = rest.indexOf(flag);
    return i === -1 ? undefined : rest[i + 1];
  };
  ensureDir(SCRATCH);
  if (cmd === "init") {
    initFireflyCopy(TARGETS.firefly.dir());
    initHugo(TARGETS.hugo.dir());
    initAstroMinimal(TARGETS["astro-minimal"].dir());
    initC1(TARGETS["c1-poc5"].dir());
    const manifest = {
      created_at_utc: new Date().toISOString(),
      targets: Object.fromEntries(
        Object.entries(TARGETS).map(([k, v]) => [
          k,
          {
            label: v.label,
            build: k === "hugo" ? "hugo --minify (HUGO_BIN)" : `${v.build[0]} ${v.build[1].join(" ")}`,
            dist: v.dist,
            content: v.content,
            dir: path.relative(ROOT, v.dir()),
          },
        ]),
      ),
      c1_tarball_sha256: C1_TARBALL_SHA256,
      c1_source_ref: C1_SOURCE_REF,
    };
    writeJson(path.join(ROOT, "machine", "targets.json"), manifest);
    console.log("[prepare] init complete");
    return;
  }
  if (cmd === "content") {
    const scale = Number(get("--scale") ?? 300);
    const result = [];
    for (const target of Object.keys(TARGETS)) result.push(writeContent(target, scale));
    writeJson(path.join(ROOT, "machine", `content-scale-${scale}.json`), { scale, targets: result, at: new Date().toISOString() });
    console.log(`[prepare] content scale=${scale} written for ${result.length} targets`);
    return;
  }
  if (cmd === "clean") {
    const target = get("--target");
    const t = TARGETS[target];
    if (!t) throw new Error(`unknown target ${target}`);
    const dir = t.dir();
    for (const rel of t.coldPaths) rmrf(path.join(dir, rel));
    console.log(`[prepare] clean ${target}`);
    return;
  }
  if (cmd === "restore") {
    // no-op: targets are isolated copies; nothing outside evidence is mutated.
    console.log("[prepare] nothing to restore (targets are isolated copies)");
    return;
  }
  console.error("usage: prepare.mjs init|content --scale N|clean --target T");
  process.exit(2);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
