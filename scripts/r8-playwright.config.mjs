import config from "../playwright.config.ts";

export default {
	...config,
	testDir: "../tests",
	testMatch: "R8.spec.ts",
	webServer: { ...config.webServer, cwd: process.cwd() },
};
