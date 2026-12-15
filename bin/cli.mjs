#!/usr/bin/env node
// Optional suntory-theme CLI (ICR-OD-14) — never required for astro dev/build.
const [cmd] = process.argv.slice(2);

if (cmd === "check" || cmd === undefined) {
	console.log(
		"suntory-theme check: validate the installed package with npm pack and docs/packaging-contract.md",
	);
	process.exit(0);
}

if (cmd === "init") {
	console.log(
		"suntory-theme init: copy the in-repo starter/ directory into a new site (see docs/consumer-install.md)",
	);
	process.exit(0);
}

console.error(`unknown command: ${cmd}`);
process.exit(2);