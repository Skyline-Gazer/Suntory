import fs from "node:fs";
import path from "node:path";

const LEGACY_MIRROR_MARKERS = [/:::+\s*container/i, /:::+\s*details/i];

/** OUT-0266 legacy fail-closed negative control (build surface). */
export function evaluateOut0266({ buildExit, buildLog }) {
  const log = buildLog ?? "";
  const legacy = /\[LEGACY_ENCRYPTED_FAIL_CLOSED\]/.test(log);
  if (buildExit === 0) {
    return { outcomeId: "OUT-0266", verdict: "FAIL", detail: "build exited 0; protected input must fail closed" };
  }
  if (legacy) {
    return { outcomeId: "OUT-0266", verdict: "PASS", detail: `build exit=${buildExit} with LEGACY_ENCRYPTED_FAIL_CLOSED` };
  }
  return { outcomeId: "OUT-0266", verdict: "NOT_VERIFIED", detail: "build failed without legacy fail-closed diagnostic" };
}

/**
 * RC-11 non-legacy mirror probe: when build succeeds, mirror `.md` outputs must not
 * retain legacy container directives (observes downstream non-legacy surfaces).
 */
export function probeNonLegacyMirrors(distDir) {
  const dist = path.resolve(distDir);
  if (!fs.existsSync(dist)) return { ok: false, code: "MISSING_DIST", legacyHits: [] };
  const legacyHits = [];
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const abs = path.join(dir, name);
      const st = fs.lstatSync(abs);
      if (st.isDirectory()) walk(abs);
      else if (name.endsWith(".md")) {
        const body = fs.readFileSync(abs, "utf8");
        for (const re of LEGACY_MIRROR_MARKERS) {
          if (re.test(body)) legacyHits.push(path.relative(dist, abs));
        }
      }
    }
  };
  walk(dist);
  return { ok: legacyHits.length === 0, legacyHits, observedSurface: "mirror" };
}

export function evaluateRc11({ buildExit, buildLog, distDir }) {
  const out0266 = evaluateOut0266({ buildExit, buildLog });
  if (buildExit !== 0) {
    return { rc11: "LEGACY_FAIL_CLOSED_PRESERVED", out0266, mirror: null };
  }
  const mirror = probeNonLegacyMirrors(distDir);
  return {
    rc11: mirror.ok ? "NON_LEGACY_MIRROR_OK" : "LEGACY_MIRROR_MARKERS_FOUND",
    out0266,
    mirror,
  };
}