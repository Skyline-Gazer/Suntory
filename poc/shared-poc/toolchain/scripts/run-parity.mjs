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

  const sp05Frozen = gitShow("origin/sp-05-poc:evidence/sp-05/frozen-rows/expected-outcomes-SP-05.tsv")
    .split("\n")
    .find((l) => l.startsWith("OUT-0408"));
  const sp05Diag = gitShow("origin/sp-05-poc:evidence/sp-05/outcomes/feed-migration-diag.tsv")
    .split("\n")
    .find((l) => l.startsWith("OUT-0389"));
  results.push({
    id: "SP-05-feed-grammar",
    ok: sp05Frozen?.includes("urn:post:<declaredId>") === true && sp05Diag?.includes("expected=urn:post:feed-legacy-guid") === true,
    detail: { sp05Frozen, sp05Diag },
  });

  const scratch = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "scratch");
  fs.mkdirSync(scratch, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(scratch, "parity-"));
  fs.writeFileSync(
    path.join(tmp, "rss.xml"),
    `<rss><channel><item><guid isPermaLink="false">urn:suntory:post:feed-stable-en:en</guid></item></channel></rss>`,
  );
  const feed = assertFeedIdentity({ distDir: tmp, declaredId: "feed-stable-en", locale: "en" });
  results.push({
    id: "SP-05-legacy-namespace-reject",
    ok: feed.ok === false && feed.code === "LEGACY_URN_NAMESPACE",
    feed,
  });
  fs.rmSync(tmp, { recursive: true, force: true });

  const allOk = results.every((r) => r.ok);
  return { ok: allOk, results };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const report = runParityChecks();
  console.log(JSON.stringify(report, null, 2));
  process.exit(report.ok ? 0 : 1);
}