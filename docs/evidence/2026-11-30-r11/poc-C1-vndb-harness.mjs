// PoC-C harness: mock VNDB API + remote image, then run the REAL generate-vndb-covers.ts unmodified.
import { writeFileSync } from "node:fs";

const PNG = Buffer.from(
	"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
	"base64",
);

const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init = {}) => {
	const url = String(input instanceof URL ? input : input?.url ?? input);
	if (url.includes("/ulist")) {
		console.log("[mock] ulist POST ->", url);
		return new Response(
			JSON.stringify({
				results: [
					{ id: "../../R11-PWN", vn: { id: "v17", image: { url: "https://r11-fixture.invalid/cover.png" } } },
				],
				more: false,
			}),
			{ status: 200, headers: { "content-type": "application/json" } },
		);
	}
	if (url.includes("r11-fixture.invalid")) {
		console.log("[mock] image GET ->", url);
		return new Response(PNG, { status: 200, headers: { "content-type": "image/png" } });
	}
	return realFetch(input, init);
};

console.log("cwd:", process.cwd());
await import("../prod/node_modules/tsx/dist/loader.mjs").catch(() => {});
await import("./scripts/generate-vndb-covers.ts");
console.log("[harness] script finished");
