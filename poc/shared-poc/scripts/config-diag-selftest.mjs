#!/usr/bin/env node
// W1 self-test for B2-W1-CONFIG-DIAG-SEC (G-P11-42 config diagnostics + security defaults).
//
// Covered contract (frozen spec, 03-corrected-work-package-specifications.md):
//   - OUT-0488 removed keys `removed.music.enable` / `removed.gallery.enable` fail closed
//     with a migration diagnostic that explicitly names every removed key (strict assertion,
//     exit-code-only PASS is rejected).
//   - OUT-0431 known deprecated keys emit a structured WARN naming the replacement and exit 0.
//   - OUT-0439 a missing Astro-derived schema makes `suntory-theme validate` exit 2 with an
//     actionable "run astro sync" diagnostic.
//   - OUT-0387 devPrivatePreview defaults false; explicit opt-in exposes private preview in
//     dev only and is fail-closed in production.
//   - OUT-0348/OUT-0349 same-locale term slug collisions and reserved term segments fail
//     closed naming the colliding terms/segments.
//   - RH-33 / G-P11-30 a client bundle import of `suntory-theme/config` fails with an explicit
//     boundary error naming the import and the boundary.
//   - Negative controls: unknown keys stay fail-closed with value redaction; a secret env
//     value never leaks into the public projection (G-P11-31b).
//
// Harness note: the R2 candidate CI copies `poc/shared-poc` into a dependency-free workspace.
// This harness first reuses already-installed `yaml` / `astro` / `zod` from ancestor
// `node_modules` (offline-safe in a repo checkout). Only when absent (clean CI copy) does it
// provision the theme's exact `yaml` and `zod` dependencies (preferring `pnpm` when available,
// falling back to `npm`) and wire Astro 7's exact `astro/zod` re-export of `zod/v4`.
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const POC_ROOT = path.resolve(HERE, "..");
const THEME_DIR = path.join(POC_ROOT, "theme");
const CLI = path.join(THEME_DIR, "bin", "cli.mjs");
const TMP_BASE = process.env.TMPDIR || os.tmpdir();

const results = [];
let failed = 0;

function log(line) {
  console.log(line);
}

async function check(id, fn) {
  try {
    const detail = await fn();
    results.push({ id, verdict: "PASS", detail: detail ?? "" });
    log(`PASS ${id} ${detail ?? ""}`.trimEnd());
  } catch (error) {
    const message = String(error?.message ?? error).split("\n")[0];
    results.push({ id, verdict: "FAIL", detail: message });
    failed += 1;
    log(`FAIL ${id} ${message}`);
  }
}

function tempRoot(prefix = "cfgdiag-") {
  return fs.mkdtempSync(path.join(TMP_BASE, prefix));
}

function writeConfig(root, text) {
  fs.writeFileSync(path.join(root, "suntory.config.yaml"), text);
}

function baseConfig(extra = "") {
  return `site:\n  title: "Config Diagnostics"\n  timeZone: UTC\nlocales:\n  default: en\n  supported: [en]\n${extra}`;
}

function validSiteRoot() {
  const root = tempRoot("cfgdiag-site-");
  writeConfig(
    root,
    baseConfig(`content:\n  root: content\n  posts: content/posts\n  pages: content/pages\n`),
  );
  fs.mkdirSync(path.join(root, "content", "posts"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "content", "posts", "post.md"),
    '---\ntitle: "Post"\nid: "post"\npublished: 2026-11-01T00:00:00Z\nslug: "post"\n---\n\nBody.\n',
  );
  return root;
}

