#!/usr/bin/env node
import { validateProducerReport } from "./lib/ci-producers.mjs";

const report = JSON.parse(process.argv[2] ?? "{}", (key, value) => value);
const errors = validateProducerReport(report);
if (errors.length) {
	console.error(JSON.stringify({ ok: false, errors }, null, 2));
	process.exit(1);
}
console.log(
	JSON.stringify(
		{ ok: true, contexts: report.producers?.map((p) => p.name) },
		null,
		2,
	),
);
