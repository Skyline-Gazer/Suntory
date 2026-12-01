import { publicationOf } from "suntory-theme/publication";

const base = { site: { timeZone: "Asia/Tokyo" }, isProd: true, preview: { private: false } };
const entry = (data) => ({
  data: {
    title: "x",
    description: "",
    tags: [],
    draft: false,
    private: false,
    unlisted: false,
    noindex: false,
    ...data,
  },
});

const cases = [
  ["before tokyo midnight", "2020-01-01T14:30:00Z", entry({ published: "2020-01-02" }), "html", false],
  ["after tokyo midnight", "2020-01-01T15:30:00Z", entry({ published: "2020-01-02" }), "html", true],
  ["before end-of-day expiry", "2020-01-02T14:59:59.999Z", entry({ published: "2020-01-01", expiresAt: "2020-01-02" }), "html", true],
  ["at end-of-day expiry", "2020-01-02T15:00:00Z", entry({ published: "2020-01-01", expiresAt: "2020-01-02" }), "html", false],
  ["noindex discovery", "2020-02-01T00:00:00Z", entry({ published: "2020-01-01", noindex: true }), "list", false],
  ["unlisted discovery", "2020-02-01T00:00:00Z", entry({ published: "2020-01-01", unlisted: true }), "list", false],
  ["private html", "2020-02-01T00:00:00Z", entry({ published: "2020-01-01", private: true }), "html", false],
];

let fail = 0;
for (const [name, instant, data, surface, expected] of cases) {
  const actual = publicationOf(data, { ...base, buildInstant: instant })[surface];
  if (actual !== expected) {
    console.error("FAIL", name, surface, actual, expected);
    fail += 1;
  } else console.log("PASS", name, surface, actual);
}
process.exit(fail ? 1 : 0);