function runCli(args) {
  const result = spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
  return {
    status: typeof result.status === "number" ? result.status : 1,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

// Strict OUT-0488 evaluator, mirroring the promoted W0 toolchain assertion
// (poc/shared-poc/toolchain/lib/out-0488.mjs @ chore/r2-poc-toolchain): a build that only
// exits non-zero is NOT a PASS; every removed key must be named in both C1 and C2 diagnostics.
function evaluateOut0488({
  removedKeys,
  removedBuildExitC1,
  removedBuildExitC2,
  diagnosticC1,
  diagnosticC2,
}) {
  const keys = (removedKeys ?? []).map((s) => String(s).trim()).filter(Boolean);
  const exit1 = Number(removedBuildExitC1);
  const exit2 = Number(removedBuildExitC2);
  const failsClosed = Number.isFinite(exit1) && Number.isFinite(exit2) && exit1 !== 0 && exit2 !== 0;
  const namesAllKeys =
    keys.length > 0 &&
    keys.every((k) => (diagnosticC1 ?? "").includes(k) && (diagnosticC2 ?? "").includes(k));
  const weakExitOnlyPass = failsClosed && !namesAllKeys;
  return {
    outcomeId: "OUT-0488",
    verdict: failsClosed && namesAllKeys ? "PASS" : "FAIL",
    weakExitOnlyPassRejected: weakExitOnlyPass,
    detail:
      failsClosed && !namesAllKeys
        ? `fails closed but diagnostic does not name all removed keys [${keys.join(",")}]`
        : failsClosed
          ? "fails closed and names all removed keys"
          : "removed key did not fail the build (or exit codes missing)",
  };
}

const HARNESS_ASTRO_SHIM_VERSION = "7.4.13-harness-zod";

function readPackageManifest(pkgDir) {
  const pkgJson = path.join(pkgDir, "package.json");
  if (!fs.existsSync(pkgJson)) return null;
  return JSON.parse(fs.readFileSync(pkgJson, "utf8"));
}

function pathEntryExists(targetPath) {
  try {
    fs.lstatSync(targetPath);
    return true;
  } catch {
    return false;
  }
}

function findInstalledPackage(startDir, name) {
  const resolvedStart = path.resolve(startDir);
  const dirs = [path.join(resolvedStart, "node_modules")];
  if (process.env.SUNTORY_HARNESS_NODE_MODULES) {
    dirs.push(path.resolve(process.env.SUNTORY_HARNESS_NODE_MODULES));
  }
  let cursor = path.dirname(resolvedStart);
  while (true) {
    dirs.push(path.join(cursor, "node_modules"));
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    cursor = parent;
  }
  for (const nmDir of dirs) {
    const pkgDir = path.join(nmDir, name);
    const manifest = readPackageManifest(pkgDir);
    if (manifest) return { dir: pkgDir, manifest };
  }
  return null;
}

function hasPnpm() {
  const cmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
  const probe = spawnSync(cmd, ["--version"], { stdio: "ignore" });
  return probe.status === 0;
}

function provisionPackage(name, spec, targetDir) {
  const installRoot = fs.mkdtempSync(path.join(TMP_BASE, `cfgdiag-${name}-`));
  try {
    fs.writeFileSync(
      path.join(installRoot, "package.json"),
      JSON.stringify({ name: `cfgdiag-${name}-provision`, version: "0.0.0", private: true }),
    );
    if (hasPnpm()) {
      execFileSync(
        process.platform === "win32" ? "pnpm.cmd" : "pnpm",
        [
          "add",
          "--prod",
          "--ignore-scripts",
          "--no-lockfile",
          "--config.node-linker=hoisted",
          "--registry=https://registry.npmjs.org/",
          `${name}@${spec}`,
        ],
        { cwd: installRoot, stdio: "pipe" },
      );
    } else {
      execFileSync(
        process.platform === "win32" ? "npm.cmd" : "npm",
        [
          "install",
          "--omit=dev",
          "--ignore-scripts",
          "--no-package-lock",
          "--no-save",
          "--no-audit",
          "--no-fund",
          "--registry=https://registry.npmjs.org/",
          `${name}@${spec}`,
        ],
        { cwd: installRoot, stdio: "pipe" },
      );
    }
    const sourceDir = fs.realpathSync(path.join(installRoot, "node_modules", name));
    const installed = JSON.parse(fs.readFileSync(path.join(sourceDir, "package.json"), "utf8"));
    fs.rmSync(targetDir, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(targetDir), { recursive: true });
    fs.cpSync(sourceDir, targetDir, { recursive: true, dereference: true });
    return installed.version;
  } finally {
    fs.rmSync(installRoot, { recursive: true, force: true });
  }
}

function copyPackageIfDifferent(sourceDir, targetDir) {
  const realSource = fs.realpathSync(sourceDir);
  if (fs.existsSync(targetDir) && fs.realpathSync(targetDir) === realSource) return;
  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(targetDir), { recursive: true });
  fs.cpSync(realSource, targetDir, { recursive: true, dereference: true });
}

function ensureHarnessDeps(themeDir = THEME_DIR, { silent = false } = {}) {
  const manifest = JSON.parse(fs.readFileSync(path.join(themeDir, "package.json"), "utf8"));
  const nodeModules = path.join(themeDir, "node_modules");

  const yamlSpec = manifest.dependencies?.yaml;
  if (!yamlSpec || !/^\d+\.\d+\.\d+$/.test(yamlSpec)) {
    throw new Error(`harness yaml dependency must be an exact version, got ${yamlSpec}`);
  }
  const existingYaml = findInstalledPackage(themeDir, "yaml");
  const targetYaml = path.join(nodeModules, "yaml");
  if (existingYaml && existingYaml.manifest.version === yamlSpec) {
    copyPackageIfDifferent(existingYaml.dir, targetYaml);
  } else {
    provisionPackage("yaml", yamlSpec, targetYaml);
  }

  // IMPORTANT: Inspect theme-local node_modules/astro directly via filesystem only (never
  // createRequire().resolve() before writing package.json, so Node 24's packageJsonCache is
  // not poisoned, and never overwrite an existing real Astro package or symlink).
  const astroDir = path.join(nodeModules, "astro");
  const localAstroEntryExists = pathEntryExists(astroDir);
  const localAstroManifest = localAstroEntryExists ? readPackageManifest(astroDir) : null;
  const isExistingHarnessShim = localAstroManifest?.version === HARNESS_ASTRO_SHIM_VERSION;
  const ancestorRealAstro = findRealAstro(themeDir, { includeEnvOverride: false });

  let astroZodSource = "real";
  if (localAstroEntryExists && !isExistingHarnessShim) {
    if (!localAstroManifest?.exports?.["./zod"]) {
      throw new Error(
        `installed astro at ${astroDir} does not export ./zod; refusing to overwrite`,
      );
    }
  } else if (ancestorRealAstro && !localAstroEntryExists && ancestorRealAstro.manifest?.exports?.["./zod"]) {
    // Reuse ancestor real Astro without writing a ./zod-only shim into the checkout.
    astroZodSource = "real-ancestor";
  } else {
    astroZodSource = "zod-v4";
    const zodSpec = "4.6.7"; // matches astro@7.4.13 dependencies.zod (^4.6.7)
    const targetZod = path.join(nodeModules, "zod");
    const existingZod = findInstalledPackage(themeDir, "zod");
    if (existingZod && existingZod.manifest.version?.startsWith("4.")) {
      copyPackageIfDifferent(existingZod.dir, targetZod);
    } else {
      provisionPackage("zod", zodSpec, targetZod);
    }
    if (!localAstroEntryExists) {
      const astroDistDir = path.join(astroDir, "dist");
      fs.mkdirSync(astroDistDir, { recursive: true });
      fs.writeFileSync(
        path.join(astroDir, "package.json"),
        JSON.stringify(
          {
            name: "astro",
            version: HARNESS_ASTRO_SHIM_VERSION,
            type: "module",
            exports: { "./zod": "./dist/zod.js" },
          },
          null,
          2,
        ),
      );
      // Exact re-export surface of astro@7.4.13/dist/zod.js
      fs.writeFileSync(
        path.join(astroDistDir, "zod.js"),
        'import * as mod from "zod/v4";\nexport * from "zod/v4";\nexport { mod as z };\nexport default mod;\n',
      );
    }
  }
  if (!silent) log(`PASS harness-deps yaml=${yamlSpec} astro/zod=${astroZodSource}`);
  return { yamlSpec, astroZodSource };
}

function findRealAstro(startDir, { includeEnvOverride = true } = {}) {
  const resolvedStart = path.resolve(startDir);
  const dirs = [path.join(resolvedStart, "node_modules")];
  if (includeEnvOverride && process.env.SUNTORY_HARNESS_NODE_MODULES) {
    dirs.push(path.resolve(process.env.SUNTORY_HARNESS_NODE_MODULES));
  }
  let cursor = path.dirname(resolvedStart);
  while (true) {
    dirs.push(path.join(cursor, "node_modules"));
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    cursor = parent;
  }
  for (const nmDir of dirs) {
    const pkgDir = path.join(nmDir, "astro");
    const manifest = readPackageManifest(pkgDir);
    if (
      manifest &&
      manifest.version !== HARNESS_ASTRO_SHIM_VERSION &&
      fs.existsSync(path.join(pkgDir, "bin", "astro.mjs"))
    ) {
      return { dir: pkgDir, manifest };
    }
  }
  return null;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, { timeoutMs = 15000, child = null, expectBodySubstring = null } = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastError;
  while (Date.now() < deadline) {
    if (child && (child.exitCode !== null || child.signalCode !== null)) {
      throw new Error(
        `preview child exited early (code=${child.exitCode}, signal=${child.signalCode}) before ${url} was ready`,
      );
    }
    try {
      const response = await fetch(url);
      if (response.status > 0) {
        if (expectBodySubstring) {
          const text = await response.clone().text();
          if (!text.includes(expectBodySubstring)) {
            throw new Error(
              `foreign response on ${url}: expected marker ${JSON.stringify(expectBodySubstring)}`,
            );
          }
        }
        return response;
      }
    } catch (error) {
      if (String(error?.message ?? "").startsWith("foreign response on")) throw error;
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`preview server at ${url} did not respond within ${timeoutMs}ms: ${lastError}`);
}

async function stopChild(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      try {
        child.kill("SIGKILL");
      } catch {}
      resolve();
    }, 3000);
    child.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });
    try {
      child.kill("SIGTERM");
    } catch {
      clearTimeout(timer);
      resolve();
    }
  });
}

