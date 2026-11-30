// Deterministic synthetic post generator for the scale test (100 posts).
// Content repeats a fixed corpus; no randomness, no wall-clock input.
import { mkdirSync, writeFileSync } from "node:fs";

const CJK_BODY = `本文は日本語と English が混在するテスト用の長い段落です。相対リンク [guide](/posts/guide/)、そして \`inline code\` を含みます。日本語の句読点。「引用」も含む。

\`\`\`ts
export const n = 42; // fence with | pipe | characters
\`\`\`

> blockquote line
`;

for (let i = 1; i <= 100; i++) {
  const pad = String(i).padStart(3, "0");
  const day = String((i % 28) + 1).padStart(2, "0");
  const md = `---
title: "Scale Post ${pad} — 合成記事"
description: "Deterministic synthetic post ${pad} for scale measurement. スケール測定用。"
published: 2026-06-${day}
tags: [scale, ${i % 2 ? "even" : "odd"}]
category: Scale
---
# Scale Post ${pad}

Synthetic body ${pad}. MARKER-SCALE-BODY-${pad} を置く。

${CJK_BODY}
`;
  writeFileSync(`/tmp/r07-poc/src/content/posts/scale-${pad}.md`, md);
}
mkdirSync("/tmp/r07-poc/src/content/posts", { recursive: true });
console.log("generated 100 scale posts");
