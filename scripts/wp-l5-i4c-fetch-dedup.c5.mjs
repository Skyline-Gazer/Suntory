import assert from "node:assert/strict";
import { createServer } from "node:http";
import { fetchWithDedup } from "../src/utils/fetch-dedup.ts";

const server = createServer((_req, res) => {
	res.writeHead(500);
	res.end("fail");
});

server.listen(0, "127.0.0.1", async () => {
	const { port } = server.address();
	const url = `http://127.0.0.1:${port}/bad`;
	let unhandled = 0;
	const onUnhandled = () => {
		unhandled += 1;
	};
	process.on("unhandledRejection", onUnhandled);
	try {
		try {
			await fetchWithDedup(url);
			console.error("expected rejection");
			process.exitCode = 1;
		} catch {
			// caller still receives the rejection
		}
		await new Promise((r) => setTimeout(r, 200));
		if (unhandled !== 0) {
			console.error(`C5 assertion failed: unhandled=${unhandled}, expected 0`);
			process.exitCode = 1;
		}
	} finally {
		process.off("unhandledRejection", onUnhandled);
		server.close();
	}
});
server.on("error", (err) => {
	console.error(err);
	process.exitCode = 1;
});