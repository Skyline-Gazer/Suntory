import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { demoteBodyH1Headings } from "../../src/utils/post-headings.ts";

describe("demoteBodyH1Headings", () => {
	it("shifts every heading one level deeper when the body has an h1", () => {
		assert.deepEqual(
			demoteBodyH1Headings([
				{ depth: 1, slug: "first", text: "First" },
				{ depth: 2, slug: "nested", text: "Nested" },
				{ depth: 1, slug: "second", text: "Second" },
			]),
			[
				{ depth: 2, slug: "first", text: "First" },
				{ depth: 3, slug: "nested", text: "Nested" },
				{ depth: 2, slug: "second", text: "Second" },
			],
		);
	});

	it("keeps identity (slug/text) and leaves h1-free outlines untouched", () => {
		const headings = [{ depth: 3, slug: "deep", text: "Deep" }];
		const demoted = demoteBodyH1Headings(headings);
		assert.equal(demoted, headings);
		assert.equal(demoted[0].depth, 3);
		assert.equal(demoted[0].slug, "deep");
		assert.equal(demoted[0].text, "Deep");
	});

	it("returns an empty list unchanged", () => {
		assert.deepEqual(demoteBodyH1Headings([]), []);
	});
});
