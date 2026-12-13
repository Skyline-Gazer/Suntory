import assert from "node:assert/strict";
import { createServer } from "node:http";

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
		const base = fetch(url).then((r) => {
			if (!r.ok) throw new Error("Failed to fetch");
			return r.json();
		});
		base.finally(() => {});
		let rejected = false;
		try {
			await base;
		} catch {
			rejected = true;
		}
		assert.equal(rejected, true);
		await new Promise((r) => setTimeout(r, 200));
		if (unhandled !== 1) {
			console.error(
				`C5 negative assertion failed: unhandled=${unhandled}, expected 1`,
			);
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
