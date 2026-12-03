import fs from "node:fs";
import path from "node:path";

const LEGACY_ENCRYPTED = /\[LEGACY_ENCRYPTED_FAIL_CLOSED\]/;
const LEGACY_MIRROR_MARKERS = [/:::+\s*container/i, /:::+\s*details/i];
export const LEGACY_KEYS = ["password", "encrypted", "cipher", "passwordHint"];
const LEGACY_BODY_ENCRYPT = /:::\s*encrypt\b/gi;

/** OUT-0266: legacy encrypted metadata must fail closed on build surface. */
export function evaluateOut0266({ buildExit, buildLog }) {
  const log = buildLog ?? "";
  if (buildExit === 0) {
    return { outcomeId: "OUT-0266", verdict: "FAIL", detail: "build exited 0; protected legacy input must fail closed" };
  }
  if (LEGACY_ENCRYPTED.test(log)) {
    return { outcomeId: "OUT-0266", verdict: "PASS", detail: `build exit=${buildExit} with LEGACY_ENCRYPTED_FAIL_CLOSED` };
  }
  return { outcomeId: "OUT-0266", verdict: "NOT_VERIFIED", detail: "build failed without legacy fail-closed diagnostic" };
}

/** Strip theme legacy.js trigger fields (LEGACY_KEYS + ::: encrypt blocks). */
export function deriveNonLegacyMirrorFixture(legacyMarkdown) {
  let content = legacyMarkdown;
  for (const key of LEGACY_KEYS) {
    content = content.replace(new RegExp(`^${key}:.*$`, "gm"), "");
    content = content.replace(new RegExp(`^\\s+${key}:.*$`, "gm"), "");
  }
  content = content.replace(LEGACY_BODY_ENCRYPT, "");
  content = content.replace(/^:::+\s*encrypt[^\n]*\n?/gim, "");
  const legacyMarker =
    LEGACY_KEYS.some((k) => new RegExp(`\\b${k}:`, "i").test(content)) || LEGACY_BODY_ENCRYPT.test(content);
  const hadLegacy = LEGACY_KEYS.some((k) => new RegExp(`\\b${k}:`, "i").test(legacyMarkdown)) || LEGACY_BODY_ENCRYPT.test(legacyMarkdown);
  return { content, hadLegacyPassword: hadLegacy, nonLegacy: !legacyMarker };
}

/** Observe downstream mirror / markdown surfaces after a successful non-legacy build. */
export function observeMirrorSurfaces(distDir, { slug, forbiddenLegacyMarkers = true } = {}) {
  const dist = path.resolve(distDir);
  if (!fs.existsSync(dist)) {
    return { ok: false, code: "MISSING_DIST", mirrors: [], out0360Observed: false, surfaceCount: 0 };
  }
  const mirrors = [];
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const abs = path.join(dir, name);
      const st = fs.lstatSync(abs);
      if (st.isDirectory()) walk(abs);
      else if (name.endsWith(".md")) {
        const body = fs.readFileSync(abs, "utf8");
        const legacy = forbiddenLegacyMarkers && LEGACY_MIRROR_MARKERS.some((re) => re.test(body));
        const carriesSlug = slug ? body.includes(slug) || abs.includes(slug) : true;
        mirrors.push({ path: path.relative(dist, abs), legacy, carriesSlug });
      }
    }
  };
  walk(dist);
  const legacyHits = mirrors.filter((m) => m.legacy);
  const out0360Observed = mirrors.some((m) => m.carriesSlug && !m.legacy);
  const ok = legacyHits.length === 0 && out0360Observed;
  return {
    ok,
    legacyHits: legacyHits.map((m) => m.path),
    mirrors,
    out0360Observed,
    surfaceCount: mirrors.length,
  };
}

export function evaluateRc11({ legacyBuild, nonLegacyBuild, distDir, slug = "expired-protected" }) {
  const out0266 = evaluateOut0266({
    buildExit: legacyBuild.exitCode,
    buildLog: legacyBuild.log,
  });
  if (legacyBuild.exitCode !== 0) {
    const mirror =
      nonLegacyBuild.exitCode === 0
        ? observeMirrorSurfaces(distDir, { slug })
        : { ok: false, out0360Observed: false, code: "NON_LEGACY_BUILD_FAILED" };
    const mirrorPass = mirror.ok === true && mirror.out0360Observed === true;
    return {
      rc11: mirrorPass ? "NON_LEGACY_MIRROR_OK" : "NON_LEGACY_BUILD_OR_MIRROR_FAILED",
      out0266,
      mirror,
      variant: "legacy_fail_closed_plus_non_legacy_probe",
    };
  }
  return {
    rc11: "LEGACY_FAIL_OPEN",
    out0266,
    mirror: null,
    variant: "legacy_must_not_pass",
  };
}