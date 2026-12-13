import base from "../playwright.config.ts";

const { projects: _projects, testDir: _td, testMatch: _tm, ...shared } = base;

export default {
	...shared,
	testDir: "../tests",
	testMatch: "R8.spec.ts",
	webServer: { ...base.webServer, cwd: process.cwd() },
};
