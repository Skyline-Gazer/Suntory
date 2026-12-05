// Shared legacy protected/encrypted detector for build-time checks and render-time guards.
import { diagSafe } from "./identity.js";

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

const LEGACY_GALLERY_FILES = new Set(["urls.txt", "metadata.json", "cover.svg", "cover.jpg", "cover.png"]);

export function legacyGalleryWarn(albumDir) {
  return `[LEGACY_GALLERY_QUARANTINE] path=${diagSafe(albumDir)} expected=no legacy album manifest actual=legacy gallery tree fix=remove or migrate the album; per-entry WARN only — content is not published`;
}

export function isLegacyGalleryDirectory(dirPath, entries) {
  const names = new Set(entries);
  return names.has("urls.txt") && names.has("metadata.json");
}

export { LEGACY_GALLERY_FILES };