function prepareConsumerSite() {
  const siteDir = tempRoot("cfgdiag-astro-site-");
  fs.cpSync(path.join(POC_ROOT, "consumer"), siteDir, {
    recursive: true,
    filter: (src) => {
      const base = path.basename(src);
      return base !== "node_modules" && base !== "dist" && base !== ".astro";
    },
  });
  // Reconcile temp consumer copy to E-R2-002 v1.1 explicit frontmatter `id`
  const explicitIds = {
    "cjk.md": "cjk",
    "hello.md": "hello",
    "identity.md": "stable-identity",
    "ja/hello.md": "hello",
    "ja/solo.md": "ja-solo",
  };
  for (const [rel, idVal] of Object.entries(explicitIds)) {
    const p = path.join(siteDir, "content", "posts", rel);
    if (fs.existsSync(p)) {
      const raw = fs.readFileSync(p, "utf8");
      if (!/^id:/m.test(raw)) {
        fs.writeFileSync(p, raw.replace(/^---\r?\n/, `---\nid: ${idVal}\n`));
      }
    }
  }
  const nmDir = path.join(siteDir, "node_modules");
  fs.mkdirSync(nmDir, { recursive: true });

  const realAstro = findRealAstro(THEME_DIR);
  if (realAstro) {
    fs.symlinkSync(fs.realpathSync(realAstro.dir), path.join(nmDir, "astro"), "dir");
  } else if (hasPnpm()) {
    execFileSync(
      process.platform === "win32" ? "pnpm.cmd" : "pnpm",
      [
        "install",
        "--prod",
        "--ignore-scripts",
        "--no-lockfile",
        "--config.node-linker=hoisted",
        "--registry=https://registry.npmjs.org/",
      ],
      { cwd: siteDir, stdio: "pipe" },
    );
  } else {
    execFileSync(
      process.platform === "win32" ? "npm.cmd" : "npm",
      [
        "install",
        "--omit=dev",
        "--ignore-scripts",
        "--no-package-lock",
        "--no-audit",
        "--no-fund",
        "--registry=https://registry.npmjs.org/",
      ],
      { cwd: siteDir, stdio: "pipe" },
    );
  }

  // Copy theme without its node_modules so it resolves astro/* from siteDir/node_modules/astro
  // (real Astro 7.4.13) and yaml from its own node_modules/yaml.
  const themeCopyDir = path.join(nmDir, "suntory-theme");
  fs.cpSync(THEME_DIR, themeCopyDir, {
    recursive: true,
    filter: (src) => path.basename(src) !== "node_modules",
  });
  const themeYamlSrc = path.join(THEME_DIR, "node_modules", "yaml");
  const themeYamlDst = path.join(themeCopyDir, "node_modules", "yaml");
  fs.mkdirSync(path.dirname(themeYamlDst), { recursive: true });
  fs.cpSync(themeYamlSrc, themeYamlDst, { recursive: true, dereference: true });

  const astroBin = path.join(nmDir, "astro", "bin", "astro.mjs");
  return { siteDir, astroBin };
}

function loadC2Config() {
  const dir = tempRoot("cfgdiag-c2-");
  fs.cpSync(THEME_DIR, dir, { recursive: true });
  const c2Astro = path.join(dir, "node_modules", "astro");
  if (!pathEntryExists(c2Astro)) {
    const realAstro = findRealAstro(THEME_DIR);
    if (realAstro) {
      fs.mkdirSync(path.join(dir, "node_modules"), { recursive: true });
      fs.symlinkSync(realAstro.dir, c2Astro, "dir");
    }
  }
  fs.copyFileSync(
    path.join(POC_ROOT, "c2", "overrides", "src", "config.js"),
    path.join(dir, "src", "config.js"),
  );
  fs.copyFileSync(
    path.join(POC_ROOT, "c2", "overrides", "src", "config.d.ts"),
    path.join(dir, "src", "config.d.ts"),
  );
  return import(pathToFileURL(path.join(dir, "src", "config.js")).href);
}

function diagnosticOf(fn) {
  try {
    fn();
    return { threw: false, message: "" };
  } catch (error) {
    return { threw: true, message: String(error?.message ?? error) };
  }
}

async function importThemeModule(subpath, fallbackRel) {
  try {
    return await import(subpath);
  } catch (error) {
    if (error?.code === "ERR_MODULE_NOT_FOUND") {
      return await import(pathToFileURL(path.join(THEME_DIR, fallbackRel)).href);
    }
    throw error;
  }
}

