const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

/** Strict positive integer: rejects parseInt tail garbage, non-integers, Infinity and any
 * value above MAX_SAFE_INTEGER (both numeric and decimal-string paths — BigInt guard
 * catches precision loss like "9007199254740993" which Number.parseInt silently rounds). */
export function parseStrictPositiveInt(value) {
  if (typeof value === "number") {
    return Number.isSafeInteger(value) && value >= 1 ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^[1-9]\d*$/.test(trimmed)) return null;
    const big = BigInt(trimmed);
    return big <= MAX_SAFE_BIGINT ? Number(big) : null;
  }
  return null;
}