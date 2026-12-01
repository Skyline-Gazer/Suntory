import { parseInstant } from "suntory-theme/dates";

const cases = [
  ["2020-01-02", { timeZone: "UTC" }, "2020-01-02T00:00:00.000Z", null],
  ["2020-01-02", { timeZone: "Asia/Tokyo" }, "2020-01-01T15:00:00.000Z", null],
  ["2020-01-02T00:00:00Z", { timeZone: "Asia/Tokyo" }, "2020-01-02T00:00:00.000Z", null],
  ["2020-01-02", { timeZone: "Asia/Tokyo", endOfDay: true }, "2020-01-02T15:00:00.000Z", null],
  ["2020-01-02T00:00:00", { timeZone: "Asia/Tokyo" }, null, "TIME_AMBIGUOUS"],
  ["not-a-date", { timeZone: "UTC" }, null, "TIME_INVALID"],
  ["2026-02-30", { timeZone: "UTC" }, null, "TIME_INVALID"],
  ["2026-13-01", { timeZone: "UTC" }, null, "TIME_INVALID"],
  ["2026-02-29", { timeZone: "UTC" }, null, "TIME_INVALID"],
  ["2024-02-29", { timeZone: "UTC" }, "2024-02-29T00:00:00.000Z", null],
  ["2026-02-30T00:00:00Z", { timeZone: "UTC" }, null, "TIME_INVALID"],
  ["2026-03-08", { timeZone: "America/New_York" }, "2026-03-08T05:00:00.000Z", null],
  ["2026-11-01", { timeZone: "America/New_York" }, "2026-11-01T04:00:00.000Z", null],
];

let fail = 0;
for (const [value, options, expected, expectedError] of cases) {
  try {
    const actual = parseInstant(value, options).toISOString();
    if (expectedError || actual !== expected) {
      console.error("FAIL", value, JSON.stringify(options), actual, expected);
      fail += 1;
    } else console.log("PASS", value, JSON.stringify(options), actual);
  } catch (error) {
    if (error.code !== expectedError) {
      console.error("FAIL", value, JSON.stringify(options), error.code, expectedError);
      fail += 1;
    } else console.log("PASS", value, JSON.stringify(options), error.code);
  }
}
process.exit(fail ? 1 : 0);
