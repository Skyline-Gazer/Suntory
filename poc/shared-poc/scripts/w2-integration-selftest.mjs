#!/usr/bin/env node
/**
 * W2 Candidate Integration Self-Test (B2-W2-CANDIDATE-INTEGRATE).
 * Verifies:
 *  - G-P11-40 (files whitelist, README.md, zero lifecycle scripts)
 *  - SEC-R11-12 (no publishConfig, private: true)
 *  - index.js hook wiring (RH-33 Vite guard, index-export routes, isProd,
 *    leaf-bundle attachment validation & publication, opt-in Pagefind zero-burden)
 *  - data.js assertFeedIdentitiesUnique fail-closed wiring
 *  - poc.5 / poc.6 byte-identical preservation & poc.7 / poc.8 tarball invariants
 *  - build-qpkg-poc7.sh dirty-tree negative test (exit 2)
 *  - build-qpkg-poc8.sh undeclared-overlay negative test (exit 2)
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import { registerHooks } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pocRoot = path.resolve(here, "..");
const themeDir = path.join(pocRoot, "theme");
const c2Dir = path.join(pocRoot, "c2/overrides");
const artifactsDir = path.join(pocRoot, "artifacts");

const results = [];
let failed = 0;

async function check(name, fn) {
  try {
    const detail = (await fn()) ?? "ok";
    results.push({ name, status: "PASS", detail });
    console.log(`PASS ${name} ${detail}`);
  } catch (err) {
    failed += 1;
    const detail = err?.message ?? String(err);
    results.push({ name, status: "FAIL", detail });
    console.error(`FAIL ${name} ${detail}`);
  }
}

function sha256File(filePath) {
  return createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function makeTempSite(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `suntory-w2-${prefix}-`));
  fs.mkdirSync(path.join(dir, "content/posts"), { recursive: true });
  fs.mkdirSync(path.join(dir, "content/pages"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "suntory.config.yaml"),
    [
      'site:',
      '  title: "W2 Test"',
      '  description: "W2 Integration Test"',
      '  timeZone: "UTC"',
      'locales:',
      '  default: "en"',
      '  supported: ["en", "ja"]',
      'content:',
      '  root: "content"',
      '  posts: "content/posts"',
      '  pages: "content/pages"',
      'taxonomies:',
      '  tags:',
      '    ai:',
      '      label: { en: "AI", ja: "AI" }',
      '      slug: { en: "ai", ja: "ai" }',
      'build:',
      '  instant: "2026-01-01T00:00:00Z"',
      "",
    ].join("\n"),
    "utf8",
  );
  return dir;
}

// --- 1. Packaging contract (G-P11-40 & SEC-R11-12) --------------------------
await check("G-P11-40-SEC-R11-12-theme-package-json", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(themeDir, "package.json"), "utf8"));
  assert.equal(pkg.version, "0.0.0-poc.7");
  assert.equal(pkg.private, true);
  assert.equal("publishConfig" in pkg, false, "publishConfig must be absent");
  const lifecycle = Object.keys(pkg.scripts ?? {}).filter((k) =>
    ["preinstall", "install", "postinstall", "prepare", "prepack", "postpack"].includes(k),
  );
  assert.deepEqual(lifecycle, []);
  assert.ok(Array.isArray(pkg.files) && pkg.files.includes("README.md"));
  const readmeStat = fs.statSync(path.join(themeDir, "README.md"));
  assert.ok(readmeStat.size > 0, "theme/README.md must be non-empty");
  assert.ok(pkg.exports["./attachments"], "missing ./attachments export");
  assert.ok(pkg.exports["./search-pagefind"], "missing ./search-pagefind export");
  assert.ok(pkg.exports["./server-boundary"], "missing ./server-boundary export");
  return "poc.7 manifest compliant";
});

await check("G-P11-40-SEC-R11-12-c2-override-package-json", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(c2Dir, "package.json"), "utf8"));
  assert.equal(pkg.version, "0.0.0-poc.8");
  assert.equal(pkg.private, true);
  assert.equal("publishConfig" in pkg, false, "publishConfig must be absent in C2 overlay");
  const lifecycle = Object.keys(pkg.scripts ?? {}).filter((k) =>
    ["preinstall", "install", "postinstall", "prepare", "prepack", "postpack"].includes(k),
  );
  assert.deepEqual(lifecycle, [], "C2 overlay must have zero lifecycle scripts");
  return "poc.8 overlay manifest compliant";
});

// --- 2. index.js hook wiring ------------------------------------------------
const { default: suntoryTheme } = await import(pathToFileURL(path.join(themeDir, "index.js")).href);

await check("W2-index-options-validation", () => {
  assert.throws(() => suntoryTheme({ unknownOpt: "SECRET" }), (e) => e.code === "CONFIG_UNKNOWN_KEY" && !e.message.includes("SECRET"));
  assert.throws(() => suntoryTheme({ attachments: "bad" }), (e) => e.code === "CONFIG_TYPE");
  assert.throws(() => suntoryTheme({ pagefind: 123 }), (e) => e.code === "CONFIG_TYPE");
  assert.throws(() => suntoryTheme({ pagefind: { enabled: "false" } }), (e) => e.code === "CONFIG_TYPE");
  return "unknown/invalid options fail closed";
});

await check("W2-index-attachments-validate-and-publish-hook", async () => {
  const site = makeTempSite("attach-ok");
  const outDir = path.join(site, "dist");
  fs.mkdirSync(outDir, { recursive: true });
  try {
    // Eligible leaf bundle
    const pubBundle = path.join(site, "content/posts/hero-post");
    fs.mkdirSync(pubBundle, { recursive: true });
    fs.writeFileSync(
      path.join(pubBundle, "index.md"),
      '---\ntitle: "Hero"\nid: "hero-post"\npublished: "2025-01-01"\ntags: ["ai"]\n---\nBody\n',
    );
    fs.writeFileSync(path.join(pubBundle, "photo.png"), "PNG_OK_BYTES");

    // Private leaf bundle (must copy 0 bytes)
    const privBundle = path.join(site, "content/posts/secret-post");
    fs.mkdirSync(privBundle, { recursive: true });
    fs.writeFileSync(
      path.join(privBundle, "index.md"),
      '---\ntitle: "Secret"\nid: "secret-post"\npublished: "2025-01-01"\nprivate: true\n---\nSecret\n',
    );
    fs.writeFileSync(path.join(privBundle, "leak.png"), "SECRET_BYTES");

    const logs = [];
    const routes = [];
    const vitePlugins = [];
    const integration = suntoryTheme();
    integration.hooks["astro:config:setup"]({
      config: { site: "https://w2.example.test/", base: "/", root: pathToFileURL(`${site}/`) },
      command: "build",
      injectRoute: (r) => routes.push(r.pattern),
      updateConfig: (cfg) => vitePlugins.push(...(cfg.vite?.plugins ?? [])),
      logger: { info: (m) => logs.push(m), warn: (m) => logs.push(m) },
    });

    assert.ok(logs.some((m) => m.includes("0.0.0-poc.7")), `expected 0.0.0-poc.7 in logs: ${logs.join("; ")}`);
    assert.ok(routes.includes("/index-export.json"));
    assert.ok(routes.includes("/[locale]/index-export.json"));
    assert.ok(vitePlugins.some((p) => p.name === "suntory-theme:server-only-config"));

    await integration.hooks["astro:build:done"]({
      dir: pathToFileURL(`${outDir}/`),
      logger: { info: (m) => logs.push(m), warn: (m) => logs.push(m) },
    });

    assert.equal(fs.readFileSync(path.join(outDir, "posts/hero-post/photo.png"), "utf8"), "PNG_OK_BYTES");
    assert.equal(fs.existsSync(path.join(outDir, "posts/secret-post/leak.png")), false, "private bundle leaked");
    assert.equal(fs.existsSync(path.join(outDir, "_pagefind")), false, "disabled pagefind must leave zero footprint");
    return "eligible published, private 0B, disabled pagefind 0 footprint";
  } finally {
    fs.rmSync(site, { recursive: true, force: true });
  }
});

await check("W2-index-attachments-traversal-fails-closed-at-setup", () => {
  const site = makeTempSite("attach-escape");
  try {
    const bundle = path.join(site, "content/posts/escape-post");
    fs.mkdirSync(bundle, { recursive: true });
    fs.writeFileSync(
      path.join(bundle, "index.md"),
      '---\ntitle: "Escape"\nid: "escape-post"\npublished: "2025-01-01"\nattachments:\n  - "../outside.png"\n---\nBody\n',
    );
    const integration = suntoryTheme();
    assert.throws(
      () =>
        integration.hooks["astro:config:setup"]({
          config: { site: "https://w2.example.test/", base: "/", root: pathToFileURL(`${site}/`) },
          command: "build",
          injectRoute() {},
          updateConfig() {},
          logger: { info() {}, warn() {} },
        }),
      (err) => err.code === "ATTACHMENT_TRAVERSAL" || err.code === "ATTACHMENT_ESCAPE",
    );
    return "traversal attachment rejected at astro:config:setup";
  } finally {
    fs.rmSync(site, { recursive: true, force: true });
  }
});

await check("W2-index-attachments-non-array-fails-closed", () => {
  const site = makeTempSite("attach-nonarray");
  try {
    const bundle = path.join(site, "content/posts/bad-attach");
    fs.mkdirSync(bundle, { recursive: true });
    fs.writeFileSync(
      path.join(bundle, "index.md"),
      '---\ntitle: "BadAttach"\nid: "bad-attach"\npublished: "2025-01-01"\nattachments: "photo.png"\n---\nBody\n',
    );
    fs.writeFileSync(path.join(bundle, "photo.png"), "BYTES");
    const integration = suntoryTheme();
    assert.throws(
      () =>
        integration.hooks["astro:config:setup"]({
          config: { site: "https://w2.example.test/", base: "/", root: pathToFileURL(`${site}/`) },
          command: "build",
          injectRoute() {},
          updateConfig() {},
          logger: { info() {}, warn() {} },
        }),
      (err) => err.code === "ATTACHMENT_REFERENCES",
    );
    return "non-array frontmatter attachments rejected with ATTACHMENT_REFERENCES";
  } finally {
    fs.rmSync(site, { recursive: true, force: true });
  }
});

await check("W2-collections-postSchema-accepts-attachments-and-views-emit-pagefind-ignore", async () => {
  const collectionsSrc = fs.readFileSync(path.join(themeDir, "src/collections.js"), "utf8");
  assert.match(collectionsSrc, /attachments\s*:\s*z\.array\(z\.string\(\)\)\.optional\(\)/, "postSchema must allow optional string[] attachments");
  const baseAstro = fs.readFileSync(path.join(themeDir, "src/views/Base.astro"), "utf8");
  const postAstro = fs.readFileSync(path.join(themeDir, "src/views/Post.astro"), "utf8");
  const pageAstro = fs.readFileSync(path.join(themeDir, "src/views/Page.astro"), "utf8");
  assert.match(baseAstro, /data-pagefind-ignore/, "Base.astro must support data-pagefind-ignore on <body>");
  assert.match(postAstro, /pagefindIgnore=\{publication\.search !== true\}/, "Post.astro must pass pagefindIgnore for search-ineligible posts");
  assert.match(pageAstro, /pagefindIgnore=\{entry\.data\.noindex === true\}/, "Page.astro must pass pagefindIgnore for noindex pages");

  const { assertContentTree } = await import(pathToFileURL(path.join(themeDir, "src/content-tree.js")).href);
  const site = makeTempSite("reserved-index-export");
  try {
    fs.writeFileSync(
      path.join(site, "content/pages/ie.md"),
      '---\ntitle: "IE"\nslug: "index-export.json"\n---\nBody\n',
    );
    assert.throws(
      () =>
        assertContentTree({
          root: site,
          config: {
            root: site,
            site: { timeZone: "UTC" },
            locales: { default: "en", supported: ["en"] },
            content: { root: "content", posts: "content/posts", pages: "content/pages" },
            taxonomies: { tags: {} },
            build: { instant: "2026-01-01T00:00:00Z" },
            isProd: true,
          },
        }),
      /CONTENT_RESERVED_SLUG/,
    );
  } finally {
    fs.rmSync(site, { recursive: true, force: true });
  }
  return "postSchema attachments, data-pagefind-ignore views, and index-export.json reserved slug verified";
});

await check("W2-index-pagefind-opt-in-fails-closed-when-undeclared", async () => {
  const site = makeTempSite("pagefind-optin");
  const outDir = path.join(site, "dist");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(site, "package.json"), JSON.stringify({ name: "tmp-consumer", private: true }));
  fs.writeFileSync(
    path.join(site, "content/posts/hello.md"),
    '---\ntitle: "Hello"\nid: "hello"\npublished: "2025-01-01"\n---\nHello\n',
  );
  try {
    const integration = suntoryTheme({ pagefind: true });
    integration.hooks["astro:config:setup"]({
      config: { site: "https://w2.example.test/", base: "/", root: pathToFileURL(`${site}/`) },
      command: "build",
      injectRoute() {},
      updateConfig() {},
      logger: { info() {}, warn() {} },
    });
    await assert.rejects(
      () =>
        integration.hooks["astro:build:done"]({
          dir: pathToFileURL(`${outDir}/`),
          logger: { info() {}, warn() {} },
        }),
      (err) => err.name === "PagefindHookError" && err.code === "PAGEFIND_MISSING",
    );
    return "opt-in pagefind invokes runPagefind and fails closed without undeclared dependency";
  } finally {
    fs.rmSync(site, { recursive: true, force: true });
  }
});

// --- 3. data.js assertFeedIdentitiesUnique wiring ---------------------------
await check("W2-data-assertFeedIdentitiesUnique-fail-closed", async () => {
  globalThis.__W2_TEST_POSTS__ = [
    {
      id: "missing-id::missing-id",
      body: "No id",
      data: { title: "NoId", published: "2025-01-01", draft: false, private: false, unlisted: false, noindex: false },
    },
  ];
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "astro:content") return { url: "virtual:w2-astro-content", shortCircuit: true };
      return nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      if (url === "virtual:w2-astro-content") {
        return {
          format: "module",
          source: `export async function getCollection() { return globalThis.__W2_TEST_POSTS__; }`,
          shortCircuit: true,
        };
      }
      return nextLoad(url, context);
    },
  });
  const { loadPosts } = await import(pathToFileURL(path.join(themeDir, "src/data.js")).href);
  const cfg = {
    locales: { default: "en", supported: ["en"] },
    site: { timeZone: "UTC" },
    buildInstant: "2026-01-01T00:00:00Z",
    isProd: true,
    preview: { private: false },
  };
  await assert.rejects(() => loadPosts(cfg), /FEED_DECLARED_ID_MISSING/);

  globalThis.__W2_TEST_POSTS__ = [
    {
      id: "ok::ok",
      body: "Has id",
      data: { title: "Ok", id: "ok-1", published: "2025-01-01", draft: false, private: false, unlisted: false, noindex: false },
    },
  ];
  const loaded = await loadPosts(cfg);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].identity.feedId, "urn:post:ok-1:en");
  return "loadPosts enforces assertFeedIdentitiesUnique";
});

// --- 4. Tarball invariants (poc.5/poc.6 preserved, poc.7/poc.8 verified) ----
const poc7Tgz = path.join(artifactsDir, "suntory-theme-0.0.0-poc.7.tgz");
const poc8Tgz = path.join(artifactsDir, "suntory-theme-0.0.0-poc.8.tgz");
if (fs.existsSync(poc7Tgz) && fs.existsSync(poc8Tgz)) {
  await check("W2-preserve-poc5-poc6-byte-identical", () => {
    const poc5 = sha256File(path.join(artifactsDir, "suntory-theme-0.0.0-poc.5.tgz"));
    const poc6 = sha256File(path.join(artifactsDir, "suntory-theme-0.0.0-poc.6.tgz"));
    assert.ok(poc5.startsWith("6d45afad"), `poc.5 digest drifted: ${poc5}`);
    assert.ok(poc6.startsWith("8ad22bc6"), `poc.6 digest drifted: ${poc6}`);
    return `poc.5=${poc5.slice(0, 12)} poc.6=${poc6.slice(0, 12)}`;
  });

  await check("W2-tarballs-match-G-P11-40-and-overlay-diff", () => {
    const list7 = execFileSync("tar", ["-tzf", poc7Tgz], { encoding: "utf8" }).trim().split("\n").sort();
    const list8 = execFileSync("tar", ["-tzf", poc8Tgz], { encoding: "utf8" }).trim().split("\n").sort();
    assert.deepEqual(list7, list8, "poc.7 and poc.8 packed file lists must match 1:1");
    assert.ok(list7.includes("package/README.md"), "package/README.md missing from poc.7.tgz");

    const diffTsv = fs.readFileSync(path.join(artifactsDir, "overlay-diff-poc8.tsv"), "utf8").trim().split("\n").slice(1);
    const changed = diffTsv
      .map((line) => line.split("\t"))
      .filter((cols) => cols[3] === "CHANGED")
      .map((cols) => cols[0])
      .sort();
    assert.deepEqual(changed, ["package.json", "src/config.d.ts", "src/config.js", "src/respond.js"]);
    return `${list7.length} packed entries; 4 declared overlay diffs`;
  });
}

// --- 5. Negative tests on build-qpkg-poc7.sh and build-qpkg-poc8.sh ---------
await check("W2-negative-dirty-theme-and-undeclared-overlay-exit-2", () => {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "suntory-w2-neg-"));
  try {
    const fakeRepo = path.join(scratch, "repo");
    const fakePoc = path.join(fakeRepo, "poc/shared-poc");
    fs.mkdirSync(fakePoc, { recursive: true });
    fs.cpSync(themeDir, path.join(fakePoc, "theme"), { recursive: true });
    fs.cpSync(path.join(pocRoot, "c2"), path.join(fakePoc, "c2"), { recursive: true });
    fs.mkdirSync(path.join(fakePoc, "scripts"), { recursive: true });
    fs.copyFileSync(path.join(here, "build-qpkg-poc7.sh"), path.join(fakePoc, "scripts/build-qpkg-poc7.sh"));
    fs.copyFileSync(path.join(here, "build-qpkg-poc8.sh"), path.join(fakePoc, "scripts/build-qpkg-poc8.sh"));

    execFileSync("git", ["init", "-q"], { cwd: fakeRepo });
    execFileSync("git", ["config", "user.email", "test@example.com"], { cwd: fakeRepo });
    execFileSync("git", ["config", "user.name", "Test"], { cwd: fakeRepo });
    execFileSync("git", ["add", "."], { cwd: fakeRepo });
    execFileSync("git", ["commit", "-q", "-m", "init"], { cwd: fakeRepo });

    // Negative 1: dirty theme tree must fail build-qpkg-poc7.sh with exit 2
    fs.writeFileSync(path.join(fakePoc, "theme/README.md"), "dirty\n");
    const dirtyRes = spawnSync("bash", [path.join(fakePoc, "scripts/build-qpkg-poc7.sh")], {
      cwd: fakeRepo,
      encoding: "utf8",
    });
    assert.equal(dirtyRes.status, 2, `expected exit 2 on dirty theme, got ${dirtyRes.status}: ${dirtyRes.stderr}`);
    execFileSync("git", ["checkout", "--", "poc/shared-poc/theme/README.md"], { cwd: fakeRepo });

    // Negative 2: undeclared file in c2/overrides must fail build-qpkg-poc8.sh with exit 2
    fs.writeFileSync(path.join(fakePoc, "c2/overrides/UNDECLARED.txt"), "rogue\n");
    execFileSync("git", ["add", "poc/shared-poc/c2/overrides/UNDECLARED.txt"], { cwd: fakeRepo });
    execFileSync("git", ["commit", "-q", "-m", "add undeclared overlay"], { cwd: fakeRepo });
    const overlayRes = spawnSync("bash", [path.join(fakePoc, "scripts/build-qpkg-poc8.sh")], {
      cwd: fakeRepo,
      encoding: "utf8",
    });
    assert.equal(overlayRes.status, 2, `expected exit 2 on undeclared overlay, got ${overlayRes.status}: ${overlayRes.stderr}`);
    return "dirty theme=exit 2, undeclared overlay=exit 2";
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
});

console.log(`SUMMARY ${results.length - failed}/${results.length} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
