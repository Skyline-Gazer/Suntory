import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isEligibleDocumentationEdit,
  isEligibleRoutineProductEdit,
  isInertNewDocumentation,
} from "./lib/ci-prose-routing.mjs";

const PROSE_TABLE = [
  {
    name: "inert new docs file",
    kind: "inert",
    path: "docs/guide.md",
    content: "Plain repository narrative only.\n",
    expect: true,
  },
  {
    name: "new docs with frontmatter",
    kind: "inert",
    path: "docs/guide.md",
    content: "---\ntitle: x\n---\n\nBody\n",
    expect: false,
  },
  {
    name: "new docs with link",
    kind: "inert",
    path: "docs/guide.md",
    content: "See [doc](https://example.com).\n",
    expect: false,
  },
  {
    name: "docs plain paragraph edit",
    kind: "doc-edit",
    old: "# Title\n\nAlpha line.\n",
    new: "# Title\n\nBeta line.\n",
    path: "docs/ci.md",
    expect: true,
  },
  {
    name: "docs frontmatter mutation",
    kind: "doc-edit",
    old: "---\ntitle: one\n---\n\nBody\n",
    new: "---\ntitle: two\n---\n\nBody\n",
    path: "docs/ci.md",
    expect: false,
  },
  {
    name: "docs structural heading added",
    kind: "doc-edit",
    old: "Alpha\n",
    new: "Alpha\n\n## More\n",
    path: "docs/ci.md",
    expect: false,
  },
  {
    name: "routine post metadata stable body edit",
    kind: "routine-edit",
    old: "---\ntitle: Demo\n---\n\nPlain sentence.\n",
    new: "---\ntitle: Demo\n---\n\nPlain sentence updated.\n",
    expect: true,
  },
  {
    name: "routine post directive in body",
    kind: "routine-edit",
    old: "---\ntitle: Demo\n---\n\n::github{repo=\"a/b\"}\n",
    new: "---\ntitle: Demo\n---\n\n::github{repo=\"c/d\"}\n",
    expect: false,
  },
];

for (const row of PROSE_TABLE) {
  test(`prose table: ${row.name}`, () => {
    if (row.kind === "inert") {
      assert.equal(
        isInertNewDocumentation(row.path, row.content),
        row.expect,
      );
      return;
    }
    if (row.kind === "doc-edit") {
      assert.equal(
        isEligibleDocumentationEdit(row.old, row.new, row.path),
        row.expect,
      );
      return;
    }
    assert.equal(
      isEligibleRoutineProductEdit(row.old, row.new),
      row.expect,
    );
  });
}