async function main() {
  ensureHarnessDeps();
  const config = await importThemeModule("suntory-theme/config", "src/config.js");
  const { loadSiteConfig, publicProjection, ConfigError } = config;

  // ------------------------------------------------------------------ OUT-0488
  await check("OUT-0488-removed-music", () => {
    const root = tempRoot();
    writeConfig(root, baseConfig("removed:\n  music:\n    enable: true\n"));
    assert.throws(
      () => loadSiteConfig({ root }),
      (error) =>
        error instanceof ConfigError &&
        error.code === "CONFIG_REMOVED_KEY" &&
        error.message.includes("removed.music.enable"),
    );
    return "CONFIG_REMOVED_KEY names removed.music.enable";
  });

  await check("OUT-0488-removed-gallery", () => {
    const root = tempRoot();
    writeConfig(root, baseConfig("removed:\n  gallery:\n    enable: true\n"));
    assert.throws(
      () => loadSiteConfig({ root }),
      (error) =>
        error instanceof ConfigError &&
        error.code === "CONFIG_REMOVED_KEY" &&
        error.message.includes("removed.gallery.enable"),
    );
    return "CONFIG_REMOVED_KEY names removed.gallery.enable";
  });

  await check("OUT-0488-strict-names-all-keys", async () => {
    const root = tempRoot();
    writeConfig(
      root,
      baseConfig("removed:\n  music:\n    enable: true\n  gallery:\n    enable: true\n"),
    );
    const c1 = diagnosticOf(() => loadSiteConfig({ root }));
    const c2 = await loadC2Config();
    const c2Diag = diagnosticOf(() => c2.loadSiteConfig({ root }));
    const verdict = evaluateOut0488({
      removedKeys: ["removed.music.enable", "removed.gallery.enable"],
      removedBuildExitC1: c1.threw ? 2 : 0,
      removedBuildExitC2: c2Diag.threw ? 2 : 0,
      diagnosticC1: c1.message,
      diagnosticC2: c2Diag.message,
    });
    assert.equal(verdict.verdict, "PASS", verdict.detail);
    assert.equal(verdict.weakExitOnlyPassRejected, false);
    return "C1+C2 fail closed and name both removed keys";
  });

  await check("OUT-0488-weak-exit-only-rejected", () => {
    const verdict = evaluateOut0488({
      removedKeys: ["removed.music.enable"],
      removedBuildExitC1: 2,
      removedBuildExitC2: 2,
      diagnosticC1: "exit 2",
      diagnosticC2: "exit 2",
    });
    assert.equal(verdict.verdict, "FAIL");
    assert.equal(verdict.weakExitOnlyPassRejected, true);
    return "exit-code-only PASS is rejected by the strict assertion";
  });

  await check("OUT-0488-real-cli-and-astro-build-removed-keys", async () => {
    const { siteDir, astroBin } = prepareConsumerSite();
    const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: "1", SUNTORY_BUILD_INSTANT: "2026-12-01T00:00:00Z" };
    try {
      fs.appendFileSync(
        path.join(siteDir, "suntory.config.yaml"),
        "\nremoved:\n  music:\n    enable: true\n  gallery:\n    enable: true\n",
      );
      const cliRun = spawnSync(
        process.execPath,
        [path.join(THEME_DIR, "bin", "cli.mjs"), "validate"],
        { cwd: siteDir, env, encoding: "utf8" },
      );
      const cliOut = `${cliRun.stdout}\n${cliRun.stderr}`;
      assert.notEqual(cliRun.status, 0, "CLI validate must fail closed on removed keys");
      assert.match(cliOut, /CONFIG_REMOVED_KEY/);
      assert.match(cliOut, /removed\.music\.enable/);
      assert.match(cliOut, /removed\.gallery\.enable/);

      const buildRun = spawnSync(process.execPath, [astroBin, "build"], {
        cwd: siteDir,
        env,
        encoding: "utf8",
      });
      const buildOut = `${buildRun.stdout}\n${buildRun.stderr}`;
      assert.notEqual(buildRun.status, 0, "astro build must fail closed on removed keys");
      assert.match(buildOut, /CONFIG_REMOVED_KEY/);
      assert.match(buildOut, /removed\.music\.enable/);
      assert.match(buildOut, /removed\.gallery\.enable/);
      return "real CLI validate and real astro build fail closed naming both removed keys";
    } finally {
      fs.rmSync(siteDir, { recursive: true, force: true });
    }
  });

  await check("OUT-0431-deprecated-invalid-values-keep-defaults", async () => {
    const c2 = await loadC2Config();
    for (const [label, loader, feedKey] of [
      ["C1", loadSiteConfig, "limit"],
      ["C2", c2.loadSiteConfig, "maxItems"],
    ]) {
      const root1 = tempRoot();
      writeConfig(root1, baseConfig('pageSize: ""\nfeedLimit: false\n'));
      const loaded1 = loader({ root: root1 });
      assert.equal(loaded1.archive.pageSize, 10, `${label} empty pageSize must keep default 10`);
      assert.equal(loaded1.feeds[feedKey], 20, `${label} boolean feedLimit must keep default 20`);
      assert.equal(loaded1.deprecations.length, 2, `${label} must still emit 2 deprecation warnings`);

      const root2 = tempRoot();
      writeConfig(root2, baseConfig("pageSize: -5\nfeedLimit: 0\n"));
      const loaded2 = loader({ root: root2 });
      assert.equal(loaded2.archive.pageSize, 10, `${label} negative pageSize must keep default 10`);
      assert.equal(loaded2.feeds[feedKey], 20, `${label} zero feedLimit must keep default 20`);
      assert.equal(loaded2.deprecations.length, 2, `${label} must still emit 2 deprecation warnings`);

      const rootOver = tempRoot();
      writeConfig(rootOver, baseConfig("pageSize: 101\nfeedLimit: 500\n"));
      const loadedOver = loader({ root: rootOver });
      assert.equal(loadedOver.archive.pageSize, 10, `${label} pageSize > 100 must keep default 10`);
      assert.equal(loadedOver.feeds[feedKey], 20, `${label} feedLimit > 100 must keep default 20`);
      assert.equal(loadedOver.deprecations.length, 2, `${label} must still emit 2 deprecation warnings`);

      const root3 = tempRoot();
      writeConfig(
        root3,
        baseConfig(`archive:\n  pageSize: 7\npageSize: 99\nfeeds:\n  ${feedKey}: 12\nfeedLimit: 88\n`),
      );
      const loaded3 = loader({ root: root3 });
      assert.equal(loaded3.archive.pageSize, 7, `${label} explicit archive.pageSize must win over deprecated pageSize`);
      assert.equal(loaded3.feeds[feedKey], 12, `${label} explicit feeds.${feedKey} must win over deprecated feedLimit`);
    }
    return "C1+C2 ignore invalid/out-of-range deprecated aliases, keep defaults, emit warnings, and honor explicit canonical keys";
  });

  // ------------------------------------------------------------------ OUT-0431
  await check("OUT-0431-deprecated-legacyComments", () => {
    const root = tempRoot();
    writeConfig(root, baseConfig("legacyComments: true\n"));
    const loaded = loadSiteConfig({ root });
    const joined = (loaded.deprecations ?? []).join("\n");
    assert.match(joined, /\[CONFIG_DEPRECATED_KEY\].*path=legacyComments replacement=none/);
    assert.match(joined, /remove legacyComments/);
    assert.equal(joined.includes("features.comments"), false);
    return "structured WARN advises removing ignored legacyComments";
  });

  await check("OUT-0431-deprecated-pageSize-alias", () => {
    const root = tempRoot();
    writeConfig(root, baseConfig("pageSize: 7\n"));
    const loaded = loadSiteConfig({ root });
    assert.equal(loaded.archive.pageSize, 7);
    assert.match((loaded.deprecations ?? []).join("\n"), /path=pageSize replacement=archive\.pageSize/);
    return "deprecated pageSize alias applied as archive.pageSize with WARN";
  });

  await check("OUT-0431-blank-legacy-aliases-use-defaults", () => {
    const root = tempRoot();
    writeConfig(root, baseConfig("pageSize:\nfeedLimit:\n"));
    const loaded = loadSiteConfig({ root });
    assert.equal(loaded.archive.pageSize, 10);
    assert.equal(loaded.feeds.limit, 20);
    const joined = (loaded.deprecations ?? []).join("\n");
    assert.match(joined, /path=pageSize replacement=archive\.pageSize/);
    assert.match(joined, /path=feedLimit replacement=feeds\.limit/);
    return "blank pageSize/feedLimit warn and keep numeric defaults";
  });

  await check("OUT-0431-cli-deprecated-exit0", () => {
    const root = validSiteRoot();
    fs.appendFileSync(path.join(root, "suntory.config.yaml"), "legacyComments: true\n");
    fs.mkdirSync(path.join(root, ".astro"), { recursive: true });
    fs.writeFileSync(path.join(root, ".astro", "content.d.ts"), "export {};\n");
    const run = runCli(["validate", "--root", root]);
    assert.equal(run.status, 0, `expected exit 0, got ${run.status}: ${run.stderr}`);
    assert.match(run.stderr, /CONFIG_DEPRECATED_KEY/);
    return "CLI warns and exits 0";
  });

  // ------------------------------------------------------------------ OUT-0439
  await check("OUT-0439-missing-schema-exit2", () => {
    const root = validSiteRoot();
    const run = runCli(["validate", "--root", root]);
    assert.equal(run.status, 2, `expected exit 2, got ${run.status}`);
    assert.match(run.stderr, /run astro sync/);
    return "exit 2 with 'run astro sync'";
  });

  await check("OUT-0439-config-error-precedes-missing-schema", () => {
    const root = validSiteRoot();
    fs.appendFileSync(path.join(root, "suntory.config.yaml"), "removed:\n  music:\n    enable: true\n");
    const run = runCli(["validate", "--root", root]);
    assert.equal(run.status, 2, `expected exit 2, got ${run.status}`);
    assert.match(run.stderr, /CONFIG_REMOVED_KEY/);
    assert.match(run.stderr, /removed\.music\.enable/);
    assert.equal(run.stderr.includes("CONFIG_SCHEMA_MISSING"), false);
    return "fresh checkout config error is reported before missing-schema hint";
  });

  await check("OUT-0439-schema-present-exit0", () => {
    const root = validSiteRoot();
    fs.mkdirSync(path.join(root, ".astro"), { recursive: true });
    fs.writeFileSync(path.join(root, ".astro", "content.d.ts"), "export {};\n");
    const run = runCli(["validate", "--root", root]);
    assert.equal(run.status, 0, `expected exit 0, got ${run.status}: ${run.stderr}`);
    return "generated schema present -> exit 0";
  });

  // ------------------------------------------------------------------ OUT-0387
  await check("OUT-0387-default-off", () => {
    const root = tempRoot();
    writeConfig(root, baseConfig());
    const loaded = loadSiteConfig({ root });
    assert.equal(loaded.devPrivatePreview, false);
    const projection = publicProjection(loaded, {
      site: "https://example.test/",
      base: "/",
      isProd: false,
    });
    assert.deepEqual(projection.preview, { private: false });
    return "defaults false in dev";
  });

  await check("OUT-0387-optin-dev", () => {
    const root = tempRoot();
    writeConfig(root, baseConfig("devPrivatePreview: true\n"));
    const loaded = loadSiteConfig({ root });
    const projection = publicProjection(loaded, {
      site: "https://example.test/",
      base: "/",
      isProd: false,
    });
    assert.deepEqual(projection.preview, { private: true });
    return "opt-in exposes private preview in dev";
  });

  await check("OUT-0387-prod-fail-closed", () => {
    const root = tempRoot();
    writeConfig(root, baseConfig("devPrivatePreview: true\n"));
    const loaded = loadSiteConfig({ root });
    const projection = publicProjection(loaded, {
      site: "https://example.test/",
      base: "/",
      isProd: true,
    });
    assert.deepEqual(projection.preview, { private: false });
    return "opt-in still fail-closed in production";
  });

  await check("OUT-0387-integration-and-publication-disabled-state", async () => {
    const { default: suntoryTheme } = await importThemeModule("suntory-theme", "index.js");
    const { publicationOf } = await importThemeModule("suntory-theme/publication", "src/publication.js");
    const privateEntry = {
      data: { published: "2026-11-01T00:00:00Z", private: true },
    };
    const runSetup = (root, command) => {
      let emitted;
      const integration = suntoryTheme();
      integration.hooks["astro:config:setup"]({
        config: { site: "https://example.test/", base: "/", root: pathToFileURL(`${root}/`) },
        command,
        injectRoute() {},
        updateConfig(update) {
          for (const plugin of update?.vite?.plugins ?? []) {
            if (plugin.name === "suntory-theme:public") {
              const code = plugin.load("\0suntory-theme:public");
              emitted = JSON.parse(code.replace(/^export default /, "").replace(/;$/, ""));
            }
          }
        },
        logger: { info() {}, warn() {} },
      });
      return emitted;
    };
    const rootOff = validSiteRoot();
    const devOff = runSetup(rootOff, "dev");
    assert.deepEqual(devOff.preview, { private: false });
    const pubDevOff = publicationOf(privateEntry, devOff);
    assert.equal(pubDevOff.html, false);
    assert.equal(pubDevOff.list, false);
    assert.equal(pubDevOff.feed, false);
    assert.equal(pubDevOff.sitemap, false);

    const rootOn = validSiteRoot();
    fs.appendFileSync(path.join(rootOn, "suntory.config.yaml"), "devPrivatePreview: true\n");
    for (const command of ["build", "preview"]) {
      const prodProj = runSetup(rootOn, command);
      assert.deepEqual(prodProj.preview, { private: false });
      const pubProd = publicationOf(privateEntry, prodProj);
      assert.equal(pubProd.html, false);
      assert.equal(pubProd.list, false);
      assert.equal(pubProd.feed, false);
      assert.equal(pubProd.sitemap, false);
      assert.equal(pubProd.search, false);
    }
    const devOn = runSetup(rootOn, "dev");
    assert.deepEqual(devOn.preview, { private: true });
    const pubDevOn = publicationOf(privateEntry, devOn);
    assert.equal(pubDevOn.html, true);
    assert.equal(pubDevOn.list, false);
    assert.equal(pubDevOn.feed, false);
    assert.equal(pubDevOn.sitemap, false);
    return "integration + publicationOf enforce disabled/prod fail-closed and dev opt-in";
  });

  await check("OUT-0387-real-astro-build-and-preview-disabled-state", async () => {
    const { siteDir, astroBin } = prepareConsumerSite();
    const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: "1", SUNTORY_BUILD_INSTANT: "2026-12-01T00:00:00Z" };
    let previewChild = null;
    try {
      // 1. Default disabled state (devPrivatePreview omitted): build must exclude private post.
      const buildDisabled = spawnSync(process.execPath, [astroBin, "build"], {
        cwd: siteDir,
        env,
        encoding: "utf8",
      });
      assert.equal(
        buildDisabled.status,
        0,
        `astro build (disabled) failed: ${buildDisabled.stderr || buildDisabled.stdout}`,
      );
      const distDir = path.join(siteDir, "dist");
      assert.equal(fs.existsSync(path.join(distDir, "posts", "hello", "index.html")), true);
      assert.equal(fs.existsSync(path.join(distDir, "posts", "private", "index.html")), false);
      for (const rel of ["index.html", "rss.xml", "atom.xml", "llms.txt"]) {
        const filePath = path.join(distDir, rel);
        if (!fs.existsSync(filePath)) continue;
        const body = fs.readFileSync(filePath, "utf8");
        assert.equal(body.includes("/posts/private"), false, `${rel} leaked /posts/private`);
        assert.equal(body.includes("Private Post"), false, `${rel} leaked private post title`);
        assert.equal(body.includes("Private body must not be published"), false, `${rel} leaked private body`);
      }

      // 2. Serve disabled-state dist/ via real `astro preview` and verify HTTP 200 vs 404.
      const port = await getFreePort();
      previewChild = spawn(
        process.execPath,
        [astroBin, "preview", "--host", "127.0.0.1", "--port", String(port)],
        { cwd: siteDir, env, stdio: "pipe" },
      );
      const baseUrl = `http://127.0.0.1:${port}`;
      const homeRes = await waitForServer(`${baseUrl}/`, {
        child: previewChild,
        expectBodySubstring: "Suntory Shared PoC",
      });
      assert.equal(homeRes.status, 200);
      const homeHtml = await homeRes.text();
      assert.equal(homeHtml.includes("/posts/private"), false);
      assert.equal(homeHtml.includes("Private Post"), false);

      const helloRes = await fetch(`${baseUrl}/posts/hello/`);
      assert.equal(helloRes.status, 200);
      const helloHtml = await helloRes.text();
      assert.match(helloHtml, /Hello Shared PoC/);

      const privateRes = await fetch(`${baseUrl}/posts/private/`);
      assert.equal(privateRes.status, 404);
      await stopChild(previewChild);
      previewChild = null;

      // 3. Production fail-closed even when devPrivatePreview: true is set in config.
      fs.appendFileSync(path.join(siteDir, "suntory.config.yaml"), "\ndevPrivatePreview: true\n");
      const buildProdOptIn = spawnSync(process.execPath, [astroBin, "build"], {
        cwd: siteDir,
        env,
        encoding: "utf8",
      });
      assert.equal(
        buildProdOptIn.status,
        0,
        `astro build (prod opt-in) failed: ${buildProdOptIn.stderr || buildProdOptIn.stdout}`,
      );
      assert.equal(fs.existsSync(path.join(distDir, "posts", "hello", "index.html")), true);
      assert.equal(fs.existsSync(path.join(distDir, "posts", "private", "index.html")), false);
      return "real astro build + astro preview verified disabled state (200 public, 404 private, zero leaks) and prod fail-closed";
    } finally {
      await stopChild(previewChild);
      fs.rmSync(siteDir, { recursive: true, force: true });
    }
  });

  // ------------------------------------------------------------------ OUT-0348/0349
  await check("OUT-0348-term-slug-collision", () => {
    const root = tempRoot();
    writeConfig(
      root,
      baseConfig(
        "taxonomies:\n  tags:\n    alpha-topic:\n      slug: { en: shared-slug }\n    beta-topic:\n      slug: { en: shared-slug }\n",
      ),
    );
    assert.throws(
      () => loadSiteConfig({ root }),
      (error) =>
        error instanceof ConfigError &&
        error.code === "CONFIG_TERM_SLUG_COLLISION" &&
        error.message.includes("alpha-topic") &&
        error.message.includes("beta-topic") &&
        error.message.includes("shared-slug"),
    );
    return "same-locale slug collision names both distinct owners and shared slug";
  });

  await check("OUT-0349-term-reserved-segment", () => {
    const root = tempRoot();
    writeConfig(
      root,
      baseConfig("taxonomies:\n  tags:\n    topic-one:\n      slug: { en: tags }\n"),
    );
    assert.throws(
      () => loadSiteConfig({ root }),
      (error) =>
        error instanceof ConfigError &&
        error.code === "CONFIG_TERM_RESERVED" &&
        error.message.includes("topic-one") &&
        error.message.includes("tags"),
    );
    return "reserved term segment fails closed naming distinct term and reserved segment";
  });

  await check("OUT-0348-term-slug-fallback-collision", () => {
    const root = tempRoot();
    writeConfig(
      root,
      baseConfig(
        "taxonomies:\n  tags:\n    machine-learning:\n      slug: { en: ai }\n    ai: {}\n",
      ),
    );
    assert.throws(
      () => loadSiteConfig({ root }),
      (error) =>
        error instanceof ConfigError &&
        error.code === "CONFIG_TERM_SLUG_COLLISION" &&
        error.message.includes("machine-learning") &&
        error.message.includes("ai"),
    );
    return "term-ID fallback collision fails closed naming both terms";
  });

  await check("OUT-0348-term-slug-default-locale-fallback-collision", () => {
    const root = tempRoot();
    writeConfig(
      root,
      `site:\n  title: "Config Diagnostics"\n  timeZone: UTC\nlocales:\n  default: en\n  supported: [en, ja]\ntaxonomies:\n  tags:\n    alpha:\n      slug: { en: shared }\n    beta:\n      slug: { en: beta, ja: shared }\n`,
    );
    assert.throws(
      () => loadSiteConfig({ root }),
      (error) =>
        error instanceof ConfigError &&
        error.code === "CONFIG_TERM_SLUG_COLLISION" &&
        error.message.includes("alpha") &&
        error.message.includes("beta") &&
        error.message.includes("ja"),
    );
    return "default-locale fallback collision in secondary locale fails closed";
  });

  await check("OUT-0349-term-id-fallback-reserved", () => {
    const root = tempRoot();
    writeConfig(root, baseConfig("taxonomies:\n  tags:\n    admin: {}\n"));
    assert.throws(
      () => loadSiteConfig({ root }),
      (error) =>
        error instanceof ConfigError &&
        error.code === "CONFIG_TERM_RESERVED" &&
        error.message.includes("admin"),
    );
    return "reserved term-ID fallback fails closed naming term";
  });

  // ------------------------------------------------------------------ RH-33
  await check("RH-33-client-import-boundary", async () => {
    const boundary = await import(
      pathToFileURL(path.join(THEME_DIR, "src", "server-boundary.js")).href
    );
    const plugin = boundary.suntoryConfigServerBoundary();
    assert.throws(
      () => plugin.resolveId("suntory-theme/config", "src/pages/index.astro", { ssr: false }),
      (error) =>
        error.code === "CONFIG_CLIENT_IMPORT_BOUNDARY" &&
        error.message.includes("suntory-theme/config") &&
        error.message.includes("server-only-config"),
    );
    return "client import names import and boundary";
  });

  await check("RH-33-ssr-import-allowed", async () => {
    const boundary = await import(
      pathToFileURL(path.join(THEME_DIR, "src", "server-boundary.js")).href
    );
    const plugin = boundary.suntoryConfigServerBoundary();
    assert.equal(
      plugin.resolveId("suntory-theme/config", "src/pages/index.astro", { ssr: true }),
      null,
    );
    return "server-side import passes the boundary";
  });

  await check("RH-33-integration-registers-vite-boundary", async () => {
    const { default: suntoryTheme } = await importThemeModule("suntory-theme", "index.js");
    const root = validSiteRoot();
    const plugins = [];
    suntoryTheme().hooks["astro:config:setup"]({
      config: { site: "https://example.test/", base: "/", root: pathToFileURL(`${root}/`) },
      command: "build",
      injectRoute() {},
      updateConfig(update) {
        plugins.push(...(update?.vite?.plugins ?? []));
      },
      logger: { info() {}, warn() {} },
    });
    const guard = plugins.find((plugin) => plugin?.name === "suntory-theme:server-only-config");
    assert.ok(guard, "expected suntory-theme:server-only-config Vite plugin to be registered");
    assert.throws(
      () => guard.resolveId("suntory-theme/config", "src/client/widget.js", { ssr: false }),
      (error) =>
        error.code === "CONFIG_CLIENT_IMPORT_BOUNDARY" &&
        error.message.includes("suntory-theme/config") &&
        error.message.includes("server-only-config"),
    );
    assert.equal(
      guard.resolveId("suntory-theme/config", "src/pages/index.astro", { ssr: true }),
      null,
    );
    return "astro:config:setup registers suntory-theme:server-only-config in vite.plugins";
  });

  await check("RH-33-query-bearing-client-import-rejected", async () => {
    const boundary = await import(
      pathToFileURL(path.join(THEME_DIR, "src", "server-boundary.js")).href
    );
    const plugin = boundary.suntoryConfigServerBoundary();
    for (const spec of [
      "suntory-theme/config?raw",
      "suntory-theme/src/config.js?raw",
      "suntory-theme/src/config?url",
      "suntory-theme/config#fragment",
    ]) {
      assert.throws(
        () => plugin.resolveId(spec, "src/pages/index.astro", { ssr: false }),
        (error) =>
          error.code === "CONFIG_CLIENT_IMPORT_BOUNDARY" &&
          error.message.includes("server-only-config"),
        `expected query/hash-bearing client import ${spec} to be rejected`,
      );
      assert.equal(
        plugin.resolveId(spec, "src/pages/index.astro", { ssr: true }),
        null,
        `expected server-side import ${spec} to pass`,
      );
    }
    return "query/hash-bearing client imports of config module fail closed";
  });

  await check("RH-33-real-astro-client-build-boundary", async () => {
    const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: "1", SUNTORY_BUILD_INSTANT: "2026-12-01T00:00:00Z" };
    // 1. Positive control: server-only import succeeds in real astro build
    const pos = prepareConsumerSite();
    try {
      fs.writeFileSync(
        path.join(pos.siteDir, "src", "pages", "server-probe.txt.ts"),
        'import { loadSiteConfig } from "suntory-theme/config";\nexport function GET() { const c = loadSiteConfig({ root: process.cwd() }); return new Response(`ok:${c.site.title}`); }\n',
      );
      const posBuild = spawnSync(process.execPath, [pos.astroBin, "build"], {
        cwd: pos.siteDir,
        env,
        encoding: "utf8",
      });
      assert.equal(posBuild.status, 0, `server-only import build failed: ${posBuild.stderr || posBuild.stdout}`);
      assert.match(fs.readFileSync(path.join(pos.siteDir, "dist", "server-probe.txt"), "utf8"), /^ok:Suntory Shared PoC/);
    } finally {
      fs.rmSync(pos.siteDir, { recursive: true, force: true });
    }

    // 2. Negative controls: canonical and ?raw client imports fail closed in real astro build
    for (const [label, spec] of [
      ["canonical", "suntory-theme/config"],
      ["exported-query-raw", "suntory-theme/config?raw"],
      ["internal-query-raw", "suntory-theme/src/config.js?raw"],
    ]) {
      const neg = prepareConsumerSite();
      try {
        fs.writeFileSync(
          path.join(neg.siteDir, "src", "pages", "client-probe.astro"),
          `---\n---\n<html><body><script>import cfg from ${JSON.stringify(spec)}; console.log(cfg);</script></body></html>\n`,
        );
        const negBuild = spawnSync(process.execPath, [neg.astroBin, "build"], {
          cwd: neg.siteDir,
          env,
          encoding: "utf8",
        });
        const out = `${negBuild.stdout}\n${negBuild.stderr}`;
        assert.notEqual(negBuild.status, 0, `${label} client import (${spec}) must fail astro build`);
        assert.match(out, /CONFIG_CLIENT_IMPORT_BOUNDARY/, `${label} missing CONFIG_CLIENT_IMPORT_BOUNDARY`);
        assert.match(out, /boundary=server-only-config/, `${label} missing boundary=server-only-config`);
      } finally {
        fs.rmSync(neg.siteDir, { recursive: true, force: true });
      }
    }
    return "real astro build verified server-only positive control and canonical + ?raw client-boundary rejection";
  });

  // ------------------------------------------------------------------ negative controls
  await check("NEG-unknown-key-redacted", () => {
    const root = tempRoot();
    writeConfig(root, baseConfig('unknownKey: "SUPER_SECRET_VALUE"\n'));
    assert.throws(
      () => loadSiteConfig({ root }),
      (error) =>
        error instanceof ConfigError &&
        error.code === "CONFIG_UNKNOWN_KEY" &&
        !error.message.includes("SUPER_SECRET_VALUE"),
    );
    return "unknown key fails closed without echoing the value";
  });

  await check("G-P11-31b-secret-env-not-projected", () => {
    const root = tempRoot();
    writeConfig(root, baseConfig());
    const secret = "SECRET_ENV_VALUE_9f3c";
    const prior = process.env.SUNTORY_SECRET_TOKEN;
    process.env.SUNTORY_SECRET_TOKEN = secret;
    try {
      const loaded = loadSiteConfig({ root });
      const projection = publicProjection(loaded, {
        site: "https://example.test/",
        base: "/",
        isProd: true,
      });
      assert.equal(JSON.stringify(projection).includes(secret), false);
    } finally {
      if (prior === undefined) delete process.env.SUNTORY_SECRET_TOKEN;
      else process.env.SUNTORY_SECRET_TOKEN = prior;
    }
    return "process.env secret value never reaches publicProjection";
  });

  // ------------------------------------------------------------------ C2 override parity
  await check("PARITY-C2-removed-key", async () => {
    const c2 = await loadC2Config();
    const root = tempRoot();
    writeConfig(root, baseConfig("removed:\n  music:\n    enable: true\n"));
    assert.throws(
      () => c2.loadSiteConfig({ root }),
      (error) =>
        error.code === "CONFIG_REMOVED_KEY" && error.message.includes("removed.music.enable"),
    );
    return "C2 override fails closed naming the removed key";
  });

  await check("PARITY-C2-deprecated-key", async () => {
    const c2 = await loadC2Config();
    const root = tempRoot();
    writeConfig(root, baseConfig("legacyComments: true\n"));
    const loaded = c2.loadSiteConfig({ root });
    const joined = (loaded.deprecations ?? []).join("\n");
    assert.match(joined, /\[CONFIG_DEPRECATED_KEY\].*path=legacyComments replacement=none/);
    assert.equal(joined.includes("features.comments"), false);
    return "C2 override warns to remove ignored legacyComments";
  });

  await check("PARITY-C2-feedLimit-single-warning", async () => {
    const c2 = await loadC2Config();
    const root = tempRoot();
    writeConfig(root, baseConfig("feedLimit: 15\n"));
    const loaded = c2.loadSiteConfig({ root });
    assert.equal(loaded.feeds.maxItems, 15);
    assert.equal(loaded.deprecations.length, 1);
    assert.match(loaded.deprecations[0], /path=feedLimit replacement=feeds\.maxItems/);
    return "C2 feedLimit maps directly to feeds.maxItems with one canonical warning";
  });

  await check("PARITY-C2-blank-legacy-aliases", async () => {
    const c2 = await loadC2Config();
    const root = tempRoot();
    writeConfig(root, baseConfig("pageSize:\nfeedLimit:\n"));
    const loaded = c2.loadSiteConfig({ root });
    assert.equal(loaded.archive.pageSize, 10);
    assert.equal(loaded.feeds.maxItems, 20);
    assert.equal(loaded.deprecations.length, 2);
    return "C2 blank pageSize/feedLimit warn and keep defaults";
  });

  await check("PARITY-C2-prod-fail-closed", async () => {
    const c2 = await loadC2Config();
    const root = tempRoot();
    writeConfig(root, baseConfig("devPrivatePreview: true\n"));
    const loaded = c2.loadSiteConfig({ root });
    const projection = c2.publicProjection(loaded, {
      site: "https://example.test/",
      base: "/",
      isProd: true,
    });
    assert.deepEqual(projection.preview, { private: false });
    return "C2 override keeps private preview fail-closed in production";
  });

  await check("PARITY-C2-tax-collision", async () => {
    const c2 = await loadC2Config();
    const root = tempRoot();
    writeConfig(
      root,
      baseConfig(
        "taxonomies:\n  tags:\n    alpha-topic:\n      slug: { en: shared-slug }\n    beta-topic:\n      slug: { en: shared-slug }\n",
      ),
    );
    assert.throws(
      () => c2.loadSiteConfig({ root }),
      (error) =>
        error.code === "CONFIG_TERM_SLUG_COLLISION" &&
        error.message.includes("alpha-topic") &&
        error.message.includes("beta-topic") &&
        error.message.includes("shared-slug"),
    );
    return "C2 override rejects the same-locale collision";
  });

  await check("PARITY-C2-tax-reserved", async () => {
    const c2 = await loadC2Config();
    const root = tempRoot();
    writeConfig(
      root,
      baseConfig("taxonomies:\n  tags:\n    topic-one:\n      slug: { en: tags }\n"),
    );
    assert.throws(
      () => c2.loadSiteConfig({ root }),
      (error) =>
        error.code === "CONFIG_TERM_RESERVED" &&
        error.message.includes("topic-one") &&
        error.message.includes("tags"),
    );
    return "C2 override rejects the reserved segment";
  });

  await check("PARITY-C2-tax-fallback-collision-and-reserved", async () => {
    const c2 = await loadC2Config();
    const root1 = tempRoot();
    writeConfig(
      root1,
      baseConfig(
        "taxonomies:\n  tags:\n    machine-learning:\n      slug: { en: ai }\n    ai: {}\n",
      ),
    );
    assert.throws(
      () => c2.loadSiteConfig({ root: root1 }),
      (error) =>
        error.code === "CONFIG_TERM_SLUG_COLLISION" &&
        error.message.includes("machine-learning") &&
        error.message.includes("ai"),
    );
    const root2 = tempRoot();
    writeConfig(root2, baseConfig("taxonomies:\n  tags:\n    admin: {}\n"));
    assert.throws(
      () => c2.loadSiteConfig({ root: root2 }),
      (error) => error.code === "CONFIG_TERM_RESERVED" && error.message.includes("admin"),
    );
    return "C2 override rejects fallback slug collisions and reserved term IDs";
  });

  await check("HARNESS-preserves-installed-astro", () => {
    const fakeTheme = tempRoot("cfgdiag-fake-theme-");
    const overrideNm = tempRoot("cfgdiag-override-nm-");
    fs.writeFileSync(
      path.join(fakeTheme, "package.json"),
      JSON.stringify({ name: "suntory-theme", version: "0.0.0-test", dependencies: { yaml: "2.9.1" } }),
    );
    fs.mkdirSync(path.join(fakeTheme, "node_modules", "yaml"), { recursive: true });
    fs.writeFileSync(
      path.join(fakeTheme, "node_modules", "yaml", "package.json"),
      JSON.stringify({ name: "yaml", version: "2.9.1" }),
    );
    const realAstroManifest = {
      name: "astro",
      version: "7.4.13",
      type: "module",
      exports: { ".": "./dist/index.js", "./zod": "./dist/zod.js" },
    };
    fs.mkdirSync(path.join(fakeTheme, "node_modules", "astro"), { recursive: true });
    fs.writeFileSync(
      path.join(fakeTheme, "node_modules", "astro", "package.json"),
      JSON.stringify(realAstroManifest, null, 2),
    );
    fs.mkdirSync(path.join(overrideNm, "astro"), { recursive: true });
    fs.writeFileSync(
      path.join(overrideNm, "astro", "package.json"),
      JSON.stringify(realAstroManifest, null, 2),
    );
    const prior = process.env.SUNTORY_HARNESS_NODE_MODULES;
    process.env.SUNTORY_HARNESS_NODE_MODULES = overrideNm;
    try {
      const info = ensureHarnessDeps(fakeTheme, { silent: true });
      assert.equal(info.astroZodSource, "real");
      const after = JSON.parse(
        fs.readFileSync(path.join(fakeTheme, "node_modules", "astro", "package.json"), "utf8"),
      );
      assert.equal(after.version, "7.4.13");
      assert.equal(after.exports["."], "./dist/index.js");
    } finally {
      if (prior === undefined) delete process.env.SUNTORY_HARNESS_NODE_MODULES;
      else process.env.SUNTORY_HARNESS_NODE_MODULES = prior;
    }
    return "theme-local installed Astro is never overwritten even when override dir also has Astro";
  });

  const reportIndex = process.argv.indexOf("--report");
  if (reportIndex !== -1) {
    const reportPath = process.argv[reportIndex + 1];
    const tsv = results
      .slice()
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((row) => `${row.id}\t${row.verdict}\t${row.detail.replaceAll("\t", " ")}`)
      .join("\n");
    fs.writeFileSync(reportPath, `${tsv}\n`);
    log(`REPORT ${reportPath}`);
  }

  const passed = results.length - failed;
  log(`SUMMARY ${passed}/${results.length} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error(`FATAL ${String(error?.stack ?? error)}`);
  process.exit(1);
});
