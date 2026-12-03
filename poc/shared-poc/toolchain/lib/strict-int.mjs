/** Strict positive integer: rejects parseInt tail garbage and non-integers. */
export function parseStrictPositiveInt(value) {
  if (typeof value === "number") {
    return Number.isInteger(value) && value >= 1 ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^[1-9]\d*$/.test(trimmed)) return null;
    return Number.parseInt(trimmed, 10);
  }
  return null;
}