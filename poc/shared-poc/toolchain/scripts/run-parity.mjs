#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { evaluateOut0488 } from "../lib/out-0488.mjs";
import { verifyFrozenDigest } from "../lib/digest.mjs";
import { POC5_C1_SHA256 } from "../lib/consumer-runner.mjs";
import { assertFeedIdentity } from "../lib/feed-assert.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");

function gitShow(refPath) {
  return execFileSync("git", ["-C", REPO, "show", refPath], { encoding: "utf8" });
}

export function runParityChecks() {
  const results = [];

  const tgz = path.join(REPO, "poc/shared-poc/artifacts/suntory-theme-0.0.0-poc.5.tgz");
  const sp01 = verifyFrozenDigest(tgz, POC5_C1_SHA256);
  results.push({ id: "SP-01-frozen-c1-digest", ok: sp01.ok, detail: sp01 });

  const sp08Row = gitShow("origin/sp-08-poc:evidence/sp-08/outcomes/npm.tsv")
    .split("\n")
    .find((l) => l.startsWith("OUT-0488"));
  const expectedVerdict = sp08Row?.split("\t")[5] ?? "FAIL";
  const diagC1 = gitShow("origin/sp-08-poc:evidence/sp-08/logs/50-removed-key-build-c1-npm.log");
  const diagC2 = gitShow("origin/sp-08-poc:evidence/sp-08/logs/50-removed-key-build-c2-npm.log");
  const out488 = evaluateOut0488({
    removedKeys: ["removed.music.enable", "removed.gallery.enable"],
    removedBuildExitC1: 1,
    removedBuildExitC2: 1,
    diagnosticC1: diagC1,
    diagnosticC2: diagC2,
  });
  results.push({
    id: "SP-08-OUT-0488",
    ok: out488.verdict === expectedVerdict,
    expected: expectedVerdict,
    observed: out488.verdict,
    detail: out488.detail,
  });

  const sp05Row389 = gitShow("origin/sp-05-poc:evidence/sp-05/outcomes/feed-migration-diag.tsv")
    .split("\n")
    .find((l) => l.startsWith("OUT-0389"));
  const observedGuid = /guid=(\S+)/.exec(sp05Row389 ?? "")?.[1];
  const scratch = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "scratch");
  fs.mkdirSync(scratch, { recursive: true });
  const legacyDir = fs.mkdtempSync(path.join(scratch, "parity-legacy-"));
  fs.writeFileSync(
    path.join(legacyDir, "rss.xml"),
    `<rss><channel><item><guid isPermaLink="false">${observedGuid ?? "urn:suntory:post:feed-legacy-guid:en"}</guid></item></channel></rss>`,
  );
  const legacyFeed = assertFeedIdentity({
    distDir: legacyDir,
    declaredId: "feed-legacy-guid",
    locale: "en",
  });
  results.push({
    id: "SP-05-OUT-0389-legacy-parity",
    ok: legacyFeed.ok === false && legacyFeed.code === "LEGACY_URN_NAMESPACE",
    observedGuid,
    legacyFeed,
  });

  const okDir = fs.mkdtempSync(path.join(scratch, "parity-ok-"));
  fs.mkdirSync(path.join(okDir, "ja"), { recursive: true });
  fs.writeFileSync(
    path.join(okDir, "rss.xml"),
    '<rss><channel><item><guid isPermaLink="false">urn:post:feed-stable-en:en</guid></item></channel></rss>',
  );
  fs.writeFileSync(
    path.join(okDir, "ja", "rss.xml"),
    '<rss><channel><item><guid isPermaLink="false">urn:post:hello-world:ja</guid></item></channel></rss>',
  );
  results.push({
    id: "SP-05-feed-default-locale-pass",
    ok: assertFeedIdentity({ distDir: okDir, declaredId: "feed-stable-en", locale: "en" }).ok === true,
  });
  results.push({
    id: "SP-05-feed-non-default-locale-pass",
    ok: assertFeedIdentity({ distDir: okDir, declaredId: "hello-world", locale: "ja", defaultLocale: "en" }).ok === true,
  });
  fs.rmSync(legacyDir, { recursive: true, force: true });
  fs.rmSync(okDir, { recursive: true, force: true });

  const allOk = results.every((r) => r.ok);
  return { ok: allOk, results };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const report = runParityChecks();
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}