// WP-L5-I4B — F2 server-rendered TabNav markup (contract delta v1.1)
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeSvelteSsr, renderTabNavMarkup } from "./wp-l5-i4b-svelte-ssr.mjs";

const tabs = [
	{ id: "tab-a", name: "Tab A" },
	{ id: "tab-b", name: "Tab B" },
];

function openingTagForLabel(body, label) {
	const re = new RegExp(`<button([^>]*)>\\s*${label}\\b`);
	const match = body.match(re);
	assert.ok(match, `button for ${label}`);
	return match[1];
}

after(async () => {
	await closeSvelteSsr();
});

test("F2 active tab carries aria-current=true; inactive tabs carry none", async () => {
	const body = await renderTabNavMarkup({
		tabs,
		activeTab: "tab-a",
		onTabChange: () => {},
		useHash: false,
	});
	assert.equal((body.match(/aria-current="true"/g) ?? []).length, 1);
	assert.match(openingTagForLabel(body, "Tab A"), /aria-current="true"/);
	assert.doesNotMatch(openingTagForLabel(body, "Tab B"), /aria-current/);
});

test("F2 negative control: swapping active tab moves aria-current", async () => {
	const body = await renderTabNavMarkup({
		tabs,
		activeTab: "tab-b",
		onTabChange: () => {},
		useHash: false,
	});
	assert.match(openingTagForLabel(body, "Tab B"), /aria-current="true"/);
	assert.doesNotMatch(openingTagForLabel(body, "Tab A"), /aria-current/);
});
