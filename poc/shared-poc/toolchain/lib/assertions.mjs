// TSV assertion recorder shared across harnesses (PASS / FAIL / NOT_VERIFIED / INCOMPLETE).

export function esc(value) {
  return String(value ?? "-").replace(/[\t\n]/g, " ");
}

export function createAssertionWriter(stream) {
  const write = (status, id, detail, evidence) => {
    stream.push([status, id, esc(detail), esc(evidence)].join("\t") + "\n");
  };
  return {
    init(header = "status\tid\tdetail\tevidence\n") {
      stream.length = 0;
      stream.push(header);
    },
    pass: (id, detail, evidence) => write("PASS", id, detail, evidence),
    fail: (id, detail, evidence) => write("FAIL", id, detail, evidence),
    notVerified: (id, detail, evidence) => write("NOT_VERIFIED", id, detail, evidence),
    incomplete: (id, detail, evidence) => write("INCOMPLETE", id, detail, evidence),
  };
}

/** Aggregate mandatory rows — missing ids fail closed (never silent PASS). */
export function requireMandatoryRows(tsvText, mandatoryIds) {
  const seen = new Set();
  for (const line of tsvText.split("\n")) {
    if (!line.trim() || line.startsWith("status")) continue;
    const [status, id] = line.split("\t");
    if (mandatoryIds.includes(id)) seen.add(id);
    if (status === "PASS" && mandatoryIds.includes(id)) seen.add(id);
  }
  const missing = mandatoryIds.filter((id) => !seen.has(id));
  return { ok: missing.length === 0, missing };
}

export function parseAssertionTsv(tsvText) {
  const rows = [];
  for (const line of tsvText.split("\n")) {
    if (!line.trim() || line.startsWith("status")) continue;
    const parts = line.split("\t");
    rows.push({ status: parts[0], id: parts[1], detail: parts[2] ?? "", evidence: parts[3] ?? "" });
  }
  return rows;
}