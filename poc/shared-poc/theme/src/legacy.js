// Shared legacy protected/encrypted detector for build-time checks and render-time guards.
export const LEGACY_KEYS = ["password", "encrypted", "cipher"];
export const LEGACY_BODY = /:::\s*encrypt\b/i;

export function legacyMarker(data, body) {
  const key = LEGACY_KEYS.find((candidate) => Object.hasOwn(data ?? {}, candidate));
  if (key) return `metadata:${key}`;
  if (LEGACY_BODY.test(body ?? "")) return "body:::encrypt";
  return null;
}

export function legacyError(path, marker) {
  return `[LEGACY_ENCRYPTED_FAIL_CLOSED] path=${path} expected=no legacy protected/encrypted content actual=${marker} fix=reject or quarantine the entry; no decrypt, downgrade or publication is performed`;
}
