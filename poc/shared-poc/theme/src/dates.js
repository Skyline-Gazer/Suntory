// Deterministic build clock and site-timezone date semantics.
// Bare dates are interpreted in the site timezone; explicit timestamps preserve their instant.
// Invalid calendar dates are rejected rather than normalized by Date.
const BARE_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const EXPLICIT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:?\d{2})$/;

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

function isValidCalendarDate(year, month, day) {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= lastDay;
}

function isValidTime(hour, minute, second, offset) {
  if (hour > 23 || minute > 59 || second > 59) return false;
  if (offset === "Z") return true;
  const digits = offset.slice(1).replace(":", "");
  return Number(digits.slice(0, 2)) <= 23 && Number(digits.slice(2, 4)) <= 59;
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
    if (!isValidCalendarDate(Number(year), Number(month), Number(day))) {
      throw new DateError("TIME_INVALID", value, "use a valid calendar date");
    }
    // endOfDay is the exclusive boundary at the start of the next local day,
    // so the entry stays valid through the whole named day.
    return endOfDay
      ? zonedToUtc(Number(year), Number(month), Number(day) + 1, 0, 0, 0, 0, timeZone)
      : zonedToUtc(Number(year), Number(month), Number(day), 0, 0, 0, 0, timeZone);
  }
  if (!/^\d{4}-\d{2}-\d{2}/.test(value)) {
    throw new DateError("TIME_INVALID", value, "use YYYY-MM-DD or an explicit ISO timestamp");
  }
  const explicit = EXPLICIT.exec(value);
  if (!explicit) {
    throw new DateError("TIME_AMBIGUOUS", value, "add Z or an explicit offset; a bare local timestamp is ambiguous");
  }
  const [, year, month, day, hour, minute, second = "0", , offset] = explicit;
  if (!isValidCalendarDate(Number(year), Number(month), Number(day)) || !isValidTime(Number(hour), Number(minute), Number(second), offset)) {
    throw new DateError("TIME_INVALID", value, "use a valid calendar date and time");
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
