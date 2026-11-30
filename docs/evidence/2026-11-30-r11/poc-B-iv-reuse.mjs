// PoC-B: deterministic salt/IV reuse across builds of the same article (AES-256-GCM).
// Uses the REAL production crypto-utils.ts, unmodified.
import { encryptContent } from "../prod/src/utils/crypto-utils.ts";

const PW = "r11pocpass1"; // synthetic fixture password
const SLUG = "encrypted-blank-desc";

const ct1 = Buffer.from(encryptContent("R11POC-PLAINTEXT-ONE-alpha", PW, SLUG), "base64");
const ct2 = Buffer.from(encryptContent("R11POC-PLAINTEXT-TWO-beta", PW, SLUG), "base64");

const SALT = 16, IV = 12, TAG = 16;
const salt1 = ct1.subarray(0, SALT), iv1 = ct1.subarray(SALT, SALT + IV);
const salt2 = ct2.subarray(0, SALT), iv2 = ct2.subarray(SALT, SALT + IV);
const body1 = ct1.subarray(SALT + IV + TAG);
const body2 = ct2.subarray(SALT + IV + TAG);

const ct3 = Buffer.from(encryptContent("R11POC-OTHER-SLUG", PW, "different-slug"), "base64");

console.log("salt1==salt2:", salt1.equals(salt2), " iv1==iv2:", iv1.equals(iv2));
console.log("salt3 differs from salt1:", !salt1.equals(ct3.subarray(0, SALT)));

// Keystream recovery: ct = pt XOR KS; KS = ct1 XOR pt1 -> pt2 = ct2 XOR KS
const ks = Buffer.alloc(body1.length);
for (let i = 0; i < body1.length; i++) ks[i] = body1[i] ^ "R11POC-PLAINTEXT-ONE-alpha"[i] ^ 0; // length guard below
const pt1 = Buffer.from("R11POC-PLAINTEXT-ONE-alpha");
for (let i = 0; i < Math.min(ks.length, pt1.length); i++) ks[i] = body1[i] ^ pt1[i];
const recovered = Buffer.alloc(body2.length);
for (let i = 0; i < body2.length; i++) recovered[i] = body2[i] ^ (ks[i] ?? 0);
console.log("recovered without key:", JSON.stringify(recovered.toString("utf8")));
console.log("VERDICT: nonce reuse across versions leaks plaintext XOR (GCM keystream reuse)");
