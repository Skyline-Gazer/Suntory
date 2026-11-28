import assert from "node:assert/strict";
import test from "node:test";
import {
	umamiConfig,
	resolveUmamiOptions,
} from "../src/config/umamiConfig.ts";

test("resolveUmamiOptions returns null while disabled", () => {
	assert.equal(resolveUmamiOptions({ ...umamiConfig, enable: false }), null);
});

test("resolveUmamiOptions returns null with neither share URL nor credentials", () => {
	assert.equal(resolveUmamiOptions({ ...umamiConfig, enable: true }), null);
});

test("resolveUmamiOptions keeps tracking-only configuration resolvable", () => {
	// `shareUrl` only drives the public share-stats UI; the visitor script
	// needs `websiteId` and `scriptUrl`. A tracking-only setup used to
	// resolve to null, silently injecting nothing despite the documented
	// role split.
	const resolved = resolveUmamiOptions({
		...umamiConfig,
		enable: true,
		websiteId: "website-x",
		scriptUrl: "https://umami.example.com/script.js",
	});
	assert.deepEqual(resolved, {
		shareUrl: undefined,
		websiteId: "website-x",
		scriptUrl: "https://umami.example.com/script.js",
	});
});

test("resolveUmamiOptions trims and drops incomplete credential pairs", () => {
	const halfCredentials = resolveUmamiOptions({
		...umamiConfig,
		enable: true,
		websiteId: " website-x ",
		scriptUrl: "   ",
	});
	assert.equal(halfCredentials, null);

	const resolved = resolveUmamiOptions({
		...umamiConfig,
		enable: true,
		shareUrl: " https://umami.example.com/share/abc ",
	});
	assert.deepEqual(resolved, {
		shareUrl: "https://umami.example.com/share/abc",
		websiteId: undefined,
		scriptUrl: undefined,
	});
});
