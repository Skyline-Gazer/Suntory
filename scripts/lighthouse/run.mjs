import { execSync, spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const deviceArg = process.argv.find((arg) => arg.startsWith("--device="));
const device = deviceArg?.split("=")[1] === "mobile" ? "mobile" : "desktop";
const command = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

function killPort4321() {
	try {
		if (process.platform === "win32") {
			execSync(
				'powershell -Command "Get-NetTCPConnection -LocalPort 4321 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"',
				{ stdio: "ignore" },
			);
		}
	} catch {
		// ignore
	}
}

function run(args, env = {}) {
	return new Promise((resolve, reject) => {
		const child = spawn(command, args, {
			env: { ...process.env, ...env },
			stdio: "inherit",
			shell: process.platform === "win32",
		});
		child.on("error", reject);
		child.on("exit", (code, signal) => {
			if (signal) reject(new Error("Command terminated by " + signal));
			else if (code === 0) resolve();
			else reject(new Error("Command exited with code " + code));
		});
	});
}

async function waitForServer(url, timeoutMs = 20000) {
	const start = Date.now();
	while (Date.now() - start < timeoutMs) {
		try {
			const res = await fetch(url);
			if (res.ok || res.status === 200 || res.status === 304) {
				return true;
			}
		} catch {
			// not ready yet
		}
		await new Promise((r) => setTimeout(r, 200));
	}
	throw new Error(`Server failed to respond at ${url} within ${timeoutMs}ms`);
}

async function isPortServing(url) {
	try {
		await fetch(url, { signal: AbortSignal.timeout(2000) });
		return true;
	} catch {
		return false;
	}
}

function titleOf(html) {
	return /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1]?.trim() ?? "";
}

/** Title of the freshly built site, used to confirm the served page is ours. */
function distTitle() {
	const html = readFileSync(
		new URL("../../dist/index.html", import.meta.url),
		"utf8",
	);
	return titleOf(html);
}

async function servedTitle(url) {
	const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
	return titleOf(await res.text());
}

let server;
try {
	console.log("Building site for Lighthouse audit...");
	await run(["build"]);
	killPort4321();
	await run(["astro", "preview", "stop"]).catch(() => undefined);
	// Another project's server on 4321 would otherwise be audited in our name.
	if (await isPortServing("http://127.0.0.1:4321/")) {
		throw new Error(
			"Port 4321 is already serving another server; stop it and retry.",
		);
	}
	// Start the preview server without awaiting it: the server never exits on
	// its own, so awaiting it here would hang the whole audit forever.
	server = spawn(
		command,
		["astro", "preview", "--host", "127.0.0.1", "--port", "4321"],
		{ stdio: "inherit", shell: process.platform === "win32" },
	);
	server.on("error", () => undefined);
	await waitForServer("http://127.0.0.1:4321/");
	// Confirm the port really serves the dist we just built, not a stranger.
	const expectedTitle = distTitle();
	const actualTitle = await servedTitle("http://127.0.0.1:4321/");
	if (expectedTitle && actualTitle !== expectedTitle) {
		throw new Error(
			`Port 4321 serves unexpected content (title "${actualTitle}", expected "${expectedTitle}"); another server may own the port.`,
		);
	}
	console.log(
		`Preview server is running at http://127.0.0.1:4321/. Running Lighthouse CI (${device})...`,
	);
	await run(["exec", "lhci", "autorun", "--config=lighthouserc.cjs"], {
		LH_DEVICE: device,
	});
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
} finally {
	server?.kill();
	await run(["astro", "preview", "stop"]).catch(() => undefined);
	killPort4321();
}
