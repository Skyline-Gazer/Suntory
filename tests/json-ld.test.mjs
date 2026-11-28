import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { serializeJsonLd } from "../src/utils/json-ld.ts";

describe("serializeJsonLd", () => {
	it("escapes markup so a title cannot close the script block", () => {
		const headline = '</script><img src=x onerror="alert(1)">';
		const output = serializeJsonLd({ headline, tags: ["a&b"] });

		assert.ok(!/[<>&]/.test(output), output);
		assert.equal(JSON.parse(output).headline, headline);
		assert.deepEqual(JSON.parse(output).tags, ["a&b"]);
	});

	it("escapes the script line terminators but keeps them in the value", () => {
		const title = "a\u2028b\u2029c";
		const output = serializeJsonLd({ title });

		assert.ok(!output.includes("\u2028"));
		assert.ok(!output.includes("\u2029"));
		assert.equal(JSON.parse(output).title, title);
	});
});
