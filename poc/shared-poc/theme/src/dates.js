// Deterministic build clock and site-timezone date semantics.
// Bare dates are interpreted in the site timezone; explicit timestamps preserve their instant.
const BARE_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const EXPLICIT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/;

export class DateError extends Error {
  constructor(code, value, fix) {
    super(`[${code}] value=${value} fix=${fix}`);
    this.name = "DateError";
    this.code = code;
  }
}

export function validateTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

function offsetMs(date, timeZone) {
  // Intl parts have second resolution; truncate so a fractional second does not
  // leak into the offset and shift end-of-day instants.
  const whole = new Date(Math.floor(date.getTime() / 1000) * 1000);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(whole)
      .map((part) => [part.type, part.value]),
  );
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
  return asUtc - whole.getTime();
}

function zonedToUtc(year, month, day, hour, minute, second, millisecond, timeZone) {
  const wall = Date.UTC(year, month - 1, day, hour, minute, second, millisecond);
  let guess = wall;
  for (let index = 0; index < 3; index += 1) {
    const offset = offsetMs(new Date(guess), timeZone);
    const next = wall - offset;
    if (next === guess) break;
    guess = next;
  }
  return new Date(guess);
}

export function parseInstant(value, { timeZone = "UTC", endOfDay = false } = {}) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new DateError("TIME_INVALID", String(value), "use YYYY-MM-DD or an ISO timestamp with Z/offset");
  }
  const bare = BARE_DATE.exec(value);
  if (bare) {
    const [, year, month, day] = bare;
    // endOfDay is the exclusive boundary at the start of the next local day,
    // so the entry stays valid through the whole named day.
    return endOfDay
      ? zonedToUtc(Number(year), Number(month), Number(day) + 1, 0, 0, 0, 0, timeZone)
      : zonedToUtc(Number(year), Number(month), Number(day), 0, 0, 0, 0, timeZone);
  }
  if (!/^\d{4}-\d{2}-\d{2}/.test(value)) {
    throw new DateError("TIME_INVALID", value, "use YYYY-MM-DD or an explicit ISO timestamp");
  }
  if (!EXPLICIT.test(value)) {
    throw new DateError("TIME_AMBIGUOUS", value, "add Z or an explicit offset; a bare local timestamp is ambiguous");
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new DateError("TIME_INVALID", value, "use a valid ISO timestamp");
  }
  return date;
}

export function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

export function formatRfc822(date) {
  return date.toUTCString();
}
